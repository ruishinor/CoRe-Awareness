import React from 'react';
import { CalculatedRoute } from '../types/cop';
import { TrendingUp, Mountain, Clock, MapPin, X } from 'lucide-react';

interface ElevationChartModalProps {
  route: CalculatedRoute;
  onClose: () => void;
  onClearRoute: () => void;
}

export const ElevationChartModal: React.FC<ElevationChartModalProps> = ({
  route,
  onClose,
  onClearRoute,
}) => {
  const profile = route.profile;

  if (!profile || profile.length === 0) return null;

  const maxDist = profile[profile.length - 1].distanceMeters;
  const maxEle = Math.max(...profile.map((p) => p.elevationMeters));
  const minEle = Math.min(...profile.map((p) => p.elevationMeters));
  const eleRange = Math.max(10, maxEle - minEle);

  // SVG dimensions
  const svgWidth = 520;
  const svgHeight = 160;
  const paddingX = 20;
  const paddingTop = 20;
  const paddingBottom = 30;

  const plotWidth = svgWidth - paddingX * 2;
  const plotHeight = svgHeight - paddingTop - paddingBottom;

  // Build points for SVG path
  const points = profile.map((node) => {
    const x = paddingX + (node.distanceMeters / (maxDist || 1)) * plotWidth;
    const y = paddingTop + plotHeight - ((node.elevationMeters - minEle) / eleRange) * plotHeight;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const pathD = `M ${points.join(' L ')}`;
  const fillD = `M ${paddingX},${paddingTop + plotHeight} L ${points.join(' L ')} L ${paddingX + plotWidth},${paddingTop + plotHeight} Z`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div 
        className="w-full max-w-xl bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl p-5 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sky-400">
              <Mountain className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-zinc-100">Terrain Elevation Profile</h3>
              <p className="text-xs text-zinc-400">GraphHopper 3D SRTM Offline Route Path</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center text-zinc-300 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Operational Statistics Grid */}
        <div className="grid grid-cols-4 gap-2 mt-4 text-center">
          <div className="bg-zinc-950 p-2.5 rounded-xl border border-zinc-800">
            <div className="text-[10px] text-zinc-400 uppercase font-mono">Distance</div>
            <div className="text-sm font-bold text-sky-400 font-mono mt-0.5">
              {(route.distanceMeters / 1000).toFixed(2)} km
            </div>
          </div>

          <div className="bg-zinc-950 p-2.5 rounded-xl border border-zinc-800">
            <div className="text-[10px] text-zinc-400 uppercase font-mono">Est. Foot Time</div>
            <div className="text-sm font-bold text-emerald-400 font-mono mt-0.5">
              ~{route.durationMinutes} min
            </div>
          </div>

          <div className="bg-zinc-950 p-2.5 rounded-xl border border-zinc-800">
            <div className="text-[10px] text-zinc-400 uppercase font-mono">Climb Gain</div>
            <div className="text-sm font-bold text-amber-400 font-mono mt-0.5">
              +{route.elevationGainMeters} m
            </div>
          </div>

          <div className="bg-zinc-950 p-2.5 rounded-xl border border-zinc-800">
            <div className="text-[10px] text-zinc-400 uppercase font-mono">Max Alt</div>
            <div className="text-sm font-bold text-indigo-400 font-mono mt-0.5">
              {maxEle} m
            </div>
          </div>
        </div>

        {/* SVG Sparkline Elevation Graph */}
        <div className="mt-4 bg-zinc-950 p-3 rounded-xl border border-zinc-800">
          <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400 mb-1 px-1">
            <span>Min: {minEle} m</span>
            <span>Max: {maxEle} m</span>
          </div>

          <svg 
            viewBox={`0 0 ${svgWidth} ${svgHeight}`} 
            className="w-full h-36 overflow-visible"
          >
            <defs>
              <linearGradient id="eleGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0284c7" stopOpacity="0.5" />
                <stop offset="100%" stopColor="#0284c7" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Background Grid Lines */}
            <line x1={paddingX} y1={paddingTop} x2={svgWidth - paddingX} y2={paddingTop} stroke="#27272a" strokeDasharray="3 3" />
            <line x1={paddingX} y1={paddingTop + plotHeight / 2} x2={svgWidth - paddingX} y2={paddingTop + plotHeight / 2} stroke="#27272a" strokeDasharray="3 3" />
            <line x1={paddingX} y1={paddingTop + plotHeight} x2={svgWidth - paddingX} y2={paddingTop + plotHeight} stroke="#3f3f46" />

            {/* Elevation Area Fill */}
            <path d={fillD} fill="url(#eleGradient)" />

            {/* Elevation Stroke Line */}
            <path d={pathD} fill="none" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

            {/* Start and End Dots */}
            {points.length > 0 && (
              <>
                <circle cx={points[0].split(',')[0]} cy={points[0].split(',')[1]} r="4" fill="#22c55e" stroke="#ffffff" strokeWidth="1.5" />
                <circle cx={points[points.length - 1].split(',')[0]} cy={points[points.length - 1].split(',')[1]} r="4" fill="#ef4444" stroke="#ffffff" strokeWidth="1.5" />
              </>
            )}

            {/* Bottom Distance Labels */}
            <text x={paddingX} y={svgHeight - 8} fill="#71717a" fontSize="10" fontFamily="monospace">0 km</text>
            <text x={svgWidth / 2} y={svgHeight - 8} fill="#71717a" fontSize="10" textAnchor="middle" fontFamily="monospace">{(maxDist / 2000).toFixed(1)} km</text>
            <text x={svgWidth - paddingX} y={svgHeight - 8} fill="#71717a" fontSize="10" textAnchor="end" fontFamily="monospace">{(maxDist / 1000).toFixed(1)} km</text>
          </svg>
        </div>

        {/* Footer Actions */}
        <div className="mt-4 flex items-center justify-between gap-3 pt-3 border-t border-zinc-800">
          <button
            onClick={onClearRoute}
            className="px-4 py-2 bg-red-950/60 hover:bg-red-900/80 border border-red-800 text-red-300 rounded-xl text-xs font-semibold transition-colors"
          >
            Clear Active Route
          </button>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-xl text-xs font-bold transition-colors"
          >
            Close Profile
          </button>
        </div>
      </div>
    </div>
  );
};
