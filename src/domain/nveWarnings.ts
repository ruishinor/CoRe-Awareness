// Qualified source adapter candidate. No application runtime or polling enabled.
import {readBounded} from './offlineGeography';
export type WarningSource='flood'|'landslide';
export const NVE_WARNING_ATTRIBUTION={flood:'Varsler fra Flomvarslingen i Norge / Varsom.no',landslide:'Varsler fra Jordskredvarslingen i Norge / Varsom.no'};
export const NVE_WARNING_LICENSE='NLOD';
export const NVE_WARNING_LINK='https://www.varsom.no/';
const MAX_BYTES=4*1024*1024,MAX_REPORTS=1000;
export type NveWarning={sourceId:string;reportId:string;eventId:string;version:number;title:string;summary:string;municipalityIds:string[];areaDescription:string|null;level:number;status:'reported hazard warning';publishedRaw:string|null;publishedAt:number|null;validFromRaw:string|null;validToRaw:string|null;retrievedAt:number;observedAt:null;geometry:null;precision:'municipality reference only'|'description only'|'unknown';originalUrl:string;attribution:string;license:'NLOD'};
export type WarningSnapshot={source:WarningSource;retrievedAt:number;sourceUrl:string;reports:NveWarning[];excludedNonActual:number;sourceStatus:'retrieved';limitations:string};
const obj=(v:unknown):Record<string,unknown>=>{if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Malformed NVE warning.');return v as Record<string,unknown>;};
const id=(v:unknown):number=>{const n=typeof v==='string'&&/^[0-9]+$/.test(v)?Number(v):v;if(typeof n!=='number'||!Number.isSafeInteger(n)||n<1)throw Error('Invalid NVE warning ID or version.');return n;};
function text(v:unknown,max=20000):string|null{if(v===null||v===undefined)return null;if(typeof v!=='string'||v.length>max)throw Error('Invalid NVE warning text.');return v.trim()||null;}
function timestamp(v:string|null):number|null{if(!v||!/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:?\d{2})$/i.test(v))return null;const t=Date.parse(v);return Number.isFinite(t)?t:null;}
export function warningUrl(source:WarningSource,day:string):URL{
 if(source!=='flood'&&source!=='landslide')throw Error('Unsupported NVE source.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(Date.parse(day))||new Date(day).toISOString().slice(0,10)!==day)throw Error('Invalid warning date.');
 return new URL('https://api01.nve.no/hydrology/forecast/'+source+'/v1.0.8/api/Warning/1/'+day+'/'+day);
}
export function parseNveWarnings(source:WarningSource,raw:unknown,day:string,retrievedAt:number):WarningSnapshot{
 const sourceUrl=warningUrl(source,day).href;
 if(!Array.isArray(raw)||raw.length>MAX_REPORTS||!Number.isSafeInteger(retrievedAt)||retrievedAt<0)throw Error('Invalid NVE warning response.');
 const reports=new Map<string,NveWarning>();let excludedNonActual=0;
 for(const item of raw){
  const row=obj(item);
  // Missing status is not assumed actual. Test/exercise records never enter the actual report list.
  if(typeof row.CapStatus!=='string')throw Error('NVE warning status missing.');
  if(row.CapStatus.toLowerCase()!=='actual'){excludedNonActual++;continue;}
  const reportId=String(id(row.Id)),eventId=String(id(row.EventId)),version=id(row.Version),level=id(row.ActivityLevel);
  if(level<2||level>4)throw Error('Unsupported NVE warning level.');
  const title=text(row.MainText,2000);if(!title)throw Error('NVE warning title missing.');
  const municipalityIds:string[]=[];
  if(row.MunicipalityList!==undefined&&row.MunicipalityList!==null){
   if(!Array.isArray(row.MunicipalityList)||row.MunicipalityList.length>500)throw Error('Invalid NVE municipality list.');
   for(const m of row.MunicipalityList){const n=id(obj(m).Id);if(n>9999)throw Error('Invalid municipality identifier.');municipalityIds.push(String(n).padStart(4,'0'));}
  }
  const areaDescription=text(row.Area,2000),publishedRaw=text(row.PublishTime,100);
  const report:NveWarning={sourceId:'nve-'+source,reportId,eventId,version,title,summary:text(row.WarningText)??'',municipalityIds:[...new Set(municipalityIds)].sort(),areaDescription,level,status:'reported hazard warning',publishedRaw,publishedAt:timestamp(publishedRaw),validFromRaw:text(row.ValidFrom,100),validToRaw:text(row.ValidTo,100),retrievedAt,observedAt:null,geometry:null,precision:municipalityIds.length?'municipality reference only':areaDescription?'description only':'unknown',originalUrl:sourceUrl,attribution:NVE_WARNING_ATTRIBUTION[source],license:'NLOD'};
  const key=reportId+':'+version,previous=reports.get(key);
  if(previous&&JSON.stringify(previous)!==JSON.stringify(report))throw Error('Contradictory duplicate NVE warning.');
  reports.set(key,report);
 }
 return {source,retrievedAt,sourceUrl,reports:[...reports.values()],excludedNonActual,sourceStatus:'retrieved',limitations:'Only the requested day and warning levels above 1. Empty response is not proof of safety or normal service. Source timestamps without an explicit offset are retained verbatim. Summaries are not complete warnings; consult Varsom. No reported outage or affected-area geometry inferred.'};
}
export async function acquireNveWarnings(source:WarningSource,day:string,signal:AbortSignal):Promise<WarningSnapshot>{
 const response=await fetch(warningUrl(source,day),{signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',headers:{Accept:'application/json'}});
 if(response.status===429)throw Error('NVE rate limit; do not immediately retry.');
 return parseNveWarnings(source,JSON.parse(await readBounded(response,MAX_BYTES,signal)),day,Date.now());
}
