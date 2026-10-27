import React from 'react';
import { 
  Wifi, 
  WifiOff, 
  Battery, 
  Navigation, 
  Layers, 
  Download, 
  Code2, 
  AlertTriangle,
  Radio,
  Share2
} from 'lucide-react';
import { MapTileMode } from '../types/cop';

interface TopStatusBarProps {
  callsign: string;
  isMqttConnected: boolean;
  batteryLevel: number;
  accuracyMeters: number;
  isSosActive: boolean;
  tileMode: MapTileMode;
  onTileModeChange: (mode: MapTileMode) => void;
  onOpenAndroidCode: () => void;
  onOpenOfflineManager: () => void;
  onOpenExportCop: () => void;
  onCenterUser: () => void;
}

export const TopStatusBar: React.FC<TopStatusBarProps> = ({
  callsign,
  isMqttConnected,
  batteryLevel,
  accuracyMeters,
  isSosActive,
  tileMode,
  onTileModeChange,
  onOpenAndroidCode,
  onOpenOfflineManager,
  onOpenExportCop,
  onCenterUser,
}) => {
  return (
    <header className="relative z-30 flex flex-col bg-zinc-950/95 backdrop-blur-md border-b border-zinc-800 text-xs text-zinc-300 shadow-md">
      {/* SOS Alert Bar if active */}
      {isSosActive && (
        <div className="bg-red-600 text-white font-black px-4 py-1.5 flex items-center justify-between animate-pulse tracking-wider uppercase text-xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 fill-white" />
            <span>EMERGENCY SOS BEACON ACTIVE • TRANSMITTING DISTRESS COORDINATES</span>
          </div>
          <span className="bg-black/40 px-2 py-0.5 rounded text-[11px]">PRIORITY: 1-ALPHA</span>
        </div>
      )}

      {/* Main Tactical Status Row */}
      <div className="flex items-center justify-between px-3 py-2 gap-2">
        {/* Left: Operation & Callsign */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-700 px-2.5 py-1 rounded">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <span className="font-mono font-bold text-zinc-100 text-[13px]">{callsign}</span>
          </div>

          <div className="hidden sm:flex items-center gap-1 text-[11px] bg-zinc-900/80 px-2 py-1 rounded border border-zinc-800">
            <Radio className="w-3.5 h-3.5 text-sky-400" />
            <span className="text-zinc-400">OPS:</span>
            <span className="font-semibold text-zinc-200">TIMBER-SHIELD</span>
          </div>
        </div>

        {/* Center: GPS & Network Telemetry */}
        <div className="flex items-center gap-2 font-mono text-[11px]">
          {/* GPS Accuracy */}
          <button 
            onClick={onCenterUser}
            title="Center location"
            className="flex items-center gap-1 bg-zinc-900 border border-zinc-700 hover:border-sky-500 px-2 py-1 rounded text-zinc-200 transition-colors"
          >
            <Navigation className="w-3.5 h-3.5 text-sky-400 fill-sky-400/20" />
            <span>±{accuracyMeters.toFixed(1)}m</span>
          </button>

          {/* MQTT Sync */}
          <div 
            className={`flex items-center gap-1 px-2 py-1 rounded border ${
              isMqttConnected 
                ? 'bg-emerald-950/40 border-emerald-700 text-emerald-400' 
                : 'bg-amber-950/40 border-amber-700 text-amber-400'
            }`}
            title={isMqttConnected ? "MQTT broker connected (QoS 1)" : "Disconnected"}
          >
            {isMqttConnected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span className="hidden md:inline">{isMqttConnected ? 'MQTT SYNC' : 'OFFLINE'}</span>
          </div>

          {/* Battery */}
          <div className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 px-2 py-1 rounded text-zinc-300">
            <Battery className={`w-3.5 h-3.5 ${batteryLevel < 25 ? 'text-red-400' : 'text-emerald-400'}`} />
            <span>{batteryLevel}%</span>
          </div>
        </div>

        {/* Right: Tools & Map Layer Controls */}
        <div className="flex items-center gap-1.5">
          {/* Tile Mode Selector */}
          <div className="flex items-center bg-zinc-900 rounded p-0.5 border border-zinc-800">
            <button
              onClick={() => onTileModeChange(tileMode === 'dark' ? 'topo' : tileMode === 'topo' ? 'osm' : 'dark')}
              title={`Switch Map Tile: Current ${tileMode.toUpperCase()}`}
              className="flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-zinc-300 hover:text-white"
            >
              <Layers className="w-3.5 h-3.5 text-sky-400" />
              <span className="uppercase text-[10px] tracking-wider">{tileMode}</span>
            </button>
          </div>

          {/* Offline Caching Manager */}
          <button
            onClick={onOpenOfflineManager}
            title="Offline Tile Cache & MBTiles Packages"
            className="flex items-center gap-1 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-zinc-300 px-2 py-1 rounded transition-colors text-[11px]"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Offline Cache</span>
          </button>

          {/* Export COP Snapshot */}
          <button
            onClick={onOpenExportCop}
            title="Export Common Operating Picture (GeoJSON)"
            className="flex items-center gap-1 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-zinc-300 px-2 py-1 rounded transition-colors text-[11px]"
          >
            <Share2 className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden lg:inline">COP Export</span>
          </button>

          {/* Android Kotlin Scaffold Code Explorer */}
          <button
            onClick={onOpenAndroidCode}
            title="Android Architecture & Kotlin Project Scaffolding"
            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white font-medium px-2.5 py-1 rounded transition-all shadow-sm shadow-blue-900/30 text-[11px]"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span className="font-semibold">Android Code</span>
          </button>
        </div>
      </div>
    </header>
  );
};
