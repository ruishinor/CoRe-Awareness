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
  onOpenField:()=>void; onStopAlarm:()=>void;
}
const control='min-h-[44px] px-3 py-2 border rounded-lg bg-zinc-900 border-zinc-600 text-sm text-zinc-100';
export function TopStatusBar(p:TopStatusBarProps){
  const [online,setOnline]=useState(navigator.onLine);
  useEffect(()=>{const update=()=>setOnline(navigator.onLine);window.addEventListener('online',update);window.addEventListener('offline',update);return()=>{window.removeEventListener('online',update);window.removeEventListener('offline',update);};},[]);
  const labels={simulated:'Fictional origin',device:'Device-reported position',manual:'Manual position (not GPS)',stale:'Stale device position',unavailable:'Position unavailable'};
  return <header className="relative z-30 bg-zinc-950 border-b border-zinc-700 px-3 py-2 space-y-2 text-sm text-zinc-100">
    <div className="flex flex-wrap gap-x-3 gap-y-1 items-baseline"><strong>Core Awareness</strong><span>{p.demo?'Fictional exercise · read only':'Local workspace · '+p.workspaceId.slice(0,8)}</span><span className="text-amber-200">{online?'Browser online — sharing unavailable':'Browser offline — check coverage'}</span></div>
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-zinc-200"><span>{labels[p.locationSource]}{!p.demo&&p.observedAt!==null?' · '+Math.max(0,Math.floor((p.now-p.observedAt)/1000))+' s ago':''}</span>{p.accuracyMeters!==null&&<span>Accuracy ±{Math.round(p.accuracyMeters)} m</span>}<span>No emergency dispatch</span></div>
    <div className="text-xs text-zinc-200">App offline: {p.offline.shell.ready?'prepared':'not verified'} · Map: {p.offline.localMap?(p.offline.stored?'local pilot':'no coverage'):'online source'} · Comms: unavailable</div>
    {p.isSosActive&&<div role="status" className="flex flex-wrap items-center gap-2 bg-red-950 p-2 rounded"><strong>Local alarm sounding — no transmission</strong><button className={control} onClick={p.onStopAlarm}>Stop local alarm</button></div>}
    <div className="flex flex-wrap gap-2">
      <button className={control+' border-sky-500'} onClick={p.onOpenField}>Field overview</button>
      <button className={control} disabled={p.offline.localMap} title="Switch map style" onClick={()=>p.onTileModeChange(p.tileMode==='dark'?'osm':p.tileMode==='osm'?'topo':'dark')}>Map: {p.tileMode==='osm'?'Light':p.tileMode==='topo'?'Terrain':'Dark'}</button>
      <button className={control} title="Local GeoJSON and offline limitations" onClick={p.onOpenOfflineManager}>Map files</button>
      <button className={control} title="Export Common Operating Picture (GeoJSON)" onClick={p.onOpenExportCop}>Export map</button>
    </div>
  </header>;
}
