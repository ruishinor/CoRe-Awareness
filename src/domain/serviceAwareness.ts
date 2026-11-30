// Directory metadata only. No source is acquired automatically.
export type Category='municipal'|'water'|'electricity'|'mobile'|'broadband';
export const categories:Record<Category,string>={municipal:'Municipal services',water:'Water and wastewater',electricity:'Electricity',mobile:'Mobile voice, SMS and data',broadband:'Fixed broadband'};
export const municipalities=[{id:'0301',name:'Oslo'},{id:'3205',name:'Lillestrøm'},{id:'4619',name:'Eidfjord'},{id:'3101',name:'Halden'},{id:'4601',name:'Bergen'}];
export type Source={id:string;provider:string;label:string;url:string;categories:Category[];municipalities:string[];limitations:string;reviewed:string;access:'directory-only'|'manual incorporation'};
function entry(id:string,provider:string,label:string,url:string,categories:Category[],municipalities:string[],limitations:string):Source{
 return {id,provider,label,url,categories,municipalities,limitations,reviewed:'2026-11-30',access:'manual incorporation'};
}
export const sources:Source[]=[
 entry('oslo-water','Oslo kommune','Vann og avløp','https://www.oslo.kommune.no/vann-og-avlop/',['water','municipal'],['0301'],'Municipal service information; not all private supplies.'),
 entry('oslo-stengt','Oslo kommune','Stengt vann','https://www.oslo.kommune.no/vann-og-avlop/stengt-vann/',['water'],['0301'],'Official water notices; check individual locations on the source site.'),
 entry('oslo-vakt','Oslo kommune','Vaktsentral','https://www.oslo.kommune.no/etater-foretak-og-ombud/vann-og-avlopsetaten/vaktsentral/',['water'],['0301'],'Public duty contact information.'),
 entry('lillestrom-vakt','Lillestrøm kommune','Døgnåpne vakttjenester','https://www.lillestrom.kommune.no/dognapne-vakttjenester/',['water','municipal'],['3205'],'Public duty contacts, not incident records.'),
 entry('lillestrom-varsler','Lillestrøm kommune','Varsler fra kommunen','https://www.lillestrom.kommune.no/politikk-og-administrasjon/beredskap/varsler-fra-kommunen/',['water','municipal'],['3205'],'Information on municipal notifications.'),
 entry('eidfjord-water','Eidfjord kommune','Vatn og avlaup','https://www.eidfjord.kommune.no/tenester/avfall-veg-vatn-og-avlaup/vatn-og-avlaup/',['water','municipal'],['4619'],'Municipal information; no verified disruption feed.'),
 entry('halden-vakt','Halden kommune','Vakt og beredskap','https://www.halden.kommune.no/kontakt-oss/vakt-og-beredskap/',['water','municipal'],['3101'],'Technical service duty contacts.'),
 entry('bergen-vakt','Bergen kommune','Meld inn feil','https://www.bergen.kommune.no/innbyggerhjelpen/vann-vei-og-trafikk/vann-og-avlop/feil-og-avvik/meld-inn-feil-til-bergen-kommune',['water','municipal'],['4601'],'Municipal fault-reporting page; not a disruption feed.'),
 entry('bergen-home','Bergen kommune','Municipal homepage','https://www.bergen.kommune.no/',['municipal'],['4601'],'Links to municipal notices.'),
 entry('elvia','Elvia','Strømbruddskart','https://www.elvia.no/strombruddskart/',['electricity'],['0301','3205','3101'],'Regional candidate only; verify exact provider responsibility.'),
 entry('bkk','BKK','Strømbrudd og planlagt arbeid','https://www.bkk.no/alt-om-strombrudd/strombrudd-og-planlagt-arbeid',['electricity'],['4601'],'Regional candidate only; verify exact provider responsibility.'),
 entry('ihk','Indre Hordaland KraftNett','Driftsmeldingar','https://ihk.no/kundesider/driftsmeldingar',['electricity'],['4619'],'Regional candidate only; verify exact provider responsibility.'),
 entry('telenor','Telenor','Driftsmeldinger','https://www.telenor.no/driftsmeldinger/',['mobile','broadband'],[],'National provider directory; fixed service may require customer access.'),
 entry('telia','Telia','Driftsmeldinger','https://www.telia.no/driftsmeldinger/',['mobile','broadband'],[],'Check mobile or fixed services on official site.'),
 entry('ice','ice','Driftsmeldinger','https://www.ice.no/driftsmeldinger/',['mobile'],[],'Check published notices; missing reports do not imply availability.'),
];
export function relevantSources(ids:string[],category:Category|'all'='all'){
 return sources.filter(s=>(!s.municipalities.length||s.municipalities.some(id=>ids.includes(id)))&&(category==='all'||s.categories.includes(category)));
}
export const statuses=['reported outage','reported degradation','planned interruption','outdated information','unavailable information','unsupported status'] as const;
export type ReportStatus=typeof statuses[number];
export type ExternalReport={sourceId:string;title:string;summary:string;originalUrl:string;status:ReportStatus;publicationAt:null;observationAt:null;retrievalAt:null;geometry:null;precision:'not supplied';origin:'user transcription'};
export function manualReport(source:Source,title:string,summary:string,status:ReportStatus,originalUrl:string):ExternalReport{
 const url=new URL(originalUrl);
 if(url.protocol!=='https:'||url.username||url.password||url.origin!==new URL(source.url).origin||url.search||url.hash||url.href.length>500)throw Error('Use a public HTTPS source URL on this provider website, without query or fragment.');
 if(!title.trim()||title.trim().length>120||summary.trim().length>800||!statuses.includes(status))throw Error('Enter a short title and supported status.');
 return {sourceId:source.id,title:title.trim(),summary:summary.trim(),originalUrl:url.href,status,publicationAt:null,observationAt:null,retrievalAt:null,geometry:null,precision:'not supplied',origin:'user transcription'};
}
export function incorporationText(r:ExternalReport,s:Source):string{
 return ['Manually transcribed from '+s.provider+' · '+r.status,r.title,r.summary,'Source: '+r.originalUrl,'User-chosen approximate location; not provider geometry. Publication and observation time unknown. Not independently verified.'].filter(Boolean).join('\n');
}
