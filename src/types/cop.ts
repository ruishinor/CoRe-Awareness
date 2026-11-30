import type {ServiceAttachment} from '../domain/serviceAwareness';

export interface ObservationMeta {
  creator: string;
  source: 'manual' | 'import' | 'local';
  observedAt: number | null;
  modifiedAt: number;
  uncertainty: 'unverified';
  reference?: string;
  /** Registry identity for manually transcribed service information, not a verified incident. */
  serviceSourceId?: string;
}

export type MarkerType = 
  | 'HAZARD'
  | 'VICTIM'
  | 'STAGING_AREA'
  | 'MEDICAL'
  | 'WATER'
  | 'SUPPLY'
  | 'RALLY'
  | 'INFORMATION'
  | 'TURNAROUND'
  | 'REFERENCE';

export const LOCAL_MARKER_TYPES: readonly MarkerType[] = ['HAZARD','VICTIM','STAGING_AREA','MEDICAL','WATER','SUPPLY','RALLY','INFORMATION','TURNAROUND','REFERENCE'];
export type MarkerPriority = 'CRITICAL' | 'HIGH' | 'ROUTINE';
export interface Contact {
  id: string;
  name: string;
  role: string;
  phone: string;
  email: string;
  notes: string;
}
export interface MarkerDetails {
  supportingPurposes?: MarkerType[];
  noteSuggestions?: string[];
  freeNotes?: string;
  contactIds?: string[];
  priority?: MarkerPriority;
  savedName?: string;
  address?: string;
  referenceState?: 'planned' | 'historical';
}
export function composeNotes(suggestions:string[],free:string):string {
  return [suggestions.join(', '),free.trim()].filter(Boolean).join('\n');
}


export interface MapMarker extends MarkerDetails {
  serviceAttachments?: ServiceAttachment[];
  observation?: ObservationMeta;
  id: string;
  type: MarkerType;
  latitude: Double;
  longitude: Double;
  createdBy: string;
  timestamp: number;
  remarks: string;
  resolvedAt?: number;
  elevationMeters?: number;
  priority?: 'CRITICAL' | 'HIGH' | 'ROUTINE';
}

export type Double = number;

export interface PeerLocation {
  uid: string;
  callsign: string;
  role: string;
  latitude: number;
  longitude: number;
  altitude: number;
  accuracy: number;
  batteryLevel: number;
  isEmergency: boolean;
  timestamp: number;
  speedKmh?: number;
  headingDeg?: number;
}

export interface ChatMessage {
  observation?: ObservationMeta;
  id: string;
  senderUid: string;
  callsign: string;
  message: string;
  timestamp: number;
  isEmergency: boolean;
}

export interface GeographicArea {
  serviceAttachments?: ServiceAttachment[];
  id:string;
  name:string;
  purpose:string;
  coordinates:[number,number][];
  areaKm2:number;
  color:string;
  fillOpacity:number;
  visible:boolean;
  notes:string;
  observation:ObservationMeta;
}

export interface OperationalSector {
  observation?: ObservationMeta;
  id: string;
  name: string;
  status: 'cleared' | 'in_progress' | 'unsearched';
  coordinates: [number, number][]; // Open, single exterior ring; internal [lat, lng] (Leaflet order)
  areaKm2: number | null;
  assignedTeam: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  notes: string;
}

export interface ElevationNode {
  distanceMeters: number;
  elevationMeters: number;
}

export interface CalculatedRoute {
  id: string;
  name: string;
  targetMarkerId?: string;
  points: [number, number][]; // [lat, lng]
  distanceMeters: number;
  bearingDeg: number | null;
  origin: 'demo' | 'device' | 'manual';
}

export interface MapView {lat:number;lng:number;zoom:number;basemap:'dark'|'osm'|'topo'}

export type MapTileMode = 'dark' | 'topo' | 'osm' | 'offline_cached';
