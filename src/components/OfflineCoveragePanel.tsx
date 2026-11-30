import {useEffect,useRef,useState} from 'react';
import {PILOT,MAX_PACKAGE_BYTES,preparePilot} from '../domain/offlineGeography';
import {savePilot,removePilot} from '../domain/offlineStorage';
import type {OfflineState} from '../domain/useOffline';
export function OfflineCoveragePanel({offline,sharedMode=false}:{offline:OfflineState;sharedMode?:boolean}){
  const [status,setStatus]=useState('');
  const [busy,setBusy]=useState(false);
  const [received,setReceived]=useState(0);
  const [canCancel,setCanCancel]=useState(false);
  const operation=useRef<AbortController|null>(null);
  useEffect(()=>()=>operation.current?.abort(),[]);
  const run=async(action:(signal:AbortSignal)=>Promise<void>)=>{
    if(operation.current)return;
    const controller=new AbortController();operation.current=controller;setBusy(true);setStatus('');setReceived(0);
    try{await action(controller.signal);}catch(e){setStatus(controller.signal.aborted?'Preparation cancelled; previous package retained.':e instanceof Error?e.message:'Operation failed');}
    finally{operation.current=null;setBusy(false);setCanCancel(false);void offline.refresh();}
  };
  const download=()=>void run(async signal=>{
    setCanCancel(true);setStatus('Receiving geographical data…');
    const pkg=await preparePilot(signal,setReceived);
    signal.throwIfAborted();setCanCancel(false);setStatus('Validating and saving package…');
    offline.setStored(await savePilot(pkg));offline.setLocalMap(true);setStatus('Package saved and read back successfully.');
  });
  const importFile=(file:File|undefined)=>{if(!file)return;void run(async signal=>{
    if(file.size>MAX_PACKAGE_BYTES)throw Error('Import exceeds 8 MiB');
    const value=JSON.parse(await file.text());signal.throwIfAborted();
    offline.setStored(await savePilot(value));offline.setLocalMap(true);setStatus('Package imported and read back successfully.');
  });};
  const remove=()=>void run(async()=>{if(!confirm('Remove geographical coverage? Saved observations will remain.'))return;await removePilot();offline.setStored(null);setStatus('Removal verified.');});
  return <section className="space-y-2 border border-zinc-700 rounded-lg p-3 text-sm">
    <h3 className="font-semibold">Offline availability</h3>
    <div>Application: {offline.shell.ready?'Cached · '+offline.shell.available+'/'+offline.shell.total+' assets · '+offline.shell.version:'Not verified for offline startup'}</div>
    <div>Network: {offline.online?'Browser reports connected (not a reachability check)':'Disconnected'}</div>
    <div>Communications: {sharedMode?'See shared session connection status':'unavailable · local records only'}</div>
    <div>Geography: {offline.stored?'Saved pilot package':'No saved coverage'}</div>
    {offline.storageError&&<p role="alert">{offline.storageError}</p>}
    <p className="text-xs text-zinc-300">{PILOT.name} · 59.94–59.96° N, 10.72–10.76° E. Selected roads, paths and water lines/outlines only. No buildings, terrain, labels, routing or completeness guarantee.</p>
    {offline.stored&&<div className="text-xs">Format v{offline.stored.data.schema} · OSM snapshot {offline.stored.data.snapshot} · {offline.stored.data.features.length} line segments · {offline.stored.bytes.toLocaleString()} stored bytes (package payload, not browser overhead)</div>}
    {offline.stored&&<div className="text-xs space-y-1"><p className={offline.stored.releaseVerified?'text-emerald-300':'text-amber-300'}>{offline.stored.releaseVerified?'Package matches trusted release fingerprint':'Source claim unverified — structurally valid only'}</p><p className="break-all">SHA-256: {offline.stored.sha256}</p></div>}
    <p className="text-xs">Data: <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors · ODbL 1.0</a>. Preparing contacts the Overpass data service for this fixed pilot, not your location or observations.</p>
    <div className="flex flex-wrap gap-2">
      <button disabled={busy||!offline.online} className="bg-sky-800 disabled:opacity-50 rounded p-2" onClick={download}>Prepare pilot</button>
      {canCancel&&<button className="bg-zinc-700 rounded p-2" onClick={()=>operation.current?.abort()}>Cancel preparation</button>}
      <button disabled={busy||(!offline.stored&&!offline.storageError)} className="bg-red-950 disabled:opacity-50 rounded p-2" onClick={remove}>Remove coverage</button>
      {!sharedMode&&<button disabled={!offline.online&&offline.localMap} className="bg-zinc-700 disabled:opacity-50 rounded p-2" onClick={()=>{offline.setLocalMap(!offline.localMap);}}>Use {offline.localMap?'online map':'offline map'}</button>}
    </div>
    <label className="block text-xs">Import prepared pilot JSON<input disabled={busy} type="file" accept=".json,application/json" className="block mt-1" onChange={e=>{const file=e.target.files?.[0];e.target.value='';importFile(file);}}/></label>
    {busy&&received>0&&<p>{received.toLocaleString()} source bytes received</p>}
    {status&&<p role="status">{status}</p>}
    <button className="underline text-xs" onClick={()=>void (async()=>{try{const granted=await navigator.storage.persist();setStatus(granted?'Browser granted persistent origin storage.':'Persistent storage not granted; browser may evict data.');}catch{setStatus('Persistent storage request unavailable.');}})()}>Request persistent browser storage</button>
    <p className="text-xs text-zinc-400">Browser storage can be cleared or evicted. Export workspace backups separately. Recheck offline readiness before use.</p>
  </section>;
}
