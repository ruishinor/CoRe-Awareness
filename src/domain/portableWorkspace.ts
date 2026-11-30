import {publicServiceReference,directoryServiceReference,copyServiceAttachments,qualifiedServiceIdentity} from './serviceAwareness';
import type {MapMarker,OperationalSector,GeographicArea,Contact,ObservationMeta,MapView} from '../types/cop';
import {MAX_BACKUP_BYTES,emptyWorkspace,validateWorkspace,validateView,observation,change,type Workspace,type Observed} from './workspace';
export type ContactMode='none'|'associated'|'manual'|'all';
export type PackageSelection={markerIds:string[];sectorIds:string[];areaIds:string[];contactMode:ContactMode;contactIds:string[];includeNotes:boolean;includeMetadata:boolean;includeView:boolean};
export type LayerPreference={id:string;visible:boolean;fillOpacity:number};
export type PortableRecords={markers:Observed<MapMarker>[];sectors:Observed<OperationalSector>[];areas:GeographicArea[];contacts:Contact[]};
export type PortablePackage={kind:'core-awareness-package';version:1|2;mode:'selection'|'view';exportedAt:string;records:PortableRecords;view:MapView|null;layers:LayerPreference[]};
const emptyRecords=():PortableRecords=>({markers:[],sectors:[],areas:[],contacts:[]});
const fail=(message:string):never=>{throw Error(message);};
const object=(v:unknown):Record<string,unknown>=>v!==null&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:fail('Expected package object.');
const keys=(v:Record<string,unknown>,allowed:string[])=>{if(Object.keys(v).some(k=>!allowed.includes(k)))fail('Unsupported package fields.');};
const array=(v:unknown):unknown[]=>Array.isArray(v)?v:fail('Expected package record collection.');
const bounded=(raw:unknown)=>{if(new TextEncoder().encode(JSON.stringify(raw)).byteLength>MAX_BACKUP_BYTES)fail('Package exceeds the 5 MB limit.');};
const attribution=(m:ObservationMeta)=>m.reference?.startsWith('© Kartverket')?m.reference:directoryServiceReference(m.reference,m.serviceSourceId);
function copyMeta(m:ObservationMeta,include:boolean,at:number):ObservationMeta{
 const qualified=qualifiedServiceIdentity(m.reference,m.serviceSourceId);
 const serviceIdentity=qualified?{serviceSourceId:qualified}:{};
 return include?{creator:m.creator,source:m.source,observedAt:m.observedAt,modifiedAt:m.modifiedAt,uncertainty:'unverified',reference:m.reference,...serviceIdentity}:{creator:'Exported record',source:'import',observedAt:null,modifiedAt:at,uncertainty:'unverified',reference:attribution(m),...serviceIdentity};
}
function copyMarker(m:Observed<MapMarker>,contactIds:Set<string>,notes:boolean,meta:boolean,at:number):Observed<MapMarker>{
 return {id:m.id,type:m.type,latitude:m.latitude,longitude:m.longitude,createdBy:meta?m.createdBy:'Exported record',timestamp:meta?m.timestamp:0,remarks:notes?m.remarks:'',resolvedAt:m.resolvedAt,elevationMeters:m.elevationMeters,priority:m.priority,supportingPurposes:m.supportingPurposes?.slice(),noteSuggestions:notes?m.noteSuggestions?.slice():undefined,freeNotes:notes?m.freeNotes:undefined,contactIds:m.contactIds?.filter(id=>contactIds.has(id)),savedName:m.savedName,address:m.address,referenceState:m.referenceState,...(m.serviceAttachments?{serviceAttachments:copyServiceAttachments(m.serviceAttachments,notes,meta)}:{}),observation:copyMeta(m.observation,meta,at)};
}
function copySector(s:Observed<OperationalSector>,notes:boolean,meta:boolean,at:number):Observed<OperationalSector>{
 return {id:s.id,name:s.name,status:s.status,coordinates:s.coordinates.map(p=>[...p]),areaKm2:s.areaKm2,assignedTeam:meta?s.assignedTeam:'Unassigned',priority:s.priority,notes:notes?s.notes:'',observation:copyMeta(s.observation,meta,at)};
}
function copyArea(a:GeographicArea,notes:boolean,meta:boolean,at:number):GeographicArea{
 return {id:a.id,name:a.name,purpose:a.purpose,coordinates:a.coordinates.map(p=>[...p]),areaKm2:a.areaKm2,color:a.color,fillOpacity:a.fillOpacity,visible:a.visible,notes:notes?a.notes:'',...(a.serviceAttachments?{serviceAttachments:copyServiceAttachments(a.serviceAttachments,notes,meta)}:{}),observation:copyMeta(a.observation,meta,at)};
}
function copyContact(c:Contact,notes:boolean):Contact{return {id:c.id,name:c.name,role:c.role,phone:c.phone,email:c.email,notes:notes?c.notes:''};}
function packageVersion(records:PortableRecords):1|2{
 return [...records.markers,...records.areas,...records.sectors].some(r=>r.observation.serviceSourceId||('serviceAttachments' in r&&r.serviceAttachments?.length))?2:1;
}
export function makePackage(w:Workspace,selection:PackageSelection,view:MapView|null,mode:'selection'|'view',at=Date.now()):PortablePackage{
 const currentView=selection.includeView||mode==='view'?view:null;
 if(mode==='view'&&!currentView)fail('No current map view available.');
 const chosen=mode==='selection'?w.markers.filter(m=>selection.markerIds.includes(m.id)):[];
 const associated=new Set(chosen.flatMap(m=>m.contactIds??[]));
 const contacts=mode==='selection'?w.contacts.filter(c=>selection.contactMode==='all'||selection.contactMode==='associated'&&associated.has(c.id)||selection.contactMode==='manual'&&selection.contactIds.includes(c.id)).map(c=>copyContact(c,selection.includeNotes)):[];
 const ids=new Set(contacts.map(c=>c.id));
 const areas=mode==='selection'?w.areas.filter(a=>selection.areaIds.includes(a.id)):[];
 const records:PortableRecords=mode==='view'?emptyRecords():{markers:chosen.map(m=>copyMarker(m,ids,selection.includeNotes,selection.includeMetadata,at)),sectors:w.sectors.filter(s=>selection.sectorIds.includes(s.id)).map(s=>copySector(s,selection.includeNotes,selection.includeMetadata,at)),areas:areas.map(a=>copyArea(a,selection.includeNotes,selection.includeMetadata,at)),contacts};
 const layers=currentView?(mode==='view'?w.areas:areas).map(a=>({id:a.id,visible:a.visible,fillOpacity:a.fillOpacity})):[];
 return parsePackage({kind:'core-awareness-package',version:packageVersion(records),mode,exportedAt:new Date(at).toISOString(),records,view:currentView,layers});
}
export function parsePackage(raw:unknown):PortablePackage{
 bounded(raw);
 const p=object(raw);keys(p,['kind','version','mode','exportedAt','records','view','layers']);
 if(p.kind!=='core-awareness-package'||(p.version!==1&&p.version!==2)||(p.mode!=='selection'&&p.mode!=='view')||typeof p.exportedAt!=='string'||!Number.isFinite(Date.parse(p.exportedAt)))fail('Unsupported package format or timestamp.');
 const records=object(p.records);keys(records,['markers','sectors','areas','contacts']);
 const markers=array(records.markers),sectors=array(records.sectors),areas=array(records.areas),contacts=array(records.contacts);
 if(markers.length+sectors.length+areas.length+contacts.length>500)fail('Package exceeds 500 records.');
 let vertices=0;for(const record of [...sectors,...areas]){vertices+=array(object(record).coordinates).length;if(vertices>10000)fail('Package exceeds 10,000 boundary vertices.');}
 if(p.mode==='view'&&(markers.length||sectors.length||areas.length||contacts.length||p.view===null))fail('View package cannot contain records and must contain a map view.');
 if(p.mode==='selection'&&!markers.length&&!sectors.length&&!areas.length&&!contacts.length)fail('Select at least one record, or use view-only sharing.');
 const view=p.view===null?null:validateView(p.view);
 const layers=array(p.layers);if(layers.length>500||(!view&&layers.length))fail('Invalid layer preferences.');
 const seen=new Set<string>();const areaIds=new Set(areas.map(a=>object(a).id));
 const layerPrefs=layers.map(raw=>{const l=object(raw);keys(l,['id','visible','fillOpacity']);if(typeof l.id!=='string'||!l.id.length||l.id.length>256||seen.has(l.id)||typeof l.visible!=='boolean'||typeof l.fillOpacity!=='number'||!Number.isFinite(l.fillOpacity)||l.fillOpacity<0||l.fillOpacity>1||p.mode==='selection'&&!areaIds.has(l.id))fail('Invalid layer preference.');seen.add(l.id as string);return {id:l.id as string,visible:l.visible as boolean,fillOpacity:l.fillOpacity as number};});
 // Reuse canonical record and reference validation before allowlisting fields.
 const validated=validateWorkspace({...emptyWorkspace(),id:'portable-validation',markers,sectors,areas,contacts,view});
 const ids=new Set(validated.contacts.map(c=>c.id)),at=Date.parse(p.exportedAt as string);
 if(p.version===1&&packageVersion(validated)===2)fail('Service-linked records require package version 2.');
 return {kind:'core-awareness-package',version:p.version as 1|2,mode:p.mode as PortablePackage['mode'],exportedAt:p.exportedAt as string,records:{markers:validated.markers.map(m=>copyMarker(m,ids,true,true,at)),sectors:validated.sectors.map(s=>copySector(s,true,true,at)),areas:validated.areas.map(a=>copyArea(a,true,true,at)),contacts:validated.contacts.map(c=>copyContact(c,true))},view,layers:layerPrefs};
}
export function packageSummary(current:Workspace,p:PortablePackage){
 const count=(a:{id:string}[],b:{id:string}[])=>a.filter(x=>b.some(y=>y.id===x.id)).length;
 return {markers:p.records.markers.length,sectors:p.records.sectors.length,areas:p.records.areas.length,contacts:p.records.contacts.length,existing:count(p.records.markers,current.markers)+count(p.records.sectors,current.sectors)+count(p.records.areas,current.areas)+count(p.records.contacts,current.contacts),view:!!p.view};
}
export function applyPackage(current:Workspace,input:unknown,mode:'add'|'replace'|'view',applyView:boolean,at=Date.now()):Workspace{
 const p=parsePackage(input);
 if(mode==='view'&&!p.view)fail('Package has no view to apply.');
 if(mode!=='view'&&p.mode==='view')fail('View-only packages cannot replace or add records.');
 const base=mode==='replace'?emptyWorkspace():current;
 const records=p.records;
 const existingContacts=new Map(base.contacts.map(c=>[c.id,c]));
 if(mode!=='view')for(const c of records.contacts){const existing=existingContacts.get(c.id);if(existing&&JSON.stringify(copyContact(existing,true))!==JSON.stringify(c))fail('Contact ID conflicts with an existing contact. No records were imported.');}
 const reattribute=<T extends {observation:ObservationMeta}>(v:T):T=>{
   const m=v.observation,ref=publicServiceReference(m.reference)??[attribution(m),'Portable package '+p.exportedAt+' · original source '+m.source,m.reference&&!attribution(m)?m.reference:undefined].filter(Boolean).join(' · ');
   return {...v,observation:{...observation('import',m.observedAt,at,m.creator,ref),...(qualifiedServiceIdentity(m.reference,m.serviceSourceId)?{serviceSourceId:m.serviceSourceId}:{})}};
 };
 const novel=<T extends {id:string;observation:ObservationMeta}>(incoming:T[],old:T[])=>incoming.filter(v=>!old.some(x=>x.id===v.id)).map(reattribute);
 const markers=mode==='view'?[]:novel(records.markers,base.markers),sectors=mode==='view'?[]:novel(records.sectors,base.sectors),areas=mode==='view'?[]:novel(records.areas,base.areas),contacts=mode==='view'?[]:records.contacts.filter(c=>!existingContacts.has(c.id));
 const useView=(mode==='view'||applyView)&&p.view!==null;
 const prefs=new Map(p.layers.map(l=>[l.id,l]));
 const allAreas=[...base.areas,...areas].map(a=>{const pref=useView?prefs.get(a.id):undefined;return pref?{...a,visible:pref.visible,fillOpacity:pref.fillOpacity}:a;});
 const result:Workspace={...base,markers:[...base.markers,...markers],sectors:[...base.sectors,...sectors],areas:allAreas,contacts:[...base.contacts,...contacts],view:useView?p.view:base.view,changes:[...base.changes,...markers.map(m=>change('marker','import',null,m,at)),...sectors.map(s=>change('sector','import',null,s,at)),...areas.map(a=>change('area','import',null,a,at))]};
 bounded(result);return validateWorkspace(result);
}
