import React,{useState} from 'react';
import {OfflineCoveragePanel} from './OfflineCoveragePanel';
import type {OfflineState} from '../domain/useOffline';
import { MAX_BACKUP_BYTES } from '../domain/workspace';
interface Props {
  onClose:()=>void;
  onImportCustomGeoJson:(name:string,data:unknown,asAreas?:boolean)=>{sectors:number;areas:number;markers:number;skippedDemoPeers:number};
  onExportCop:()=>void;
  demo:boolean;
  onExportWorkspace:()=>void;
  onRestoreWorkspace:(data:unknown)=>void;
  onReset:()=>void;
  onDelete:()=>void;
  recoveryRaw:string|null;
  offline:OfflineState;
}
export function OfflineManagerModal({onClose,onImportCustomGeoJson,onExportCop,demo,onExportWorkspace,onRestoreWorkspace,onReset,onDelete,recoveryRaw,offline}:Props) {
  const [status,setStatus]=useState('');
  const [asAreas,setAsAreas]=useState(false);
  async function importFile(e:React.ChangeEvent<HTMLInputElement>,backup:boolean) {
    const file=e.target.files?.[0];e.target.value='';
    if(!file)return;
    if(file.size>MAX_BACKUP_BYTES+(backup?1024:0)){setStatus('File exceeds the supported backup size.');return;}
    try{
      const data:unknown=JSON.parse(await file.text());
      if(backup){onRestoreWorkspace(data);setStatus('Workspace restored.');}
      else{const result=onImportCustomGeoJson(file.name,data,asAreas);setStatus('Saved '+result.sectors+' sector(s) and '+result.markers+' marker(s). '+result.areas+' geographical area(s). Ignored '+result.skippedDemoPeers+' simulated peer point(s).');}
    }catch(e){setStatus('Not imported. '+(e instanceof Error?e.message:'File read error.'));}
  }
  function exportRecovery(){
    if(recoveryRaw===null)return;
    const url=URL.createObjectURL(new Blob([recoveryRaw],{type:'text/plain'}));const a=document.createElement('a');a.href=url;a.download='Core-Awareness-recovery.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
    <section aria-label="Workspace and map files" className="w-full max-w-lg max-h-[85dvh] overflow-auto bg-zinc-900 border border-zinc-700 rounded-xl p-5 space-y-4">
      <h2 className="font-bold text-lg">Workspace and map files</h2>
      <p className="text-sm text-amber-300">Single browser/device only. No transmission or encryption at rest. Export a backup before clearing browser data.</p>
      <OfflineCoveragePanel offline={offline}/>
      {demo?<p className="text-sm">Fictional demo is read only. Switch to local workspace to edit or restore.</p>:<>
        <label className="flex gap-2 items-center min-h-[44px] text-sm"><input type="checkbox" checked={asAreas} onChange={e=>setAsAreas(e.target.checked)}/>Import unclassified polygons as general areas</label>
        <label className="block text-sm">Import GeoJSON map features (adds new objects)<input className="block mt-2 w-full text-xs" type="file" accept=".geojson,.json" onChange={e=>void importFile(e,false)}/></label>
        <p className="text-xs text-zinc-400">Simple polygons and classified points. Map interchange assigns new IDs and omits structured source attachments. Use a portable package or complete workspace backup to preserve those attachments. Saved service reports and bookmarks are backed up separately. Restore accepts older local backups and local handovers; it does not join a shared session.</p>
        <label className="block text-sm">Restore workspace or local handover JSON (replaces local data)<input className="block mt-2 w-full text-xs" type="file" accept=".json" onChange={e=>void importFile(e,true)}/></label>
        <button className="bg-emerald-700 rounded p-2 text-sm" onClick={onExportWorkspace}>Export complete workspace JSON</button>
        {recoveryRaw!==null&&<button className="bg-amber-800 rounded p-2 text-sm" onClick={exportRecovery}>Export unreadable original storage</button>}
        <div className="flex flex-wrap gap-2"><button className="bg-zinc-800 rounded p-2 text-sm" onClick={onReset}>Reset to empty workspace</button><button className="bg-red-950 rounded p-2 text-sm" onClick={onDelete}>Delete saved workspace</button></div>
      </>}
      {status&&<p role="status" className="text-sm">{status}</p>}
      <div className="flex gap-2"><button className="bg-zinc-800 rounded p-2 text-sm" onClick={onExportCop}>Export map GeoJSON</button><button className="bg-zinc-800 rounded p-2" onClick={onClose}>Close</button></div>
    </section>
  </div>;
}
