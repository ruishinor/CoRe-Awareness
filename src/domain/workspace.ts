import type { MapMarker, OperationalSector, ChatMessage, ObservationMeta } from '../types/cop';
import { isMapLatLng, normalizeSectorRing, sectorAreaKm2, toGeoPosition } from '../utils/sectorGeoJson';

export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
// Retain the original storage slot so an older client fails closed instead of opening an empty workspace.
export const STORAGE_KEY = 'core-awareness.workspace.v1';
export const WORKSPACE_SCHEMA_VERSION = 2 as const;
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
export type Change = { id:string; objectType:'marker'|'sector'; objectId:string; action:'create'|'import'|'delete'|'status'|'edit'|'restore'; actor:string; at:number; before: Observed<MapMarker | OperationalSector> | null; after: Observed<MapMarker | OperationalSector> | null };
export interface Workspace {
  schemaVersion: typeof WORKSPACE_SCHEMA_VERSION;
  kind: 'local';
  id: string;
  revision: number;
  markers: Observed<MapMarker>[];
  sectors: Observed<OperationalSector>[];
  messages: Observed<ChatMessage>[];
  changes: Change[];
  manualPosition: LocalPosition | null;
}
export function emptyWorkspace(): Workspace {
  return {schemaVersion:WORKSPACE_SCHEMA_VERSION,kind:'local',id:newId(),revision:0,markers:[],sectors:[],messages:[],changes:[],manualPosition:null};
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
function meta(x:unknown) {const m=obj(x);check(id(m.creator)&&one(m.source,['manual','import','local'])&&(m.observedAt===null||time(m.observedAt))&&time(m.modifiedAt)&&m.uncertainty==='unverified'&&(m.reference===undefined||str(m.reference)),'Invalid observation provenance');}
function marker(x:unknown) {const m=obj(x);check(id(m.id)&&one(m.type,['HAZARD','VICTIM','STAGING_AREA','MEDICAL','WATER','SUPPLY','RALLY'])&&coords(m.latitude,m.longitude)&&str(m.createdBy)&&time(m.timestamp)&&str(m.remarks)&&(m.resolvedAt===undefined||time(m.resolvedAt))&&(m.priority===undefined||one(m.priority,['CRITICAL','HIGH','ROUTINE']))&&(m.elevationMeters===undefined||num(m.elevationMeters)),'Invalid marker');meta(m.observation);}
function sector(x:unknown) {const s=obj(x);check(id(s.id)&&str(s.name)&&one(s.status,['cleared','in_progress','unsearched'])&&str(s.assignedTeam)&&one(s.priority,['HIGH','MEDIUM','LOW'])&&str(s.notes)&&Array.isArray(s.coordinates),'Invalid sector');
  const ring=s.coordinates.map(p=>{check(Array.isArray(p)&&p.length===2&&coords(p[0],p[1]),'Invalid sector coordinates');return toGeoPosition(p as [number,number]);});
  const normalized=normalizeSectorRing(ring);check(JSON.stringify(normalized)===JSON.stringify(s.coordinates),'Sector ring must be normalized');
  check(num(s.areaKm2)&&Math.abs(s.areaKm2-sectorAreaKm2(normalized))<1e-9,'Invalid sector area');meta(s.observation);
}
function message(x:unknown) {const m=obj(x);check(id(m.id)&&id(m.senderUid)&&str(m.callsign)&&str(m.message)&&time(m.timestamp)&&typeof m.isEmergency==='boolean','Invalid local message');meta(m.observation);}
function collection(x:unknown, validate:(v:unknown)=>void) {check(Array.isArray(x),'Expected collection');const ids=new Set<unknown>();for(const v of x){validate(v);const key=obj(v).id;check(!ids.has(key),'Duplicate ID');ids.add(key);}}
export function validateWorkspace(raw:unknown): Workspace {
  const w=obj(raw);check((w.schemaVersion===1||w.schemaVersion===WORKSPACE_SCHEMA_VERSION)&&w.kind==='local'&&id(w.id)&&time(w.revision),'Unsupported workspace schema or demo data');
  collection(w.markers,marker);collection(w.sectors,sector);collection(w.messages,message);
  collection(w.changes,x=>{const c=obj(x);check(id(c.id)&&id(c.objectId)&&one(c.objectType,['marker','sector'])&&one(c.action,['create','import','delete','status','edit','restore'])&&id(c.actor)&&time(c.at),'Invalid change');
    const validate=c.objectType==='marker'?marker:sector;
    for(const v of [c.before,c.after])if(v!==null){validate(v);check(obj(v).id===c.objectId,'Change object mismatch');}
    check(c.action==='delete'?c.before!==null&&c.after===null:c.action==='status'?c.objectType==='sector'&&c.before!==null&&c.after!==null:c.action==='edit'?c.objectType==='marker'&&c.before!==null&&c.after!==null:c.action==='restore'?c.objectType==='marker'&&c.before===null&&c.after!==null:c.before===null&&c.after!==null,'Invalid change transition');
  });
  if(w.manualPosition!==null){const p=obj(w.manualPosition);check(p.source==='manual'&&coords(p.lat,p.lng)&&p.altitude===null&&p.accuracy===null&&time(p.observedAt),'Invalid manual position');}
  // Validate the full snapshot before migrating; reads do not write storage.
  return (w.schemaVersion===1?{...w,schemaVersion:WORKSPACE_SCHEMA_VERSION}:raw) as Workspace;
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
