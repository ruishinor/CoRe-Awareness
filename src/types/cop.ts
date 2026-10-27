export type MarkerType = 
  | 'HAZARD'
  | 'VICTIM'
  | 'STAGING_AREA'
  | 'MEDICAL'
  | 'WATER'
  | 'SUPPLY'
  | 'RALLY';

export interface MapMarker {
  id: string;
  type: MarkerType;
  latitude: Double;
  longitude: Double;
  createdBy: string;
  timestamp: number;
  remarks: string;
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
  id: string;
  senderUid: string;
  callsign: string;
  message: string;
  timestamp: number;
  isEmergency: boolean;
}

export interface OperationalSector {
  id: string;
  name: string;
  status: 'cleared' | 'in_progress' | 'unsearched';
  coordinates: [number, number][]; // [lat, lng] array
  areaKm2: number;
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
  durationMinutes: number;
  elevationGainMeters: number;
  profile: ElevationNode[];
}

export type MapTileMode = 'dark' | 'topo' | 'osm' | 'offline_cached';
