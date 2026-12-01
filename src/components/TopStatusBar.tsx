import React,{useState,useEffect,useRef} from 'react';
import {Settings} from 'lucide-react';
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
  onOpenField:()=>void; onOpenServices:()=>void; onOpenPortable:()=>void; onStopAlarm:()=>void; workspaceTools?:React.ReactNode;
}
const control='min-h-[44px] px-3 py-2 border rounded-lg bg-zinc-900 border-zinc-600 text-sm text-zinc-100';
export function TopStatusBar(p:TopStatusBarProps){
  const [online,setOnline]=useState(navigator.onLine);
  const [statusOpen,setStatusOpen]=useState(false);
  const menu=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{const dismiss=(e:Event)=>{if(menu.current?.open&&e.target instanceof Node&&!menu.current.contains(e.target))menu.current.open=false;};document.addEventListener('pointerdown',dismiss,true);document.addEventListener('focusin',dismiss);return()=>{document.removeEventListener('pointerdown',dismiss,true);document.removeEventListener('focusin',dismiss);};},[]);
  useEffect(()=>{const update=()=>setOnline(navigator.onLine);window.addEventListener('online',update);window.addEventListener('offline',update);return()=>{window.removeEventListener('online',update);window.removeEventListener('offline',update);};},[]);
  const labels={simulated:'Fictional origin',device:'Device-reported position',manual:'Manual position (not GPS)',stale:'Stale device position',unavailable:'Position unavailable'};
  return <header className="shrink-0 bg-zinc-950 border-b border-zinc-700 px-2 sm:px-3 py-1 text-sm text-zinc-100">
    <div className="flex items-center gap-2 min-h-[44px]">
      <div className="min-w-0 flex-1"><strong className="block">Core Awareness</strong>
        <span className="block text-xs text-amber-200">{p.demo?'Fictional exercise · read only':'Local only · no sharing'}</span>
      </div>
      <button className={control+' shrink-0 border-sky-500'} onClick={p.onOpenField}>Field overview</button>
      <details ref={menu} onKeyDown={e=>{if(e.key==='Escape'&&menu.current?.open){e.stopPropagation();menu.current.open=false;menu.current.querySelector('summary')?.focus();}}}>
        <summary className={control+' flex items-center justify-center gap-1 cursor-pointer list-none [&::-webkit-details-marker]:hidden'} aria-label="Settings and workspace tools"><Settings size={18} aria-hidden="true"/><span className="hidden sm:inline">Settings</span></summary>
        <div data-map-overlay="settings" className="absolute z-50 top-full right-1 left-1 sm:left-auto sm:w-[min(440px,90vw)] bg-zinc-950 border border-zinc-700 rounded-lg shadow-xl p-2 sm:p-3 space-y-2 sm:space-y-3 max-h-[min(70dvh,calc(100dvh-8rem))] overflow-y-auto"
          onClick={e=>{const button=(e.target as Element).closest('button');if(button&&!button.disabled&&!button.hasAttribute('data-keep-settings-open')&&menu.current){menu.current.open=false;menu.current.querySelector('summary')?.focus();}}}>
          <section aria-label="System status" className="space-y-1 text-xs">
            <h2><button type="button" className="w-full min-h-[44px] flex items-center justify-between gap-2 font-semibold text-sm text-zinc-100 text-left" data-keep-settings-open aria-expanded={statusOpen} aria-controls="settings-system-status" onClick={()=>setStatusOpen(v=>!v)}>System status <span aria-hidden="true">{statusOpen?"−":"+"}</span></button></h2>
            <div id="settings-system-status" hidden={!statusOpen} className="space-y-1">
            <p>{labels[p.locationSource]}{!p.demo&&p.observedAt!==null?' · '+Math.max(0,Math.floor((p.now-p.observedAt)/1000))+' s ago':''}{p.accuracyMeters!==null?' · Accuracy ±'+Math.round(p.accuracyMeters)+' m':''}</p>
            <p className="text-amber-200">{online?'Browser online — sharing unavailable':'Browser offline — check coverage'}</p>
            <p>No emergency dispatch</p>
            <p>App offline: {p.offline.shell.ready?'prepared':'not verified'} · Map: {p.offline.localMap?(p.offline.stored?'local pilot':'no coverage'):'online source'} · Comms: unavailable</p>
            </div>
          </section>
          <section aria-label="Map appearance" className="border-t border-zinc-700 pt-2 space-y-1"><h2 className="font-semibold">Map appearance</h2>
            <div className="flex items-center gap-2"><label className="shrink-0 text-xs" htmlFor="local-basemap">Basemap</label>
            <select id="local-basemap" className={control+' flex-1 min-w-0'} disabled={p.offline.localMap} value={p.tileMode==='offline_cached'?'osm':p.tileMode} onChange={e=>p.onTileModeChange(e.target.value as MapTileMode)}><option value="osm">Light</option><option value="dark">Dark</option><option value="topo">Terrain</option></select></div>
            <p className="text-xs text-zinc-400">Map views and area visibility are on the map.</p>
          </section>
          <section aria-label="Data and storage" className="border-t border-zinc-700 pt-2 space-y-1"><h2 className="font-semibold">Data &amp; storage</h2><div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1 sm:gap-2">
            <button className={control} title="Local GeoJSON and offline limitations" onClick={p.onOpenOfflineManager}>Workspace and map files</button>
            <button className={control} title="Export Common Operating Picture (GeoJSON)" onClick={p.onOpenExportCop}>Export map</button>
            {!p.demo&&<button className={control} onClick={p.onOpenPortable}>Portable workspaces</button>}
          </div></section>
          {!p.demo&&<section aria-label="External information" className="border-t border-zinc-700 pt-2 space-y-1"><h2 className="font-semibold">External information</h2><button className={control} onClick={p.onOpenServices}>Services &amp; disruptions</button><p className="text-xs text-zinc-400">Directory, saved reports and separate service library backup.</p></section>}
          <section aria-label="Workspace preferences" className="border-t border-zinc-700 pt-2 space-y-1"><h2 className="font-semibold">Workspace</h2><p className="text-xs">{p.demo?'Fictional exercise · read only':'Local workspace · '+p.workspaceId.slice(0,8)}</p>{p.workspaceTools}</section>
        </div>
      </details>
    </div>
    <p className="text-xs text-zinc-300 leading-tight pb-1">{labels[p.locationSource]} · {online?'Online':'Offline'}</p>
    {p.isSosActive&&<div role="status" className="flex flex-wrap items-center gap-2 bg-red-950 p-2 rounded"><strong>Local alarm sounding — no transmission</strong><button className={control} onClick={p.onStopAlarm}>Stop local alarm</button></div>}
  </header>;
}
