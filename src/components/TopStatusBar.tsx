import React,{useState,useEffect} from 'react';
import type {MapTileMode} from '../types/cop';
import type {OfflineState} from '../domain/useOffline';

interface TopStatusBarProps {
  callsign:string;
  locationSource:'simulated'|'device'|'manual'|'stale'|'unavailable';
  demo:boolean; altitudeMeters:number|null; batteryLevel:number|null; accuracyMeters:number|null;
  isSosActive:boolean; tileMode:MapTileMode;
  offline:OfflineState; workspaceId:string; observedAt:number|null; now:number;
  onTileModeChange:(mode:MapTileMode)=>void;
  onOpenOfflineManager:()=>void; onOpenExportCop:()=>void; onCenterUser:()=>void;
  onOpenField:()=>void; onOpenServices:()=>void; onStopAlarm:()=>void; workspaceTools?:React.ReactNode;
}
const control='min-h-[44px] px-3 py-2 border rounded-lg bg-zinc-900 border-zinc-600 text-sm text-zinc-100';
export function TopStatusBar(p:TopStatusBarProps){
  const [online,setOnline]=useState(navigator.onLine);
  useEffect(()=>{const update=()=>setOnline(navigator.onLine);window.addEventListener('online',update);window.addEventListener('offline',update);return()=>{window.removeEventListener('online',update);window.removeEventListener('offline',update);};},[]);
  const labels={simulated:'Fictional origin',device:'Device-reported position',manual:'Manual position (not GPS)',stale:'Stale device position',unavailable:'Position unavailable'};
  return <header className="relative z-30 shrink-0 bg-zinc-950 border-b border-zinc-700 px-3 py-1 text-sm text-zinc-100">
    <div className="flex items-center justify-between gap-2 min-h-[44px]">
      <div className="min-w-0"><strong className="block">Core Awareness</strong>
        <span className="block text-xs text-amber-200">{p.demo?'Fictional exercise · read only':'Local only · no shared communications'}</span>
      </div>
      <button className={control+' shrink-0 border-sky-500'} onClick={p.onOpenField}>Field overview</button>
    </div>
    <details className="relative">
      <summary className="min-h-[44px] flex items-center justify-between gap-2 cursor-pointer text-xs text-zinc-200">
        <span>{labels[p.locationSource]} · {online?'Online':'Offline'}</span><span className="underline shrink-0">Status &amp; tools</span>
      </summary>
      <div className="absolute top-full inset-x-0 bg-zinc-950 border border-zinc-700 rounded-lg shadow-xl p-3 space-y-3 max-h-[60dvh] overflow-y-auto"
        onClick={e=>{const button=(e.target as Element).closest('button');if(button&&!button.disabled){const details=e.currentTarget.closest('details');if(details){details.open=false;details.querySelector('summary')?.focus();}}}}>
        <p>{p.demo?'Fictional exercise · read only':'Local workspace · '+p.workspaceId.slice(0,8)}</p>
        <p className="text-amber-200">{online?'Browser online — sharing unavailable':'Browser offline — check coverage'}</p>
        <p>{labels[p.locationSource]}{!p.demo&&p.observedAt!==null?' · '+Math.max(0,Math.floor((p.now-p.observedAt)/1000))+' s ago':''}{p.accuracyMeters!==null?' · Accuracy ±'+Math.round(p.accuracyMeters)+' m':''}</p>
        <p>No emergency dispatch</p>
        <p className="text-xs">App offline: {p.offline.shell.ready?'prepared':'not verified'} · Map: {p.offline.localMap?(p.offline.stored?'local pilot':'no coverage'):'online source'} · Comms: unavailable</p>
        <div className="flex flex-wrap gap-2">
          {!p.demo&&<button className={control} onClick={p.onOpenServices}>Services &amp; disruptions</button>}
          <button className={control} disabled={p.offline.localMap} title="Switch map style" onClick={()=>p.onTileModeChange(p.tileMode==='dark'?'osm':p.tileMode==='osm'?'topo':'dark')}>Map: {p.tileMode==='osm'?'Light':p.tileMode==='topo'?'Terrain':'Dark'}</button>
          <button className={control} title="Local GeoJSON and offline limitations" onClick={p.onOpenOfflineManager}>Map files</button>
          <button className={control} title="Export Common Operating Picture (GeoJSON)" onClick={p.onOpenExportCop}>Export map</button>
        </div>
        {p.workspaceTools}
      </div>
    </details>
    {p.isSosActive&&<div role="status" className="flex flex-wrap items-center gap-2 bg-red-950 p-2 rounded"><strong>Local alarm sounding — no transmission</strong><button className={control} onClick={p.onStopAlarm}>Stop local alarm</button></div>}
  </header>;
}
