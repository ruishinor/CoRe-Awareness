import {acquireNveWarnings} from '../src/domain/nveWarnings';
const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Oslo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
const day=['year','month','day'].map(k=>parts.find(p=>p.type===k).value).join('-');
let failures=0;
for(const source of ['flood','landslide']){
 try{const s=await acquireNveWarnings(source,day,AbortSignal.timeout(20000));console.log(JSON.stringify({source,day,retrievedAt:new Date(s.retrievedAt).toISOString(),actualReports:s.reports.length,excludedNonActual:s.excludedNonActual,sourceStatus:s.sourceStatus,limitations:s.limitations}));}
 catch(e){failures++;console.error(source,String(e));}
}
if(failures)process.exitCode=1;
