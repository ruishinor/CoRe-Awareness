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
import { generateTerrainRoute, formatCoordinates } from './utils/geoUtils';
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
  const [userLocation, setUserLocation] = useState({
    lat: BASE_OPERATIONAL_CENTER[0],
    lng: BASE_OPERATIONAL_CENTER[1],
    altitude: 260,
    accuracy: 3.5,
  });
  const [callsign] = useState('ALPHA-1 (Me)');
  const [batteryLevel, setBatteryLevel] = useState(88);
  const [isMqttConnected, setIsMqttConnected] = useState(true);
  const [isSosActive, setIsSosActive] = useState(false);

  // Common Operating Picture State
  const [markers, setMarkers] = useState<MapMarker[]>(INITIAL_MARKERS);
  const [peers, setPeers] = useState<PeerLocation[]>(INITIAL_PEERS);
  const [sectors, setSectors] = useState<OperationalSector[]>(INITIAL_SECTORS);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(INITIAL_CHAT);
  const [activeRoute, setActiveRoute] = useState<CalculatedRoute | null>(null);

  // Map & Orientation State
  const [tileMode, setTileMode] = useState<MapTileMode>('dark');
  const [isCompassMode, setIsCompassMode] = useState(false);
  const [compassHeading, setCompassHeading] = useState(38);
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
            altitude: pos.coords.altitude || 260,
            accuracy: pos.coords.accuracy || 3.5,
          });
        },
        (err) => {
          console.warn('Geolocation unavailable, defaulting to operational SAR area', err);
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

  // Device Orientation sensor for Compass Mode
  useEffect(() => {
    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.alpha !== null) {
        setCompassHeading(Math.round(e.alpha));
      }
    };
    if (window.DeviceOrientationEvent) {
      window.addEventListener('deviceorientation', handleOrientation);
    }
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation);
    };
  }, []);

  // Simulated Blue Force Tracking Peer Updates (MQTT Heartbeat stream)
  useEffect(() => {
    const interval = setInterval(() => {
      setPeers((prevPeers) =>
        prevPeers.map((peer) => {
          // Micro-movement jitter to simulate live foot & drone patrols
          const deltaLat = (Math.random() - 0.5) * 0.0003;
          const deltaLng = (Math.random() - 0.5) * 0.0003;
          return {
            ...peer,
            latitude: +(peer.latitude + deltaLat).toFixed(6),
            longitude: +(peer.longitude + deltaLng).toFixed(6),
            timestamp: Date.now(),
          };
        })
      );
    }, 4000); // 4-second BFT stream
    return () => clearInterval(interval);
  }, []);

  // Toggle Emergency SOS Beacon
  const handleToggleSos = useCallback(() => {
    setIsSosActive((prev) => {
      const next = !prev;
      if (next) {
        startSosAlarm();
        playRadioChirp(true);
        // Transmit high-priority emergency broadcast
        const emergencyMsg: ChatMessage = {
          id: `sos-${Date.now()}`,
          senderUid: 'alpha-1',
          callsign: 'ALPHA-1 (Me)',
          message: `🚨 MAYDAY / EMERGENCY BEACON ACTIVATED at ${formatCoordinates(userLocation.lat, userLocation.lng)}! Immediate assistance requested.`,
          timestamp: Date.now(),
          isEmergency: true,
        };
        setChatMessages((msgs) => [...msgs, emergencyMsg]);
      } else {
        stopSosAlarm();
      }
      return next;
    });
  }, [userLocation]);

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

      // Auto-broadcast marker drop on chat
      const chatAlert: ChatMessage = {
        id: `c-drop-${Date.now()}`,
        senderUid: 'alpha-1',
        callsign: 'ALPHA-1 (Me)',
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

      const routeData = generateTerrainRoute(start, end, userLocation.altitude);
      const calcRoute: CalculatedRoute = {
        id: `route-${marker.id}`,
        name: `Route to ${marker.type.replace('_', ' ')}`,
        targetMarkerId: marker.id,
        points: routeData.points,
        distanceMeters: routeData.distanceMeters,
        durationMinutes: routeData.durationMinutes,
        elevationGainMeters: routeData.elevationGainMeters,
        profile: routeData.profile,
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

      const routeData = generateTerrainRoute(start, end, userLocation.altitude);
      const calcRoute: CalculatedRoute = {
        id: `route-${sector.id}`,
        name: `Route to ${sector.name}`,
        points: routeData.points,
        distanceMeters: routeData.distanceMeters,
        durationMinutes: routeData.durationMinutes,
        elevationGainMeters: routeData.elevationGainMeters,
        profile: routeData.profile,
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
        callsign: 'ALPHA-1 (Me)',
        message: text,
        timestamp: Date.now(),
        isEmergency,
      };

      setChatMessages((prev) => [...prev, msg]);

      // Simulated remote response from command if critical
      if (isEmergency) {
        setTimeout(() => {
          const reply: ChatMessage = {
            id: `reply-${Date.now()}`,
            senderUid: 'hq-01',
            callsign: 'HQ-COMMAND',
            message: `Copy emergency "${text}". RESCUE-4 dispatched to your coordinate. Standby on channel.`,
            timestamp: Date.now(),
            isEmergency: false,
          };
          setChatMessages((prev) => [...prev, reply]);
          playRadioChirp(false);
        }, 2500);
      }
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

  // Import Custom GeoJSON Operational Sectors
  const handleImportCustomGeoJson = useCallback((fileName: string, data: any) => {
    try {
      if (data && data.features) {
        const newSectors: OperationalSector[] = data.features.map((f: any, idx: number) => {
          const coords = f.geometry?.coordinates?.[0]?.map((pt: [number, number]) => [pt[1], pt[0]]) || [];
          return {
            id: `imported-${Date.now()}-${idx}`,
            name: f.properties?.name || f.properties?.sector_id || `Imported Sector ${idx + 1}`,
            status: f.properties?.status || 'in_progress',
            coordinates: coords,
            areaKm2: +(Math.random() * 2 + 1).toFixed(1),
            assignedTeam: f.properties?.assigned_team || 'Field SAR Team',
            priority: 'HIGH',
            notes: f.properties?.notes || `Imported from ${fileName}`,
          };
        });
        if (newSectors.length > 0) {
          setSectors((prev) => [...newSectors, ...prev]);
        }
      }
    } catch (e) {
      console.error('Failed to import GeoJSON', e);
    }
  }, []);

  // Export COP Snapshot as GeoJSON
  const handleExportCop = useCallback(() => {
    const copSnapshot = {
      type: 'FeatureCollection',
      metadata: {
        operation: 'TIMBER-SHIELD',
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
    a.download = `CivOp-COP-Snapshot-${Date.now()}.geojson`;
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
        isMqttConnected={isMqttConnected}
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
      <main className="relative flex-1 w-full min-h-0 overflow-hidden">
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
              title="View 3D Terrain Elevation Profile"
              className="w-13 h-13 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-xl shadow-indigo-950/50 flex items-center justify-center transition-transform active:scale-95 border border-indigo-400/50"
            >
              <Mountain className="w-6 h-6" />
            </button>
          )}

          {/* Compass / Navigation Heading Toggle FAB */}
          <button
            onClick={() => setIsCompassMode((c) => !c)}
            title={isCompassMode ? "Compass Navigation Mode Active" : "Enable Compass Heading"}
            className={`w-13 h-13 rounded-2xl border flex items-center justify-center shadow-xl transition-all active:scale-95 ${
              isCompassMode
                ? 'bg-sky-500 text-zinc-950 border-white ring-2 ring-sky-400'
                : 'bg-zinc-900/90 hover:bg-zinc-800 text-zinc-200 border-zinc-700'
            }`}
          >
            <Compass className={`w-6 h-6 ${isCompassMode ? 'animate-spin' : ''}`} style={{ animationDuration: '8s' }} />
          </button>

          {/* Open Low-Bandwidth Chat FAB */}
          <button
            onClick={() => {
              setIsChatOpen(true);
              setUnreadChatCount(0);
            }}
            title="Broadcast Comms Channel"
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
            title="Center Map on Alpha-1"
            className="w-13 h-13 rounded-2xl bg-zinc-900/90 hover:bg-zinc-800 text-zinc-100 border border-zinc-700 shadow-xl flex items-center justify-center transition-transform active:scale-95"
          >
            <Navigation className="w-6 h-6 text-emerald-400" />
          </button>

          {/* Drop Operational Pin FAB */}
          <button
            onClick={() => setPendingDropCoords({ lat: userLocation.lat, lng: userLocation.lng })}
            title="Drop Operational Marker at Current Position"
            className="w-14 h-14 rounded-2xl bg-sky-600 hover:bg-sky-500 text-white shadow-2xl shadow-sky-950/60 flex items-center justify-center transition-all active:scale-95 border-2 border-sky-400"
          >
            <Plus className="w-8 h-8" />
          </button>

          {/* Emergency SOS Panic Beacon FAB (Extra Large 64dp for Instant Emergency Access) */}
          <button
            onClick={handleToggleSos}
            title={isSosActive ? "DEACTIVATE SOS BEACON" : "EMERGENCY SOS BEACON"}
            className={`w-16 h-16 rounded-full flex items-center justify-center transition-all active:scale-90 shadow-2xl border-4 ${
              isSosActive
                ? 'bg-red-600 text-white border-white animate-bounce ring-8 ring-red-600/40'
                : 'bg-red-700 hover:bg-red-600 text-white border-red-400 ring-4 ring-red-950/50'
            }`}
          >
            <AlertOctagon className="w-8 h-8 stroke-[2.5]" />
          </button>
        </div>

        {/* Quick Help & Operational HUD Overlay on Bottom-Left */}
        <div className="absolute bottom-6 left-5 z-[1000] pointer-events-auto hidden sm:flex flex-col gap-2">
          <div className="bg-zinc-950/90 backdrop-blur-md border border-zinc-800/80 rounded-xl p-3 shadow-lg max-w-[260px] text-xs font-mono">
            <div className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider mb-1 flex items-center justify-between">
              <span>ACTIVE DISASTER SECTORS</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
            </div>
            <div className="space-y-1 text-[11px] text-zinc-300">
              <div className="flex justify-between">
                <span>Sector Alpha</span>
                <span className="text-emerald-400 font-bold">CLEARED</span>
              </div>
              <div className="flex justify-between">
                <span>Sector Bravo</span>
                <span className="text-amber-400 font-bold">IN PROGRESS</span>
              </div>
              <div className="flex justify-between">
                <span>Sector Charlie</span>
                <span className="text-red-400 font-bold">UNSEARCHED</span>
              </div>
            </div>
            <div className="mt-2 pt-2 border-t border-zinc-800 text-[10px] text-zinc-400 flex items-center gap-1">
              <Info className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>Tap sector to inspect or route</span>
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
