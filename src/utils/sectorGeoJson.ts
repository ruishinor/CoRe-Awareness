import { LOCAL_MARKER_TYPES, type MapMarker, type MarkerType, type OperationalSector, type GeographicArea } from '../types/cop';

export type LatLng = [number, number];
type Position = [number, number]; // RFC 7946 [longitude, latitude]
export const MAX_MAP_LAT = 85.0511287798066; // Leaflet default EPSG:3857
const MAX_FEATURES = 500;
const MAX_RING_VERTICES = 500;
const MAX_TOTAL_VERTICES = 10000;
const EARTH_RADIUS_M = 6371008.8;
const RAD = Math.PI / 180;

export function isMapLatLng(lat: number, lng: number): boolean {
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= MAX_MAP_LAT && Math.abs(lng) <= 180;
}
function fail(message: string): never { throw new Error(message); }
function record(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) fail('Expected an object.');
  return value as Record<string, unknown>;
}
function position(value: unknown): Position {
  if (!Array.isArray(value) || value.length !== 2 || typeof value[0] !== 'number' || typeof value[1] !== 'number' || !isMapLatLng(value[1], value[0])) {
    fail('Expected two finite coordinates [longitude, latitude], within ±180° longitude and ±85.0511° latitude (Web Mercator).');
  }
  return [value[0], value[1]];
}
export function toGeoPosition([lat, lng]: LatLng): Position { return position([lng, lat]); }
function same(a: Position, b: Position): boolean { return a[0] === b[0] && a[1] === b[1]; }
function cross(a: Position, b: Position, c: Position): number {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}
function onSegment(a: Position, b: Position, p: Position): boolean {
  return cross(a, b, p) === 0 && p[0] >= Math.min(a[0], b[0]) && p[0] <= Math.max(a[0], b[0]) && p[1] >= Math.min(a[1], b[1]) && p[1] <= Math.max(a[1], b[1]);
}
function intersects(a: Position, b: Position, c: Position, d: Position): boolean {
  const x = cross(a,b,c), y = cross(a,b,d), z = cross(c,d,a), w = cross(c,d,b);
  return ((x > 0 && y < 0 || x < 0 && y > 0) && (z > 0 && w < 0 || z < 0 && w > 0)) ||
    onSegment(a,b,c) || onSegment(a,b,d) || onSegment(c,d,a) || onSegment(c,d,b);
}

/** Normalize a bounded, simple, single exterior ring. Internal rings are open, [lat,lng]. */
export function normalizeSectorRing(value: unknown): LatLng[] {
  if (!Array.isArray(value) || value.length < 3 || value.length > MAX_RING_VERTICES + 1) fail('A sector needs 3–500 distinct vertices.');
  const ring = value.map(position);
  if (same(ring[0], ring[ring.length - 1])) ring.pop();
  const n = ring.length;
  if (n < 3 || n > MAX_RING_VERTICES || new Set(ring.map(p => p.join(','))).size !== n) fail('Ring has repeated vertices or an invalid vertex count.');
  const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
  if (Math.max(...xs) - Math.min(...xs) > 5 || Math.max(...ys) - Math.min(...ys) > 5) fail('Only local sectors spanning at most 5° per axis are supported; antimeridian-crossing sectors are unsupported.');
  let signed = 0;
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n], c = ring[(i + 2) % n];
    signed += cross(ring[0], a, b);
    if (cross(a,b,c) === 0 && (b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1]) < 0) fail('Ring doubles back along an edge.');
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue; // neighbouring closing edge
      if (intersects(a,b,ring[j],ring[(j+1)%n])) fail('Ring self-intersects or touches a non-adjacent edge.');
    }
  }
  if (signed === 0) fail('Ring has zero area.');
  if (signed < 0) ring.reverse(); // exterior CCW in longitude/latitude space
  return ring.map(([lng,lat]) => [lat,lng]);
}

/** Spherical surface integral along RFC 7946 straight lon/lat segments, not terrain area. */
export function sectorAreaKm2(ring: LatLng[]): number {
  if (ring.length < 3) fail('A sector needs at least three vertices.');
  const originSin = Math.sin(ring[0][0] * RAD);
  let integral = 0;
  for (let i = 0; i < ring.length; i++) {
    const [lat1,lng1] = ring[i], [lat2,lng2] = ring[(i+1)%ring.length];
    const half = (lat2-lat1)*RAD/2;
    const avgSin = Math.sin((lat1+lat2)*RAD/2) * (half === 0 ? 1 : Math.sin(half)/half);
    integral += (lng2-lng1)*RAD*(avgSin-originSin);
  }
  const area = Math.abs(integral)*EARTH_RADIUS_M**2/1e6;
  if (!Number.isFinite(area) || area <= 0) fail('Sector area is zero or below supported numerical precision.');
  return area;
}

export function sectorFeature(s: OperationalSector) {
  const ring = normalizeSectorRing(s.coordinates.map(toGeoPosition)).map(toGeoPosition);
  return { type: 'Feature', properties: {id:s.id,name:s.name,status:s.status,assignedTeam:s.assignedTeam,priority:s.priority,areaKm2:sectorAreaKm2(ring.map(([lng,lat])=>[lat,lng])),notes:s.notes}, geometry:{type:'Polygon',coordinates:[[...ring,ring[0]]]}};
}
export function areaFeature(a:GeographicArea){
 const ring=normalizeSectorRing(a.coordinates.map(toGeoPosition)).map(toGeoPosition);
 return {type:'Feature',properties:{kind:'area',id:a.id,name:a.name,purpose:a.purpose,notes:a.notes,color:a.color,fillOpacity:a.fillOpacity,visible:a.visible},geometry:{type:'Polygon',coordinates:[[...ring,ring[0]]]}};
}
export function markerFeature(m: MapMarker) {
  return {type:'Feature',properties:{id:m.id,type:m.type,remarks:m.remarks,createdBy:m.createdBy,timestamp:m.timestamp,priority:m.priority,elevationMeters:m.elevationMeters,supportingPurposes:m.supportingPurposes,noteSuggestions:m.noteSuggestions,freeNotes:m.freeNotes,savedName:m.savedName,address:m.address,referenceState:m.referenceState,sourceReference:m.observation?.reference?.includes('© Kartverket')?m.observation.reference:undefined},geometry:{type:'Point',coordinates:toGeoPosition([m.latitude,m.longitude])}};
}
function plain(value: unknown, fallback: string, key: string): string {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || value.length > 2000) fail(`${key} must be text of at most 2000 characters.`);
  return value;
}
function choice<const T extends string>(value: unknown, allowed: readonly T[], fallback: T, key: string): T {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !allowed.includes(value as T)) fail(`Invalid ${key}; expected ${allowed.join(', ')}.`);
  return value as T;
}
const MARKER_TYPES: readonly MarkerType[] = ['HAZARD','VICTIM','STAGING_AREA','MEDICAL','WATER','SUPPLY','RALLY'];
export interface ImportedMapData { sectors: OperationalSector[]; areas: Omit<GeographicArea,'observation'>[]; markers: MapMarker[]; skippedDemoPeers: number; }

/** All-or-nothing import of supported operational features. Demo telemetry is never imported as live data. */
export function parseMapGeoJson(data: unknown, fileName: string, importId: string, now = Date.now(), localExtended=false, unclassifiedAsAreas=false): ImportedMapData {
  const collection = record(data);
  if (collection.type !== 'FeatureCollection' || !Array.isArray(collection.features) || collection.features.length === 0 || collection.features.length > MAX_FEATURES) fail('Expected a FeatureCollection with 1–500 features.');
  if ('crs' in collection) fail('Custom CRS is unsupported; use RFC 7946 WGS84 coordinates.');
  const result: ImportedMapData = {sectors:[],areas:[],markers:[],skippedDemoPeers:0};
  let totalVertices = 0;
  for (const [i, raw] of collection.features.entries()) {
    try {
      const f = record(raw);
      if (f.type !== 'Feature') fail('Expected a GeoJSON Feature.');
      const g = record(f.geometry), p = f.properties === null || f.properties === undefined ? {} : record(f.properties);
      if ('crs' in f || 'crs' in g) fail('Custom CRS is unsupported.');
      const id = `imported-${importId}-${i}`;
      if (g.type === 'Polygon') {
        if (!Array.isArray(g.coordinates) || g.coordinates.length !== 1) fail('Polygon holes are unsupported; provide one exterior ring.');
        const coordinates = normalizeSectorRing(g.coordinates[0]);
        totalVertices += coordinates.length;
        if (totalVertices > MAX_TOTAL_VERTICES) fail('Import exceeds 10,000 sector vertices.');
        if(localExtended&&(p.kind==='area'||(unclassifiedAsAreas&&p.kind===undefined&&p.status===undefined&&p.assignedTeam===undefined&&p.assigned_team===undefined))){
          const name=plain(p.name,`Imported area ${i+1}`,'name'),purpose=plain(p.purpose,'','purpose'),notes=plain(p.notes,'','notes');
          const color=p.color??'#0891b2',fillOpacity=p.fillOpacity??.22,visible=p.visible??true;
          if(!name.trim()||name.length>256||purpose.length>256||typeof color!=='string'||!/^#[0-9a-fA-F]{6}$/.test(color)||typeof fillOpacity!=='number'||!Number.isFinite(fillOpacity)||fillOpacity<0||fillOpacity>1||typeof visible!=='boolean')fail('Invalid geographical area properties.');
          result.areas.push({id,name,purpose,notes,coordinates,areaKm2:sectorAreaKm2(coordinates),color,fillOpacity,visible});
          continue;
        }
        if(p.kind==='area')fail('General area import is supported only in the local workspace.');
        if (p.assignedTeam !== undefined && p.assigned_team !== undefined && p.assignedTeam !== p.assigned_team) fail('Conflicting assignedTeam and assigned_team values.');
        result.sectors.push({id,name:plain(p.name !== undefined ? p.name : p.sector_id,`Imported sector ${i+1}`,'name'),status:choice(p.status,['cleared','in_progress','unsearched'],'unsearched','status'),coordinates,areaKm2:sectorAreaKm2(coordinates),assignedTeam:plain(p.assignedTeam !== undefined ? p.assignedTeam : p.assigned_team,'Unassigned','assignedTeam'),priority:choice(p.priority,['HIGH','MEDIUM','LOW'],'MEDIUM','priority'),notes:plain(p.notes,`Imported from ${fileName}`,'notes')});
      } else if (g.type === 'Point') {
        const [longitude,latitude] = position(g.coordinates);
        if (p.simulated === true && p.type === undefined) { result.skippedDemoPeers++; continue; }
        if (p.simulated !== undefined) fail('Simulated points cannot be imported as operational markers.');
        if (typeof p.type !== 'string' || !(localExtended?LOCAL_MARKER_TYPES:MARKER_TYPES).includes(p.type as MarkerType)) fail('Point must specify a supported marker type.');
        const timestamp = p.timestamp === undefined ? now : p.timestamp;
        if (typeof timestamp !== 'number' || !Number.isSafeInteger(timestamp) || timestamp < 0) fail('Invalid marker timestamp; use non-negative Unix milliseconds.');
        const elevation = p.elevationMeters;
        if (elevation !== undefined && (typeof elevation !== 'number' || !Number.isFinite(elevation))) fail('Invalid elevationMeters.');
        const extended:Partial<MapMarker>={};
        if(localExtended){
          if(p.supportingPurposes!==undefined){if(!Array.isArray(p.supportingPurposes)||p.supportingPurposes.length>LOCAL_MARKER_TYPES.length||p.supportingPurposes.some(v=>typeof v!=='string'||!LOCAL_MARKER_TYPES.includes(v as MarkerType)||v===p.type)||new Set(p.supportingPurposes).size!==p.supportingPurposes.length)fail('Invalid supporting purposes');extended.supportingPurposes=p.supportingPurposes as MarkerType[];}
          if(p.noteSuggestions!==undefined){if(!Array.isArray(p.noteSuggestions)||p.noteSuggestions.length>100||p.noteSuggestions.some(v=>typeof v!=='string'||!v.length||v.length>256)||new Set(p.noteSuggestions).size!==p.noteSuggestions.length)fail('Invalid note suggestions');extended.noteSuggestions=p.noteSuggestions as string[];}
          if(p.freeNotes!==undefined)extended.freeNotes=plain(p.freeNotes,'','freeNotes');
          if(p.savedName!==undefined){const name=plain(p.savedName,'','savedName');if(!name.length||name.length>256)fail('Invalid saved location name');extended.savedName=name;}
          if(p.address!==undefined){const address=plain(p.address,'','address');if(address.length>500)fail('Invalid address');extended.address=address;}
          if(p.referenceState!==undefined){if(p.type!=='TURNAROUND'&&p.type!=='REFERENCE')fail('Invalid reference state');extended.referenceState=choice(p.referenceState,['planned','historical'],'planned','reference state');}
        }
        result.markers.push({...extended,id,type:p.type as MarkerType,latitude,longitude,createdBy:plain(p.createdBy,'Imported','createdBy'),remarks:plain(p.remarks,'','remarks'),timestamp,priority:p.priority === undefined ? undefined : choice(p.priority,['CRITICAL','HIGH','ROUTINE'],'ROUTINE','priority'),elevationMeters:elevation as number | undefined});
      } else {
        fail(`Unsupported geometry: ${typeof g.type === 'string' ? g.type.slice(0,80) : 'unknown'}. Use simple Polygons or operational marker Points; MultiPolygons are unsupported.`);
      }
    } catch (error) { fail(`Feature ${i+1}: ${error instanceof Error ? error.message : 'Invalid feature.'}`); }
  }
  if (!result.sectors.length && !result.markers.length && !result.areas.length) fail('No importable sectors or markers. Simulated peer points are not restored.');
  return result;
}
