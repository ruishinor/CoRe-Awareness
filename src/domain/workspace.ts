import {parseServiceAttachments} from './serviceAwareness';
import {LOCAL_MARKER_TYPES,composeNotes,type Contact,type GeographicArea,type MapView,type MapMarker,type OperationalSector,type ChatMessage,type ObservationMeta} from '../types/cop';
import { isMapLatLng, normalizeSectorRing, sectorAreaKm2, toGeoPosition } from '../utils/sectorGeoJson';

export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
// Retain the original storage slot so an older client fails closed instead of opening an empty workspace.
export const STORAGE_KEY = 'core-awareness.workspace.v1';
export const WORKSPACE_SCHEMA_VERSION = 6 as const;
export const STALE_AFTER_MS = 60_000;
export const newId = () => crypto.randomUUID();
export const ACTOR = 'ALPHA-1 (local)';
export type LocalPosition = { lat: number; lng: number; altitude: number | null; accuracy: number | null; source: 'device' | 'manual' | 'demo'; observedAt: number };
export type LocationState = LocalPosition | { lat: null; lng: null; altitude: null; accuracy: null; source: 'unavailable'; observedAt: null };
export const unavailable: LocationState = {lat:null,lng:null,altitude:null,accuracy:null,source:'unavailable',observedAt:null};
export function locationStatus(p: LocationState, now: number): 'unavailable' | 'stale' | 'manual' | 'simulated' | 'device' {
  if (p.source === 'unavailable') return 'unavailable';
  if (p.source === 'demo') return 'simulated';
  if (p.source === 'manual') return 'manual';
  return now - p.observedAt >= STALE_AFTER_MS ? 'stale' : 'device';
}
export type Observed<T> = T & { observation: ObservationMeta };
export type Change = { id:string; objectType:'marker'|'sector'|'area'; objectId:string; action:'create'|'import'|'delete'|'status'|'edit'|'restore'; actor:string; at:number; before: Observed<MapMarker | OperationalSector | GeographicArea> | null; after: Observed<MapMarker | OperationalSector | GeographicArea> | null };
export interface Workspace {
  schemaVersion: typeof WORKSPACE_SCHEMA_VERSION;
  kind: 'local';
  id: string;
  revision: number;
  markers: Observed<MapMarker>[];
  contacts: Contact[];
  areas: GeographicArea[];
  view: MapView|null;
  sectors: Observed<OperationalSector>[];
  messages: Observed<ChatMessage>[];
  changes: Change[];
  manualPosition: LocalPosition | null;
}
export function emptyWorkspace(): Workspace {
  return {schemaVersion:WORKSPACE_SCHEMA_VERSION,kind:'local',id:newId(),revision:0,markers:[],contacts:[],areas:[],view:null,sectors:[],messages:[],changes:[],manualPosition:null};
}
export function observation(source: ObservationMeta['source'], observedAt:number|null, now=Date.now(), creator=ACTOR, reference?:string): ObservationMeta {
  return { creator, source, observedAt, modifiedAt:now, uncertainty:'unverified', ...(reference ? {reference} : {}) };
}
export function change(objectType: Change['objectType'], action: Change['action'], before: Change['before'], after: Change['after'], at=Date.now()): Change {
  const objectId=(after ?? before)?.id;
  if (!objectId) throw new Error('Change requires an object');
  return {id:newId(),objectType,objectId,action,actor:ACTOR,at,before,after};
}
function check(condition:unknown, message:string): asserts condition {if(!condition) throw new Error(message);}
function obj(x:unknown): Record<string,unknown> {check(x!==null && typeof x==='object' && !Array.isArray(x),'Expected object');return x as Record<string,unknown>;}
function str(x:unknown): x is string {return typeof x==='string';}
function id(x:unknown): x is string {return str(x)&&x.length>0&&x.length<=256;}
function time(x:unknown): x is number {return typeof x==='number'&&Number.isSafeInteger(x)&&x>=0&&x<=8.64e15;}
function num(x:unknown): x is number {return typeof x==='number'&&Number.isFinite(x);}
function one(x:unknown,values:string[]):boolean {return str(x)&&values.includes(x);}
function coords(lat:unknown,lng:unknown):boolean {return num(lat)&&num(lng)&&isMapLatLng(lat,lng);}
function meta(x:unknown) {const m=obj(x);check(id(m.creator)&&one(m.source,['manual','import','local'])&&(m.observedAt===null||time(m.observedAt))&&time(m.modifiedAt)&&m.uncertainty==='unverified'&&(m.reference===undefined||str(m.reference))&&(m.serviceSourceId===undefined||(typeof m.serviceSourceId==='string'&&m.serviceSourceId.length<=100&&/^[a-z0-9-]+$/.test(m.serviceSourceId))),'Invalid observation provenance');}
function uniqueStrings(x:unknown,max:number):x is string[]{return Array.isArray(x)&&x.length<=max&&x.every(v=>id(v))&&new Set(x).size===x.length;}
function contact(x:unknown){const c=obj(x);check(id(c.id)&&id(c.name)&&['role','phone','email','notes'].every(k=>str(c[k])&&(c[k] as string).length<=2000),'Invalid contact');}
function marker(x:unknown) {const m=obj(x);check(id(m.id)&&one(m.type,[...LOCAL_MARKER_TYPES])&&coords(m.latitude,m.longitude)&&str(m.createdBy)&&time(m.timestamp)&&str(m.remarks)&&(m.resolvedAt===undefined||time(m.resolvedAt))&&(m.priority===undefined||one(m.priority,['CRITICAL','HIGH','ROUTINE']))&&(m.elevationMeters===undefined||num(m.elevationMeters)),'Invalid marker');
  check(m.supportingPurposes===undefined||(uniqueStrings(m.supportingPurposes,LOCAL_MARKER_TYPES.length)&&m.supportingPurposes.every(v=>one(v,[...LOCAL_MARKER_TYPES])&&v!==m.type)),'Invalid supporting purposes');
  check(m.contactIds===undefined||uniqueStrings(m.contactIds,100),'Invalid contact references');
  check(m.noteSuggestions===undefined||uniqueStrings(m.noteSuggestions,100),'Invalid note suggestions');
  check(m.freeNotes===undefined||str(m.freeNotes),'Invalid free notes');
  if(m.freeNotes!==undefined||m.noteSuggestions!==undefined)check(m.remarks===composeNotes((m.noteSuggestions??[]) as string[],(m.freeNotes??'') as string),'Inconsistent notes summary');
  check(m.savedName===undefined||id(m.savedName),'Invalid saved location name');
  check(m.address===undefined||(str(m.address)&&m.address.length<=500),'Invalid address');
  check(m.referenceState===undefined||(m.type==='TURNAROUND'||m.type==='REFERENCE')&&one(m.referenceState,['planned','historical']),'Invalid reference state');meta(m.observation);parseServiceAttachments(m.serviceAttachments);}
function sector(x:unknown) {const s=obj(x);check(id(s.id)&&str(s.name)&&one(s.status,['cleared','in_progress','unsearched'])&&str(s.assignedTeam)&&one(s.priority,['HIGH','MEDIUM','LOW'])&&str(s.notes)&&Array.isArray(s.coordinates),'Invalid sector');
  const ring=s.coordinates.map(p=>{check(Array.isArray(p)&&p.length===2&&coords(p[0],p[1]),'Invalid sector coordinates');return toGeoPosition(p as [number,number]);});
  const normalized=normalizeSectorRing(ring);check(JSON.stringify(normalized)===JSON.stringify(s.coordinates),'Sector ring must be normalized');
  check(num(s.areaKm2)&&Math.abs(s.areaKm2-sectorAreaKm2(normalized))<1e-9,'Invalid sector area');meta(s.observation);
}
function area(x:unknown){const a=obj(x);check(id(a.id)&&id(a.name)&&str(a.purpose)&&a.purpose.length<=256&&str(a.notes)&&a.notes.length<=2000&&str(a.color)&&/^#[0-9a-fA-F]{6}$/.test(a.color)&&num(a.fillOpacity)&&a.fillOpacity>=0&&a.fillOpacity<=1&&typeof a.visible==='boolean'&&Array.isArray(a.coordinates),'Invalid area');
  const ring=a.coordinates.map(p=>{check(Array.isArray(p)&&p.length===2&&coords(p[0],p[1]),'Invalid area coordinates');return toGeoPosition(p as [number,number]);});
  const normalized=normalizeSectorRing(ring);check(JSON.stringify(normalized)===JSON.stringify(a.coordinates),'Area ring must be normalized');check(num(a.areaKm2)&&Math.abs(a.areaKm2-sectorAreaKm2(normalized))<1e-9,'Invalid area size');meta(a.observation);parseServiceAttachments(a.serviceAttachments);
}
function message(x:unknown) {const m=obj(x);check(id(m.id)&&id(m.senderUid)&&str(m.callsign)&&str(m.message)&&time(m.timestamp)&&typeof m.isEmergency==='boolean','Invalid local message');meta(m.observation);}
function collection(x:unknown, validate:(v:unknown)=>void) {check(Array.isArray(x),'Expected collection');const ids=new Set<unknown>();for(const v of x){validate(v);const key=obj(v).id;check(!ids.has(key),'Duplicate ID');ids.add(key);}}
export function validateView(raw:unknown):MapView{const v=obj(raw);check(coords(v.lat,v.lng)&&num(v.zoom)&&Number.isInteger(v.zoom)&&v.zoom>=0&&v.zoom<=19&&one(v.basemap,['dark','osm','topo']),'Invalid map view');return {lat:v.lat as number,lng:v.lng as number,zoom:v.zoom as number,basemap:v.basemap as MapView['basemap']};}
export function validateWorkspace(raw:unknown): Workspace {
  const w=obj(raw);check((w.schemaVersion===1||w.schemaVersion===2||w.schemaVersion===3||w.schemaVersion===4||w.schemaVersion===5||w.schemaVersion===WORKSPACE_SCHEMA_VERSION)&&w.kind==='local'&&id(w.id)&&time(w.revision),'Unsupported workspace schema or demo data');
  const contacts=(w.schemaVersion===3||w.schemaVersion===4||w.schemaVersion===5||w.schemaVersion===6)?w.contacts:[];
  const areas=(w.schemaVersion===4||w.schemaVersion===5||w.schemaVersion===6)?w.areas:[];
  const view=(w.schemaVersion===5||w.schemaVersion===6)?w.view:null;
  if(view!==null)validateView(view);
  collection(areas,area);
  collection(contacts,contact);
  collection(w.markers,marker);collection(w.sectors,sector);collection(w.messages,message);
  const contactIds=new Set((contacts as Contact[]).map(c=>c.id));
  for(const m of w.markers as MapMarker[])check((m.contactIds??[]).every(v=>contactIds.has(v)),'Missing contact reference');
  collection(w.changes,x=>{const c=obj(x);check(id(c.id)&&id(c.objectId)&&one(c.objectType,['marker','sector','area'])&&one(c.action,['create','import','delete','status','edit','restore'])&&id(c.actor)&&time(c.at),'Invalid change');
    const validate=c.objectType==='marker'?marker:c.objectType==='area'?area:sector;
    for(const v of [c.before,c.after])if(v!==null){validate(v);check(obj(v).id===c.objectId,'Change object mismatch');}
    check(c.action==='delete'?c.before!==null&&c.after===null:c.action==='status'?c.objectType==='sector'&&c.before!==null&&c.after!==null:c.action==='edit'?c.before!==null&&c.after!==null:c.action==='restore'?c.objectType==='marker'&&c.before===null&&c.after!==null:c.before===null&&c.after!==null,'Invalid change transition');
  });
  if(w.manualPosition!==null){const p=obj(w.manualPosition);check(p.source==='manual'&&coords(p.lat,p.lng)&&p.altitude===null&&p.accuracy===null&&time(p.observedAt),'Invalid manual position');}
  // Validate the full snapshot before migrating; reads do not write storage.
  return (w.schemaVersion!==WORKSPACE_SCHEMA_VERSION?{...w,contacts,areas,view,schemaVersion:WORKSPACE_SCHEMA_VERSION}:raw) as Workspace;
}
export function restoreWorkspaceSnapshot(input:unknown):Workspace {
  const candidate=obj(input);
  if(candidate.kind==='local-handover'){
    check(candidate.shared===false&&candidate.acknowledged===false&&str(candidate.exportedAt)&&Number.isFinite(Date.parse(candidate.exportedAt)),'Invalid local handover envelope');
    return validateWorkspace(candidate.workspace);
  }
  return validateWorkspace(input);
}
export interface StorageBoundary { getItem(key:string):string|null; setItem(key:string,value:string):void; removeItem(key:string):void }
export function readWorkspace(storage:StorageBoundary): {workspace:Workspace;raw:string|null} {
  const raw=storage.getItem(STORAGE_KEY);
  return {workspace:raw===null?emptyWorkspace():validateWorkspace(JSON.parse(raw)),raw};
}
export function writeWorkspace(storage:StorageBoundary, expected:string|null, next:Workspace):string {
  if(storage.getItem(STORAGE_KEY)!==expected) throw new Error('Workspace changed in another tab. Export if needed, then reload.');
  const raw=JSON.stringify(validateWorkspace(next));
  if (new TextEncoder().encode(raw).byteLength > MAX_BACKUP_BYTES) throw new Error('Workspace exceeds the 5 MB backup limit. Export and archive records before adding more.');
  storage.setItem(STORAGE_KEY,raw);
  return raw;
}
export function deleteWorkspace(storage:StorageBoundary, expected:string|null) {
  if(storage.getItem(STORAGE_KEY)!==expected) throw new Error('Workspace changed in another tab. Reload before deleting.');
  storage.removeItem(STORAGE_KEY);
}
