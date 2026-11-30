// Directory metadata only. No source is acquired automatically.
export type Category='municipal'|'water'|'electricity'|'mobile'|'broadband'|'weather'|'hazards'|'roads';
export const categories:Record<Category,string>={municipal:'Municipal services',water:'Water and wastewater',electricity:'Electricity',mobile:'Mobile voice, SMS and data',broadband:'Fixed broadband',weather:'Weather warnings',hazards:'Natural hazards',roads:'Road accessibility'};
export const municipalities=[{id:'0301',name:'Oslo'},{id:'3205',name:'Lillestrøm'},{id:'4619',name:'Eidfjord'},{id:'3101',name:'Halden'},{id:'4601',name:'Bergen'}];
export type Source={id:string;provider:string;label:string;url:string;categories:Category[];municipalities:string[];limitations:string;reviewed:string;access:'directory-only'|'manual incorporation';kind?:'information'|'coverage'|'notice'|'contact';contacts?:{label:string;phone:string}[]};
function entry(id:string,provider:string,label:string,url:string,categories:Category[],municipalities:string[],limitations:string,options:Partial<Pick<Source,'kind'|'contacts'|'access'>>={}):Source{
 return {id,provider,label,url,categories,municipalities,limitations,reviewed:'2026-11-30',access:'manual incorporation',...options};
}
export const sources:Source[]=[
 entry('oslo-water','Oslo kommune','Vann og avløp','https://www.oslo.kommune.no/vann-og-avlop/',['water','municipal'],['0301'],'Municipal service information; not all private supplies.',{kind:'information',access:'directory-only'}),
 entry('oslo-stengt','Oslo kommune','Stengt vann','https://www.oslo.kommune.no/vann-og-avlop/stengt-vann/',['water'],['0301'],'Official water notices; check individual locations on the source site.'),
 entry('oslo-vakt','Oslo kommune','Vaktsentral','https://www.oslo.kommune.no/etater-foretak-og-ombud/vann-og-avlopsetaten/vaktsentral/',['water'],['0301'],'Public duty contact information.',{kind:'contact',access:'directory-only',contacts:[{label:'Vaktsentral',phone:'+4723440900'},{label:'Acute water and wastewater issues, daytime',phone:'+4723440000'}]}),
 entry('lillestrom-vakt','Lillestrøm kommune','Døgnåpne vakttjenester','https://www.lillestrom.kommune.no/dognapne-vakttjenester/',['water','municipal'],['3205'],'Public duty contacts, not incident records.',{kind:'contact',access:'directory-only',contacts:[{label:'Servicesenteret 08:00–15:30',phone:'+4766938000'},{label:'Nedre Romerike Vannverk outside opening hours',phone:'+4764845400'}]}),
 entry('lillestrom-varsler','Lillestrøm kommune','Varsler fra kommunen','https://www.lillestrom.kommune.no/politikk-og-administrasjon/beredskap/varsler-fra-kommunen/',['water','municipal'],['3205'],'Information on municipal notifications.',{kind:'information',access:'directory-only'}),
 entry('eidfjord-water','Eidfjord kommune','Vatn og avlaup','https://www.eidfjord.kommune.no/tenester/avfall-veg-vatn-og-avlaup/vatn-og-avlaup/',['water','municipal'],['4619'],'Municipal information; no verified disruption feed.',{kind:'information',access:'directory-only'}),
 entry('halden-vakt','Halden kommune','Vakt og beredskap','https://www.halden.kommune.no/kontakt-oss/vakt-og-beredskap/',['water','municipal'],['3101'],'Technical service duty contacts. Source carries an older-content warning.',{kind:'contact',access:'directory-only',contacts:[{label:'Teknisk drift 09:00–15:00',phone:'+4769174500'},{label:'Evening, night and weekend',phone:'+4793244044'}]}),
 entry('bergen-vakt','Bergen kommune','Meld inn feil','https://www.bergen.kommune.no/innbyggerhjelpen/vann-vei-og-trafikk/vann-og-avlop/feil-og-avvik/meld-inn-feil-til-bergen-kommune',['water','municipal'],['4601'],'Municipal fault-reporting page; not a disruption feed.',{kind:'contact',access:'directory-only',contacts:[{label:'Vaktsentral: critical faults or acute pollution',phone:'+4755567815'}]}),
 entry('bergen-home','Bergen kommune','Municipal homepage','https://www.bergen.kommune.no/',['municipal'],['4601'],'Links to municipal notices.',{kind:'information',access:'directory-only'}),
 entry('elvia','Elvia','Strømbruddskart','https://www.elvia.no/strombruddskart/',['electricity'],['0301','3205','3101'],'Regional candidate only; verify exact provider responsibility.'),
 entry('bkk','BKK','Strømbrudd og planlagt arbeid','https://www.bkk.no/alt-om-strombrudd/strombrudd-og-planlagt-arbeid',['electricity'],['4601'],'Regional candidate only; verify exact provider responsibility.'),
 entry('ihk','Indre Hordaland KraftNett','Driftsmeldingar','https://ihk.no/kundesider/driftsmeldingar',['electricity'],['4619'],'Regional candidate only; verify exact provider responsibility.'),
 entry('telenor','Telenor','Driftsmeldinger','https://www.telenor.no/driftsmeldinger/',['mobile','broadband'],[],'National provider directory; fixed service may require customer access.'),
 entry('telia','Telia','Driftsmeldinger','https://www.telia.no/driftsmeldinger/',['mobile','broadband'],[],'Check mobile or fixed services on official site.'),
 entry('ice','ice','Driftsmeldinger','https://www.ice.no/driftsmeldinger/',['mobile'],[],'Check published notices; missing reports do not imply availability.'),
 entry("oslo-advice","Oslo kommune","Råd ved stengt og brunt vann","https://www.oslo.kommune.no/vann-og-avlop/stengt-vann/rad-ved-stengt-og-brunt-vann",["water"],["0301"],"Preparedness guidance, not current disruption status.",{"kind":"information","access":"directory-only"}),
 entry("oslo-preparedness","Oslo kommune","Vannberedskap","https://www.oslo.kommune.no/beredskap-og-egenberedskap/vannberedskap/",["municipal","water"],["0301"],"Preparedness guidance for organisations.",{"kind":"information","access":"directory-only"}),
 entry("lillestrom-service","Lillestrøm kommune","Servicesenteret","https://www.lillestrom.kommune.no/politikk-og-administrasjon/administrasjon/servicesenteret/",["municipal"],["3205"],"General municipal contact information.",{"kind":"contact","access":"directory-only"}),
 entry("eidfjord-contact","Eidfjord kommune","Kontakt oss","https://www.eidfjord.kommune.no/tenester/administrasjon/kontakt-oss/",["municipal","water"],["4619"],"Published municipal service contacts.",{"kind":"contact","access":"directory-only","contacts":[{"label":"Vakttelefon vatn og avlaup","phone":"+4799099900"}]}),
 entry("halden-projects","Halden kommune","Pågående prosjekter","https://www.halden.kommune.no/tjenester/miljo-og-teknisk/planlagte-pagaende-og-avsluttede-prosjekter/pagaende-prosjekter/",["water","municipal"],["3101"],"Public works information; not a complete interruption list.",{"kind":"information","access":"directory-only"}),
 entry("bergen-boil","Bergen kommune","Har du fått et kokevarsel?","https://www.bergen.kommune.no/innbyggerhjelpen/vann-vei-og-trafikk/vann-og-avlop/feil-og-avvik/har-du-fatt-et-kokevarsel",["water"],["4601"],"Advice on boil-water notices, not a list of active notices.",{"kind":"information","access":"directory-only"}),
 entry("bergen-quality","Bergen kommune","Drikkevannskvalitet","https://www.bergen.kommune.no/innbyggerhjelpen/vann-vei-og-trafikk/vann-og-avlop/vann-og-vannforsyning/drikkevannskvalitet",["water"],["4601"],"General drinking-water quality information.",{"kind":"information","access":"directory-only"}),
 entry("nkom-mobile","Nkom","Mobildekning","https://nkom.no/telefoni-og-telefonnummer/informasjon-om-telefoni-for-sluttbruker/mobildekning",["mobile"],[],"Expected coverage references; not availability or a disruption feed.",{"kind":"coverage","access":"directory-only"}),
 entry("nkom-coverage","Nkom","Dekningsundersøkelsen","https://nkom.no/statistikk/nokkeltall-og-interaktive-dashbord/dekningsunders%C3%B8kelsen",["mobile","broadband"],[],"Periodic statistics; not live service availability or address-level responsibility.",{"kind":"coverage","access":"directory-only"}),
 entry("nve-concession","NVE","Områdekonsesjon","https://www.nve.no/konsesjon/konsesjonsbehandling-av-nettanlegg/soeke-om-omraadekonsesjon/",["electricity"],[],"Provider responsibility information; no live outage status.",{"kind":"coverage","access":"directory-only"}),
 entry("met-warning","MET Norway","Farevarsler","https://www.met.no/vaer-og-klima/ekstremvaervarsler-og-andre-farevarsler",["weather"],[],"Official warning information; check Varsom or Yr for current warnings.",{"kind":"information","access":"directory-only"}),
 entry("varsom","NVE / Varsom","Naturfarevarsler","https://www.varsom.no/om-varsom/dette-er-varsom/",["weather","hazards"],[],"Official warning-service information and links. No automatic acquisition.",{"kind":"information","access":"directory-only"}),
 entry("vegvesen","Statens vegvesen","Vegvesen trafikk","https://www.vegvesen.no/trafikk",["roads"],[],"Official road accessibility reports; no automatic acquisition.",{"kind":"notice","access":"directory-only"}),
];
export function relevantSources(ids:string[],category:Category|'all'='all'){
 return sources.filter(s=>(!s.municipalities.length||s.municipalities.some(id=>ids.includes(id)))&&(category==='all'||s.categories.includes(category)));
}
export const statuses=['reported outage','reported degradation','planned interruption','outdated information','unavailable information','unsupported status','reported restored','reported cancelled'] as const;
export type ReportStatus=typeof statuses[number];
export type ExternalReport={sourceId:string;title:string;summary:string;originalUrl:string;status:ReportStatus;publicationAt:null;observationAt:null;retrievalAt:null;geometry:null;precision:'not supplied';origin:'user transcription'};
export function manualReport(source:Source,title:string,summary:string,status:ReportStatus,originalUrl:string):ExternalReport{
 if(source.access!=='manual incorporation')throw Error('This source is directory-only.');
 const url=new URL(originalUrl);
 if(url.protocol!=='https:'||url.username||url.password||url.origin!==new URL(source.url).origin||url.search||url.hash||url.href.length>500)throw Error('Use a public HTTPS source URL on this provider website, without query or fragment.');
 if(!title.trim()||title.trim().length>120||summary.trim().length>800||!statuses.includes(status))throw Error('Enter a short title and supported status.');
 return {sourceId:source.id,title:title.trim(),summary:summary.trim(),originalUrl:url.href,status,publicationAt:null,observationAt:null,retrievalAt:null,geometry:null,precision:'not supplied',origin:'user transcription'};
}
export function incorporationText(r:ExternalReport,s:Source):string{
 return ['Manually transcribed from '+s.provider+' · '+r.status,r.title,r.summary,'Source: '+r.originalUrl,'User-chosen approximate location; not provider geometry. Publication and observation time unknown. Not independently verified.'].filter(Boolean).join('\n');
}

export type SavedServiceReport={id:string;recordedAt:number;modifiedAt:number;report:ExternalReport};
export type ServiceLibrary={version:1;bookmarks:string[];reports:SavedServiceReport[]};
export const SERVICE_LIBRARY_KEY='core-awareness.services.v1';
const emptyLibrary=():ServiceLibrary=>({version:1,bookmarks:[],reports:[]});
const object=(v:unknown):Record<string,unknown>=>{if(v===null||typeof v!=='object'||Array.isArray(v))throw Error('Invalid service library.');return v as Record<string,unknown>;};
export function parseServiceLibrary(raw:string|null):ServiceLibrary{
 if(raw===null)return emptyLibrary();
 if(raw.length>400000)throw Error('Service library is too large.');
 const v=object(JSON.parse(raw));
 if(v.version!==1||!Array.isArray(v.bookmarks)||!Array.isArray(v.reports)||v.bookmarks.length>sources.length||v.reports.length>100)throw Error('Unsupported service library.');
 const bookmarks=v.bookmarks.map(id=>{if(typeof id!=='string'||!sources.some(s=>s.id===id))throw Error('Unknown bookmarked source.');return id;});
 if(new Set(bookmarks).size!==bookmarks.length)throw Error('Duplicate bookmarks.');
 const seen=new Set<string>();
 const reports=v.reports.map(raw=>{
  const row=object(raw),r=object(row.report),s=sources.find(s=>s.id===r.sourceId);
  if(typeof row.id!=='string'||!row.id||row.id.length>100||seen.has(row.id)||typeof row.recordedAt!=='number'||!Number.isSafeInteger(row.recordedAt)||row.recordedAt<0||typeof row.modifiedAt!=='number'||!Number.isSafeInteger(row.modifiedAt)||row.modifiedAt<row.recordedAt||!s||typeof r.title!=='string'||typeof r.summary!=='string'||typeof r.originalUrl!=='string'||typeof r.status!=='string')throw Error('Invalid saved report.');
  if(r.publicationAt!==null||r.observationAt!==null||r.retrievalAt!==null||r.geometry!==null||r.precision!=='not supplied'||r.origin!=='user transcription')throw Error('Unsupported saved report provenance.');
  seen.add(row.id);
  return {id:row.id,recordedAt:row.recordedAt,modifiedAt:row.modifiedAt,report:manualReport(s,r.title,r.summary,r.status as ReportStatus,r.originalUrl)};
 });
 return {version:1,bookmarks,reports};
}
export function writeServiceLibrary(storage:Pick<Storage,'getItem'|'setItem'>,expected:string|null,next:ServiceLibrary):string{
 if(storage.getItem(SERVICE_LIBRARY_KEY)!==expected)throw Error('Service library changed in another tab. Close and reopen to reload.');
 const raw=JSON.stringify(next);parseServiceLibrary(raw);
 storage.setItem(SERVICE_LIBRARY_KEY,raw);return raw;
}

// Retain only a public, allowlisted source URL when sharing redacted workspace records.
// Do not interpret a reference as an authenticated provider report.
export function publicServiceReference(value:unknown):string|undefined{
 if(typeof value!=='string'||value.length>500)return undefined;
 try{const url=new URL(value);if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash)return undefined;
 if(!sources.some(s=>s.access==='manual incorporation'&&new URL(s.url).origin===url.origin))return undefined;
 return url.href;
 }catch{return undefined;}
}

export function qualifiedServiceIdentity(value:unknown,sourceId:unknown):string|undefined{
 const url=publicServiceReference(value);if(!url)return undefined;
 const s=sources.find(s=>s.access==='manual incorporation'&&s.id===sourceId&&new URL(s.url).origin===new URL(url).origin);
 const exact=sources.find(s=>s.access==='manual incorporation'&&new URL(s.url).href===url);
 return s&&(!exact||exact.id===s.id)?s.id:undefined;
}

// Metadata-redacted exports must not expose an arbitrary same-origin path.
export function directoryServiceReference(value:unknown,sourceId?:unknown):string|undefined{
 const url=publicServiceReference(value);if(!url)return undefined;
 const exact=sources.find(s=>s.access==='manual incorporation'&&new URL(s.url).href===url);
 if(exact)return exact.url;
 // Only an explicit registry identity can supply a fallback, never the arbitrary path.
 return sources.find(s=>s.access==='manual incorporation'&&s.id===sourceId&&new URL(s.url).origin===new URL(url).origin)?.url;
}

/** A local attachment is a snapshot, not a live incident or a replacement for record provenance.
 * Redacted exchanges can carry the directory identity alone. */
export type ServiceAttachment={id:string;sourceId:string;report?:ExternalReport;recordedAt?:number};
export function parseServiceAttachments(value:unknown):ServiceAttachment[]|undefined{
 if(value===undefined)return undefined;
 if(!Array.isArray(value)||value.length>20)throw Error('Too many or invalid service attachments.');
 const seen=new Set<string>();
 return value.map(raw=>{
  const row=object(raw),source=sources.find(s=>s.id===row.sourceId&&s.access==='manual incorporation');
  if(!source||typeof row.id!=='string'||!row.id||row.id.length>100||seen.has(row.id)||Object.keys(row).some(k=>!['id','sourceId','report','recordedAt'].includes(k)))throw Error('Invalid service attachment.');
  seen.add(row.id);
  if(row.report===undefined&&row.recordedAt===undefined)return {id:row.id,sourceId:source.id};
  const report=object(row.report);
  if(typeof row.recordedAt!=='number'||!Number.isSafeInteger(row.recordedAt)||row.recordedAt<0||row.recordedAt>8.64e15||
    report.sourceId!==source.id||typeof report.title!=='string'||typeof report.summary!=='string'||typeof report.originalUrl!=='string'||typeof report.status!=='string'||
    report.publicationAt!==null||report.observationAt!==null||report.retrievalAt!==null||report.geometry!==null||report.precision!=='not supplied'||report.origin!=='user transcription')throw Error('Invalid manual report attachment.');
  const normalized=manualReport(source,report.title,report.summary,report.status as ReportStatus,report.originalUrl);
  if(Object.keys(report).some(k=>!Object.prototype.hasOwnProperty.call(normalized,k)))throw Error('Unsupported attachment report field.');
  return {id:row.id,sourceId:source.id,report:normalized,recordedAt:row.recordedAt};
 });
}
export function copyServiceAttachments(value:unknown,includeNotes:boolean,includeMetadata:boolean):ServiceAttachment[]|undefined{
 const links=parseServiceAttachments(value);
 return includeNotes&&includeMetadata?links:links?.map(({id,sourceId})=>({id,sourceId}));
}
