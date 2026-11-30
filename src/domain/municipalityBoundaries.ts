// Public administrative geometry, independent of the workspace. GeoJSON order [lon, lat].
import {municipalities} from './serviceAwareness';
import {readBounded} from './offlineGeography';
export const BOUNDARY_CACHE='ca-municipality-boundaries-v1';
export const BOUNDARY_ATTRIBUTION='© Kartverket, CC BY 4.0';
export const BOUNDARY_MAX_BYTES=8*1024*1024;
const MAX_VERTICES=150000,MAX_OPERATIONS=3000000;
export type Position=[number,number];
type Ring=Position[];
type Polygon=Ring[];
type Box=[number,number,number,number];
export type MunicipalityBoundary={version:1;id:string;retrievedAt:number;polygons:Polygon[];source:'Kartverket';license:'CC BY 4.0'};
const record=(x:unknown):Record<string,unknown>=>{if(!x||typeof x!=='object'||Array.isArray(x))throw Error('Expected boundary object.');return x as Record<string,unknown>;};
function position(x:unknown):Position{if(!Array.isArray(x)||x.length!==2||typeof x[0]!=='number'||typeof x[1]!=='number'||!Number.isFinite(x[0])||!Number.isFinite(x[1])||Math.abs(x[0])>180||Math.abs(x[1])>90)throw Error('Invalid boundary coordinates.');return [x[0],x[1]];}
export function boundaryUrl(id:string):URL{
 if(!municipalities.some(m=>m.id===id))throw Error('Outside the five-municipality pilot.');
 return new URL('https://api.kartverket.no/kommuneinfo/v1/kommuner/'+id+'/omrade?utkoordsys=4326');
}
function validatePolygons(raw:unknown):Polygon[]{
 if(!Array.isArray(raw)||!raw.length)throw Error('No polygon geometry.');
 let vertices=0;
 return raw.map(poly=>{
  if(!Array.isArray(poly)||!poly.length)throw Error('Invalid polygon.');
  return poly.map(r=>{
   if(!Array.isArray(r)||r.length<4||(vertices+=r.length)>MAX_VERTICES)throw Error('Invalid or excessive boundary vertices.');
   const ring=r.map(position),first=ring[0],last=ring[ring.length-1];
   if(first[0]!==last[0]||first[1]!==last[1])throw Error('Open source ring.');
   const box=bounds(ring);if(box[0]===box[2]||box[1]===box[3])throw Error('Degenerate source ring.');
   return ring;
  });
 });
}
export function parseBoundary(id:string,raw:unknown,retrievedAt:number):MunicipalityBoundary{
 boundaryUrl(id);if(!Number.isSafeInteger(retrievedAt)||retrievedAt<0)throw Error('Invalid retrieval time.');
 const obj=record(raw),g=record(obj.omrade);
 if(obj.kommunenummer!==id)throw Error('Municipality identifier mismatch.');
 if(g.crs!==undefined){const crs=record(g.crs),props=record(crs.properties);if(!['EPSG:4326','urn:ogc:def:crs:EPSG::4326','urn:ogc:def:crs:OGC:1.3:CRS84','CRS84'].includes(String(props.name)))throw Error('Unsupported boundary CRS.');}
 const polygons=validatePolygons(g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:null);
 return {version:1,id,retrievedAt,polygons,source:'Kartverket',license:'CC BY 4.0'};
}
export function validateStoredBoundary(id:string,raw:unknown):MunicipalityBoundary{
 boundaryUrl(id);const o=record(raw);
 if(o.version!==1||o.id!==id||o.source!=='Kartverket'||o.license!=='CC BY 4.0'||typeof o.retrievedAt!=='number'||!Number.isSafeInteger(o.retrievedAt)||o.retrievedAt<0)throw Error('Invalid cached boundary metadata.');
 return {version:1,id,retrievedAt:o.retrievedAt,polygons:validatePolygons(o.polygons),source:'Kartverket',license:'CC BY 4.0'};
}
export async function acquireBoundary(id:string,signal:AbortSignal):Promise<MunicipalityBoundary>{
 const response=await fetch(boundaryUrl(id),{signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',headers:{Accept:'application/json'}});
 if(response.status===429)throw Error('Kartverket is limiting requests. Try later.');
 const body=await readBounded(response,BOUNDARY_MAX_BYTES,signal);
 return parseBoundary(id,JSON.parse(body),Date.now());
}
const cacheKey=(id:string)=>new URL('/__ca_municipal_boundaries__/'+id+'.json',location.origin).href;
export async function loadBoundary(id:string):Promise<MunicipalityBoundary|null>{
 boundaryUrl(id);const cache=await caches.open(BOUNDARY_CACHE),response=await cache.match(cacheKey(id));
 if(!response)return null;
 return validateStoredBoundary(id,JSON.parse(await readBounded(response,BOUNDARY_MAX_BYTES)));
}
export async function cacheBoundary(data:MunicipalityBoundary):Promise<void>{
 const canonical=validateStoredBoundary(data.id,data),blob=new Blob([JSON.stringify(canonical)],{type:'application/json'});
 if(blob.size>BOUNDARY_MAX_BYTES)throw Error('Cached boundary exceeds size budget.');
 const cache=await caches.open(BOUNDARY_CACHE);
 await cache.put(cacheKey(data.id),new Response(blob));
}
function bounds(r:Ring):Box{let w=Infinity,s=Infinity,e=-Infinity,n=-Infinity;for(const [x,y] of r){w=Math.min(w,x);s=Math.min(s,y);e=Math.max(e,x);n=Math.max(n,y);}return [w,s,e,n];}
const boxHas=(b:Box,p:Position)=>p[0]>=b[0]&&p[0]<=b[2]&&p[1]>=b[1]&&p[1]<=b[3];
const overlap=(a:Box,b:Box)=>a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1];
const orient=(a:Position,b:Position,p:Position)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
const onSegment=(a:Position,b:Position,p:Position)=>Math.abs(orient(a,b,p))<=1e-12&&boxHas(bounds([a,b]),p);
// -1 outside, 0 boundary, 1 interior. A touching boundary counts as a match.
function ringState(r:Ring,p:Position,budget:()=>void):number{
 if(!boxHas(bounds(r),p))return -1;
 let inside=false;
 for(let i=1;i<r.length;i++){budget();const a=r[i-1],b=r[i];if(onSegment(a,b,p))return 0;if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;}
 return inside?1:-1;
}
function inPolygon(poly:Polygon,p:Position,budget:()=>void):boolean{
 const outer=ringState(poly[0],p,budget);if(outer<=0)return outer===0;
 for(const hole of poly.slice(1)){const state=ringState(hole,p,budget);if(state===0)return true;if(state===1)return false;}
 return true;
}
function segmentsTouch(a:Position,b:Position,c:Position,d:Position):boolean{
 if(!overlap(bounds([a,b]),bounds([c,d])))return false;
 const o1=orient(a,b,c),o2=orient(a,b,d),o3=orient(c,d,a),o4=orient(c,d,b);
 return (o1>0&&o2<0||o1<0&&o2>0)&&(o3>0&&o4<0||o3<0&&o4>0)||onSegment(a,b,c)||onSegment(a,b,d)||onSegment(c,d,a)||onSegment(c,d,b);
}
export type ResolutionTarget={kind:'point';position:Position}|{kind:'area';ring:Ring};
export function resolveMunicipalities(boundaries:MunicipalityBoundary[],target:ResolutionTarget):string[]{
 let operations=0;const budget=()=>{if(++operations>MAX_OPERATIONS)throw Error('Boundary intersection exceeds the local calculation budget. Select a smaller area or choose municipalities manually.');};
 if(target.kind==='point'){const p=position(target.position);return boundaries.filter(b=>b.polygons.some(poly=>inPolygon(poly,p,budget))).map(b=>b.id);}
 // Workspace rings use a single exterior; source polygons can have holes and multiple parts.
 const ring=target.ring.map(position);if(ring.length<3||ring.length>501)throw Error('Area must have 3–500 vertices.');
 const a=ring[0],z=ring[ring.length-1];if(a[0]!==z[0]||a[1]!==z[1])ring.push(a);
 const areaBox=bounds(ring);
 return boundaries.filter(b=>b.polygons.some(poly=>{
  if(!overlap(areaBox,bounds(poly[0])))return false;
  if(inPolygon(poly,ring[0],budget)||ringState(ring,poly[0][0],budget)>=0)return true;
  for(const sourceRing of poly){if(!overlap(areaBox,bounds(sourceRing)))continue;
   for(let i=1;i<sourceRing.length;i++){const c=sourceRing[i-1],d=sourceRing[i];if(!overlap(areaBox,bounds([c,d])))continue;
    for(let j=1;j<ring.length;j++){budget();if(segmentsTouch(c,d,ring[j-1],ring[j]))return true;}
   }
  }
  return false;
 })).map(b=>b.id);
}
