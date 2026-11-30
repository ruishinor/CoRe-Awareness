import React from 'react';
import { CalculatedRoute } from '../types/cop';
export function ElevationChartModal({route,onClose,onClearRoute}: {route: CalculatedRoute; onClose: () => void; onClearRoute: () => void}) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
    <section className="w-full max-w-md bg-zinc-900 border border-zinc-700 rounded-xl p-5 space-y-4" role="dialog" aria-label="Direct distance and bearing">
      <h2 className="font-bold text-lg">{route.name}</h2>
      <p className="text-sm text-amber-300">Straight-line estimate from {route.origin === 'demo' ? 'the demonstration origin (not your position)' : route.origin==='manual'?'the manually reported position (not GPS)':'the device-reported position at calculation time'}. Not a navigable route.</p>
      <div className="grid grid-cols-2 gap-3 text-sm"><div>Direct distance<br/><strong>{(route.distanceMeters/1000).toFixed(2)} km</strong></div><div>Initial true bearing<br/><strong>{route.bearingDeg === null ? 'Undefined' : (Math.round(route.bearingDeg) % 360) + '°'}</strong></div></div>
      <p className="text-xs text-zinc-400">No terrain profile, travel time, obstruction checks or elevation gain available.</p>
      <div className="flex gap-2"><button className="bg-zinc-800 rounded p-2" onClick={onClearRoute}>Clear line</button><button className="bg-sky-700 rounded p-2" onClick={onClose}>Close</button></div>
    </section>
  </div>;
}
