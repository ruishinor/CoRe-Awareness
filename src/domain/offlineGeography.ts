// A bounded, separately licensed cartographic dataset; never operational objects.
export const PILOT = {name:'Oslo north — Storo / Grefsen pilot',bounds:[10.72,59.94,10.76,59.96] as const};
export const MAX_PACKAGE_BYTES=8*1024*1024;
export const MAX_SOURCE_BYTES=16*1024*1024;
export const QUERY='[out:json][timeout:25];(way["highway"~"^(primary|secondary|tertiary|residential|unclassified|service|footway|path|cycleway|track|pedestrian|steps|living_street)$"](59.94,10.72,59.96,10.76);way["waterway"~"^(river|stream|canal)$"](59.94,10.72,59.96,10.76);way["natural"="water"](59.94,10.72,59.96,10.76););out geom;';
export const ENDPOINT='https://overpass-api.de/api/interpreter';
type Position=[number,number];
type Kind='road'|'path'|'water';
export type PilotFeature={type:'Feature';properties:{kind:Kind;osmId:number};geometry:{type:'LineString';coordinates:Position[]}};
export type PilotPackage={schema:1;id:'oslo-north';source:'OpenStreetMap';license:'ODbL-1.0';snapshot:string;bounds:number[];features:PilotFeature[]};
const fail=(message:string):never=>{throw Error(message)};
const record=(v:unknown):Record<string,unknown>=>{if(!v||typeof v!=='object'||Array.isArray(v))return fail('Invalid object');return v as Record<string,unknown>};
function inside(p:Position){return p[0]>=PILOT.bounds[0]&&p[0]<=PILOT.bounds[2]&&p[1]>=PILOT.bounds[1]&&p[1]<=PILOT.bounds[3]}
function position(v:unknown):Position {
  if(!Array.isArray(v)||v.length!==2||!v.every(x=>typeof x==='number'&&Number.isFinite(x)))return fail('Invalid coordinates');
  const p:Position=[v[0],v[1]];if(!inside(p))return fail('Coordinates outside pilot');return p;
}
export function validatePackage(value:unknown):PilotPackage{
  const p=record(value);
  if(p.schema!==1||p.id!=='oslo-north'||p.source!=='OpenStreetMap'||p.license!=='ODbL-1.0')return fail('Unsupported package format or source');
  if(typeof p.snapshot!=='string'||!Number.isFinite(Date.parse(p.snapshot))||new Date(p.snapshot).toISOString()!==p.snapshot)return fail('Invalid source snapshot timestamp');
  if(!Array.isArray(p.bounds)||p.bounds.length!==4||p.bounds.some((v,i)=>v!==PILOT.bounds[i]))return fail('Unsupported coverage bounds');
  if(!Array.isArray(p.features)||p.features.length===0||p.features.length>20000)return fail('Invalid feature count');
  let count=0;
  const features: PilotFeature[]=p.features.map(v=>{
    const f=record(v),props=record(f.properties),g=record(f.geometry);
    const kind=props.kind;
    if(f.type!=='Feature'||g.type!=='LineString'||(kind!=='road'&&kind!=='path'&&kind!=='water')||typeof props.osmId!=='number'||!Number.isSafeInteger(props.osmId)||props.osmId<=0)return fail('Unsupported feature');
    if(!Array.isArray(g.coordinates)||g.coordinates.length<2)return fail('Invalid line');
    count+=g.coordinates.length;if(count>250000)return fail('Too many coordinates');
    const coordinates=g.coordinates.map(position);
    return {type:'Feature',properties:{kind,osmId:props.osmId},geometry:{type:'LineString',coordinates}};
  });
  return {schema:1,id:'oslo-north',source:'OpenStreetMap',license:'ODbL-1.0',snapshot:p.snapshot,bounds:[...PILOT.bounds],features};
}
// Liang-Barsky clipping against the declared rectangle, no extrapolated segments.
function clip(a:Position,b:Position):[Position,Position]|null{
  const [w,s,e,n]=PILOT.bounds,dx=b[0]-a[0],dy=b[1]-a[1];let lo=0,hi=1;
  const ps=[-dx,dx,-dy,dy],qs=[a[0]-w,e-a[0],a[1]-s,n-a[1]];
  for(let i=0;i<4;i++){if(ps[i]===0){if(qs[i]<0)return null;continue;}const t=qs[i]/ps[i];if(ps[i]<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);if(lo>=hi)return null;}
  const at=(t:number):Position=>[Math.max(w,Math.min(e,a[0]+t*dx)),Math.max(s,Math.min(n,a[1]+t*dy))];
  return [at(lo),at(hi)];
}
export function convertOverpass(value:unknown):PilotPackage{
  const data=record(value),meta=record(data.osm3s);
  if(data.remark||!Array.isArray(data.elements)||typeof meta.timestamp_osm_base!=='string')return fail('Incomplete or invalid source response');
  const features:PilotFeature[]=[];
  for(const raw of data.elements){
    const way=record(raw),tags=record(way.tags);
    if(way.type!=='way'||typeof way.id!=='number'||!Array.isArray(way.geometry))return fail('Incomplete way geometry');
    const kind:Kind=tags.waterway||tags.natural==='water'?'water':typeof tags.highway==='string'&&['footway','path','cycleway','track','steps','pedestrian'].includes(tags.highway)?'path':'road';
    const points=way.geometry.map(v=>{const p=record(v);if(typeof p.lon!=='number'||typeof p.lat!=='number'||!Number.isFinite(p.lon)||!Number.isFinite(p.lat)||Math.abs(p.lon)>180||Math.abs(p.lat)>90)return fail('Invalid source coordinates');return [p.lon,p.lat] as Position;});
    for(let i=1;i<points.length;i++){const segment=clip(points[i-1],points[i]);if(segment)features.push({type:'Feature',properties:{kind,osmId:way.id},geometry:{type:'LineString',coordinates:segment}});}
    if(features.length>20000)return fail('Source exceeds feature budget');
  }
  return validatePackage({schema:1,id:'oslo-north',source:'OpenStreetMap',license:'ODbL-1.0',snapshot:new Date(meta.timestamp_osm_base).toISOString(),bounds:[...PILOT.bounds],features});
}
export async function readBounded(response:Response,max:number,signal?:AbortSignal,onProgress?:(bytes:number)=>void):Promise<string>{
  if(!response.ok||!response.body)throw Error('Source response unavailable: '+response.status);
  const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let bytes=0,text='';
  try{
    while(true){signal?.throwIfAborted();const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>max)throw Error('Source exceeds size limit');text+=decoder.decode(value,{stream:true});onProgress?.(bytes);}
    return text+decoder.decode();
  }finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
}
export async function preparePilot(signal:AbortSignal,onProgress?:(bytes:number)=>void){
  const response=await fetch(ENDPOINT,{method:'POST',body:new URLSearchParams({data:QUERY}),signal,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'});
  return convertOverpass(JSON.parse(await readBounded(response,MAX_SOURCE_BYTES,signal,onProgress)));
}
