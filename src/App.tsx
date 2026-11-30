import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Plus, 
  Navigation, 
  MessageSquare, 
  AlertOctagon, 
  Compass, 
  Mountain, 
  Layers,
  Sparkles,
  Info
} from 'lucide-react';
import { 
  MapMarker, 
  PeerLocation, 
  OperationalSector, 
  ChatMessage, 
  CalculatedRoute, 
  MapTileMode,
  MarkerType
} from './types/cop';
import { 
  BASE_OPERATIONAL_CENTER, 
  INITIAL_PEERS, 
  INITIAL_MARKERS, 
  INITIAL_SECTORS, 
  INITIAL_CHAT 
} from './data/initialData';
import { calculateDirectLine, formatCoordinates } from './utils/geoUtils';
import { startSosAlarm, stopSosAlarm, playRadioChirp } from './utils/audioAlert';
import { TopStatusBar } from './components/TopStatusBar';
import { TacticalMap } from './components/TacticalMap';
import { MarkerSelectionSheet } from './components/MarkerSelectionSheet';
import { BroadcastChatSheet } from './components/BroadcastChatSheet';
import { ElevationChartModal } from './components/ElevationChartModal';
import { OfflineManagerModal } from './components/OfflineManagerModal';
import { SectorDetailsModal } from './components/SectorDetailsModal';
import { AndroidCodeModal } from './components/AndroidCodeModal';

export default function App() {
  // User Telemetry State
  const [userLocation, setUserLocation] = useState<{lat: number; lng: number; altitude: number | null; accuracy: number | null; source: 'demo' | 'device'}>({
    lat: BASE_OPERATIONAL_CENTER[0],
    lng: BASE_OPERATIONAL_CENTER[1],
    altitude: null,
    accuracy: null,
    source: 'demo',
  });
  const [callsign] = useState('ALPHA-1 (local)');
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null);
  const [isSosActive, setIsSosActive] = useState(false);

  // Common Operating Picture State
  const [markers, setMarkers] = useState<MapMarker[]>(INITIAL_MARKERS);
  const [peers] = useState<PeerLocation[]>(INITIAL_PEERS);
  const [sectors, setSectors] = useState<OperationalSector[]>(INITIAL_SECTORS);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(INITIAL_CHAT);
  const [activeRoute, setActiveRoute] = useState<CalculatedRoute | null>(null);

  // Map & Orientation State
  const [tileMode, setTileMode] = useState<MapTileMode>('dark');
  const isCompassMode = false;
  const compassHeading = null;
  const [centerTrigger, setCenterTrigger] = useState(0);

  // UI Modal / Bottom Sheet States
  const [pendingDropCoords, setPendingDropCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isElevationOpen, setIsElevationOpen] = useState(false);
  const [isOfflineOpen, setIsOfflineOpen] = useState(false);
  const [isAndroidCodeOpen, setIsAndroidCodeOpen] = useState(false);
  const [selectedSector, setSelectedSector] = useState<OperationalSector | null>(null);
  const [unreadChatCount, setUnreadChatCount] = useState(0);

  // Real Geolocation Tracking with Operational Fallback
  useEffect(() => {
    let watchId: number | null = null;
    if ('geolocation' in navigator) {
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          // If valid GPS received, update user location
          setUserLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            altitude: Number.isFinite(pos.coords.altitude) ? pos.coords.altitude : null,
            accuracy: Number.isFinite(pos.coords.accuracy) ? pos.coords.accuracy : null,
            source: 'device',
          });
        },
        (err) => {
          setUserLocation({ lat: BASE_OPERATIONAL_CENTER[0], lng: BASE_OPERATIONAL_CENTER[1], altitude: null, accuracy: null, source: 'demo' });
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
      );
    }
    return () => {
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
    };
  }, []);

  // Web Battery API check
  useEffect(() => {
    if ('getBattery' in navigator) {
      (navigator as unknown as { getBattery: () => Promise<{ level: number; addEventListener: (t: string, fn: () => void) => void }> })
        .getBattery()
        .then((battery) => {
          setBatteryLevel(Math.round(battery.level * 100));
        })
        .catch(() => {});
    }
  }, []);

  // Peers are static demonstration fixtures.

  // Local-only alarm; no message or coordinate transmission.
  const handleToggleSos = useCallback(() => {
    if (isSosActive) stopSosAlarm();
    else startSosAlarm();
    setIsSosActive(!isSosActive);
  }, [isSosActive]);
  useEffect(() => () => { stopSosAlarm(); }, []);

  // Center Map on User
  const handleCenterUser = useCallback(() => {
    setCenterTrigger(Date.now());
  }, []);

  // Handle Map Click / Long Press to Drop Marker
  const handleMapClickOrLongPress = useCallback((lat: number, lng: number) => {
    setPendingDropCoords({ lat, lng });
  }, []);

  // Drop Marker Action
  const handleDropMarker = useCallback(
    (type: MarkerType, remarks: string) => {
      if (!pendingDropCoords) return;
      playRadioChirp(false);

      const newMarker: MapMarker = {
        id: `m-${Date.now()}`,
        type,
        latitude: pendingDropCoords.lat,
        longitude: pendingDropCoords.lng,
        createdBy: 'ALPHA-1',
        timestamp: Date.now(),
        remarks,
        priority: type === 'HAZARD' || type === 'VICTIM' ? 'CRITICAL' : 'ROUTINE',
      };

      setMarkers((prev) => [newMarker, ...prev]);
      setPendingDropCoords(null);

      // Record marker creation in local demo log
      const chatAlert: ChatMessage = {
        id: `c-drop-${Date.now()}`,
        senderUid: 'alpha-1',
        callsign: 'ALPHA-1 (local)',
        message: `Dropped ${type.replace('_', ' ')} marker: "${remarks}" at ${formatCoordinates(pendingDropCoords.lat, pendingDropCoords.lng)}`,
        timestamp: Date.now(),
        isEmergency: type === 'HAZARD' || type === 'VICTIM',
      };
      setChatMessages((msgs) => [...msgs, chatAlert]);
    },
    [pendingDropCoords]
  );

  // Delete Marker
  const handleDeleteMarker = useCallback((markerId: string) => {
    setMarkers((prev) => prev.filter((m) => m.id !== markerId));
    if (activeRoute?.targetMarkerId === markerId) {
      setActiveRoute(null);
    }
  }, [activeRoute]);

  // Route To Marker / Waypoint
  const handleRouteToMarker = useCallback(
    (marker: MapMarker) => {
      playRadioChirp(false);
      const start: [number, number] = [userLocation.lat, userLocation.lng];
      const end: [number, number] = [marker.latitude, marker.longitude];

      const routeData = calculateDirectLine(start, end);
      const calcRoute: CalculatedRoute = {
        id: `route-${marker.id}`,
        name: `Direct line to ${marker.type.replace('_', ' ')}`,
        targetMarkerId: marker.id,
        points: routeData.points,
        distanceMeters: routeData.distanceMeters,
        bearingDeg: routeData.bearingDeg,
        origin: userLocation.source,
      };

      setActiveRoute(calcRoute);
      setIsElevationOpen(true);
    },
    [userLocation]
  );

  // Route To Sector Center
  const handleRouteToSector = useCallback(
    (sector: OperationalSector) => {
      // Calculate polygon centroid
      const lats = sector.coordinates.map((c) => c[0]);
      const lngs = sector.coordinates.map((c) => c[1]);
      const centerLat = lats.reduce((a, b) => a + b, 0) / lats.length;
      const centerLng = lngs.reduce((a, b) => a + b, 0) / lngs.length;

      const start: [number, number] = [userLocation.lat, userLocation.lng];
      const end: [number, number] = [centerLat, centerLng];

      const routeData = calculateDirectLine(start, end);
      const calcRoute: CalculatedRoute = {
        id: `route-${sector.id}`,
        name: `Direct line to ${sector.name}`,
        points: routeData.points,
        distanceMeters: routeData.distanceMeters,
        bearingDeg: routeData.bearingDeg,
        origin: userLocation.source,
      };

      setActiveRoute(calcRoute);
      setIsElevationOpen(true);
    },
    [userLocation]
  );

  // Send Broadcast Chat Message
  const handleSendMessage = useCallback(
    (text: string, isEmergency: boolean) => {
      playRadioChirp(isEmergency);

      const msg: ChatMessage = {
        id: `c-${Date.now()}`,
        senderUid: 'alpha-1',
        callsign: 'ALPHA-1 (local)',
        message: text,
        timestamp: Date.now(),
        isEmergency,
      };

      setChatMessages((prev) => [...prev, msg]);

    },
    []
  );

  // Update Sector Status
  const handleUpdateSectorStatus = useCallback(
    (sectorId: string, newStatus: 'cleared' | 'in_progress' | 'unsearched') => {
      setSectors((prev) =>
        prev.map((s) => (s.id === sectorId ? { ...s, status: newStatus } : s))
      );
      playRadioChirp(false);
    },
    []
  );

  // Accept bounded single-ring polygons; never invent area or assignment.
  const handleImportCustomGeoJson = useCallback((fileName: string, data: unknown): number => {
    if (!data || typeof data !== 'object') return 0;
    const collection = data as {type?: unknown; features?: unknown};
    if (collection.type !== 'FeatureCollection' || !Array.isArray(collection.features) || collection.features.length > 500) return 0;
    const newSectors: OperationalSector[] = [];
    for (const [idx, f] of collection.features.entries()) {
      if (!f || f.type !== 'Feature' || f.geometry?.type !== 'Polygon' || !Array.isArray(f.geometry.coordinates) || f.geometry.coordinates.length !== 1) continue;
      const ring = f.geometry.coordinates[0];
      if (!Array.isArray(ring) || ring.length < 4 || ring.length > 10000 || !ring.every((pt: unknown) => Array.isArray(pt) && pt.length >= 2 && typeof pt[0] === 'number' && typeof pt[1] === 'number' && Number.isFinite(pt[0]) && Number.isFinite(pt[1]) && Math.abs(pt[0]) <= 180 && Math.abs(pt[1]) <= 90)) continue;
      if (ring[0][0] !== ring[ring.length-1][0] || ring[0][1] !== ring[ring.length-1][1]) continue;
      const p = f.properties ?? {};
      const plain = (value: unknown, fallback: string) => typeof value === 'string' ? value.slice(0, 2000) : fallback;
      newSectors.push({
        id: 'imported-' + Date.now() + '-' + idx, name: plain(p.name ?? p.sector_id, 'Imported sector ' + (idx+1)),
        status: ['cleared', 'in_progress', 'unsearched'].includes(p.status) ? p.status : 'unsearched',
        coordinates: ring.map((pt: number[]) => [pt[1], pt[0]] as [number, number]),
        areaKm2: null, assignedTeam: plain(p.assigned_team, 'Unassigned'), priority: 'MEDIUM',
        notes: plain(p.notes, 'Imported from ' + fileName),
      });
    }
    if (newSectors.length) setSectors(prev => [...newSectors, ...prev]);
    return newSectors.length;
  }, []);

  // Export COP Snapshot as GeoJSON
  const handleExportCop = useCallback(() => {
    const copSnapshot = {
      type: 'FeatureCollection',
      metadata: {
        operation: 'TIMBER-SHIELD (demonstration)',
        demonstration: true,
        peerTelemetry: 'synthetic',
        exportedAt: new Date().toISOString(),
        author: callsign,
      },
      features: [
        // Markers as Points
        ...markers.map((m) => ({
          type: 'Feature',
          properties: {
            id: m.id,
            type: m.type,
            remarks: m.remarks,
            createdBy: m.createdBy,
            timestamp: m.timestamp,
          },
          geometry: {
            type: 'Point',
            coordinates: [m.longitude, m.latitude],
          },
        })),
        // Sectors as Polygons
        ...sectors.map((s) => ({
          type: 'Feature',
          properties: {
            id: s.id,
            name: s.name,
            status: s.status,
            assignedTeam: s.assignedTeam,
            areaKm2: s.areaKm2,
            notes: s.notes,
          },
          geometry: {
            type: 'Polygon',
            coordinates: [s.coordinates.map((pt) => [pt[1], pt[0]])],
          },
        })),
        // Active Peers as Points
        ...peers.map((p) => ({
          type: 'Feature',
          properties: {
            callsign: p.callsign,
            simulated: true,
            role: p.role,
            battery: p.batteryLevel,
            isEmergency: p.isEmergency,
          },
          geometry: {
            type: 'Point',
            coordinates: [p.longitude, p.latitude],
          },
        })),
      ],
    };

    const blob = new Blob([JSON.stringify(copSnapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Core-Awareness-demo-snapshot-${Date.now()}.geojson`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [markers, sectors, peers, callsign]);

  return (
    <div className="relative w-screen h-screen flex flex-col bg-zinc-950 text-zinc-100 overflow-hidden font-sans">
      {/* Top High-Contrast Tactical Status Bar */}
      <TopStatusBar
        callsign={callsign}
        locationSource={userLocation.source}
        altitudeMeters={userLocation.altitude}
        batteryLevel={batteryLevel}
        accuracyMeters={userLocation.accuracy}
        isSosActive={isSosActive}
        tileMode={tileMode}
        onTileModeChange={setTileMode}
        onOpenAndroidCode={() => setIsAndroidCodeOpen(true)}
        onOpenOfflineManager={() => setIsOfflineOpen(true)}
        onOpenExportCop={handleExportCop}
        onCenterUser={handleCenterUser}
      />

      {/* Main Interactive Map Canvas */}
      <main className="relative isolate flex-1 w-full min-h-0 overflow-hidden">
        <TacticalMap
          userLocation={userLocation}
          peers={peers}
          markers={markers}
          sectors={sectors}
          activeRoute={activeRoute}
          tileMode={tileMode}
          isCompassMode={isCompassMode}
          compassHeading={compassHeading}
          isSosActive={isSosActive}
          centerTrigger={centerTrigger}
          onMapClickOrLongPress={handleMapClickOrLongPress}
          onSelectMarker={() => {}}
          onSelectSector={setSelectedSector}
          onDeleteMarker={handleDeleteMarker}
          onRouteToMarker={handleRouteToMarker}
        />

        {/* Primary Tactical Floating Action Buttons (Large 48dp+ for Gloved Use) */}
        <div className="absolute bottom-6 right-5 z-[1000] flex flex-col items-end gap-3.5 pointer-events-auto">
          {/* Active Route / Elevation Profile Button (Appears when route active) */}
          {activeRoute && (
            <button
              onClick={() => setIsElevationOpen(true)}
              title="View direct distance and bearing"
              className="w-13 h-13 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-xl shadow-indigo-950/50 flex items-center justify-center transition-transform active:scale-95 border border-indigo-400/50"
            >
              <Mountain className="w-6 h-6" />
            </button>
          )}

          {/* Open Low-Bandwidth Chat FAB */}
          <button
            onClick={() => {
              setIsChatOpen(true);
              setUnreadChatCount(0);
            }}
            title="Local demonstration message log"
            className="relative w-13 h-13 rounded-2xl bg-zinc-900/90 hover:bg-zinc-800 text-zinc-100 border border-zinc-700 shadow-xl flex items-center justify-center transition-transform active:scale-95"
          >
            <MessageSquare className="w-6 h-6 text-sky-400" />
            {unreadChatCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center animate-bounce">
                {unreadChatCount}
              </span>
            )}
          </button>

          {/* Center Location FAB */}
          <button
            onClick={handleCenterUser}
            title="Center map on device fix or demonstration origin"
            className="w-13 h-13 rounded-2xl bg-zinc-900/90 hover:bg-zinc-800 text-zinc-100 border border-zinc-700 shadow-xl flex items-center justify-center transition-transform active:scale-95"
          >
            <Navigation className="w-6 h-6 text-emerald-400" />
          </button>

          {/* Drop Operational Pin FAB */}
          <button
            onClick={() => setPendingDropCoords({ lat: userLocation.lat, lng: userLocation.lng })}
            title="Drop marker at device fix or demonstration origin"
            className="w-14 h-14 rounded-2xl bg-sky-600 hover:bg-sky-500 text-white shadow-2xl shadow-sky-950/60 flex items-center justify-center transition-all active:scale-95 border-2 border-sky-400"
          >
            <Plus className="w-8 h-8" />
          </button>

          {/* Emergency SOS Panic Beacon FAB (Extra Large 64dp for Instant Emergency Access) */}
          <button
            onClick={handleToggleSos}
            title={isSosActive ? "Stop local demo alarm" : "Start local demo alarm — no transmission"}
            aria-label={isSosActive ? "Stop local demo alarm" : "Start local demo alarm — no transmission"}
            className={`w-16 h-16 rounded-full flex items-center justify-center transition-all active:scale-90 shadow-2xl border-4 ${
              isSosActive
                ? 'bg-red-600 text-white border-white animate-bounce ring-8 ring-red-600/40'
                : 'bg-red-700 hover:bg-red-600 text-white border-red-400 ring-4 ring-red-950/50'
            }`}
          >
            <div className="flex flex-col items-center"><AlertOctagon className="w-6 h-6 stroke-[2.5]" /><span className="text-[9px] font-bold">LOCAL</span></div>
          </button>
        </div>

        {/* Quick Help & Operational HUD Overlay on Bottom-Left */}
        <div className="absolute bottom-6 left-5 z-[1000] pointer-events-auto hidden sm:flex flex-col gap-2">
          <div className="bg-zinc-950/90 backdrop-blur-md border border-zinc-800/80 rounded-xl p-3 shadow-lg max-w-[260px] text-xs font-mono">
            <div className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider mb-1 flex items-center justify-between">
              <span>DEMONSTRATION SECTORS</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
            </div>
            <div className="space-y-1 text-[11px] text-zinc-300">
              {sectors.slice(0, 5).map(sector => <div key={sector.id} className="flex justify-between gap-2"><span>{sector.name}</span><span>{sector.status.replace('_', ' ')}</span></div>)}
            </div>
            <div className="mt-2 pt-2 border-t border-zinc-800 text-[10px] text-zinc-400 flex items-center gap-1">
              <Info className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>Tap sector to inspect or measure</span>
            </div>
          </div>
        </div>
      </main>

      {/* Marker Selection Bottom Sheet */}
      {pendingDropCoords && (
        <MarkerSelectionSheet
          coordinates={pendingDropCoords}
          onClose={() => setPendingDropCoords(null)}
          onDropMarker={handleDropMarker}
        />
      )}

      {/* Broadcast Comms Bottom Sheet */}
      {isChatOpen && (
        <BroadcastChatSheet
          currentCallsign={callsign}
          messages={chatMessages}
          onClose={() => setIsChatOpen(false)}
          onSendMessage={handleSendMessage}
        />
      )}

      {/* 3D SRTM Elevation Profile Modal */}
      {isElevationOpen && activeRoute && (
        <ElevationChartModal
          route={activeRoute}
          onClose={() => setIsElevationOpen(false)}
          onClearRoute={() => {
            setActiveRoute(null);
            setIsElevationOpen(false);
          }}
        />
      )}

      {/* Offline Tile & Storage Manager Modal */}
      {isOfflineOpen && (
        <OfflineManagerModal
          onClose={() => setIsOfflineOpen(false)}
          onImportCustomGeoJson={handleImportCustomGeoJson}
          onExportCop={handleExportCop}
        />
      )}

      {/* Operational Sector Inspector Modal */}
      {selectedSector && (
        <SectorDetailsModal
          sector={selectedSector}
          onClose={() => setSelectedSector(null)}
          onUpdateStatus={handleUpdateSectorStatus}
          onRouteToSector={handleRouteToSector}
        />
      )}

      {/* Android Kotlin Project & Architecture Hub Modal */}
      {isAndroidCodeOpen && (
        <AndroidCodeModal onClose={() => setIsAndroidCodeOpen(false)} />
      )}
    </div>
  );
}
