import {ServiceAttachmentList} from './ServiceAttachmentList';
import React,{useEffect,useRef,useState} from 'react';
import type {MapView} from '../types/cop';
import {markerLabels} from '../domain/fieldWorkflow';
import {MAX_BACKUP_BYTES,restoreWorkspaceSnapshot,type Workspace} from '../domain/workspace';
import {makePackage,parsePackage,packageSummary,type PackageSelection,type PortablePackage,type ContactMode} from '../domain/portableWorkspace';
const button='min-h-[44px] px-3 py-2 bg-zinc-800 border border-zinc-600 rounded text-sm text-zinc-100 disabled:opacity-50';
const emptySelection=():PackageSelection=>({markerIds:[],sectorIds:[],areaIds:[],contactMode:'none',contactIds:[],includeNotes:true,includeMetadata:true,includeView:false});
type Props={workspace:Workspace;currentView:MapView|null;onClose:()=>void;onDownload:(data:unknown,name:string)=>void;onApply:(p:PortablePackage,mode:'add'|'replace'|'view',view:boolean)=>boolean;onRestore:(data:unknown)=>void};
type Candidate={type:'package';value:PortablePackage}|{type:'backup';value:Workspace};
export function PortableWorkspacePanel(p:Props){
 const [tab,setTab]=useState<'export'|'import'>('export'),[preset,setPreset]=useState<'selection'|'view'|'backup'>('selection'),[selection,setSelection]=useState(emptySelection);
 const [preview,setPreview]=useState<PortablePackage|null>(null),[candidate,setCandidate]=useState<Candidate|null>(null),[importMode,setImportMode]=useState<'add'|'replace'|'view'>('add'),[applyView,setApplyView]=useState(true),[status,setStatus]=useState('');
 const seq=useRef(0);useEffect(()=>()=>{seq.current++;},[]);
 const update=(patch:Partial<PackageSelection>)=>{setSelection(v=>({...v,...patch}));setPreview(null);setStatus('');};
 const toggle=(key:'markerIds'|'sectorIds'|'areaIds'|'contactIds',id:string)=>update({[key]:selection[key].includes(id)?selection[key].filter(v=>v!==id):[...selection[key],id]});
 function recordList(key:'markerIds'|'sectorIds'|'areaIds'|'contactIds',name:string,records:{id:string;label:string}[]){
   return <fieldset className="space-y-1"><legend className="font-semibold">{name}</legend>{records.length?<>
     <label className="min-h-[44px] flex items-center gap-2"><input type="checkbox" checked={records.every(v=>selection[key].includes(v.id))} onChange={e=>update({[key]:e.target.checked?records.map(v=>v.id):[]})}/> Select all {name.toLowerCase()}</label>
     {records.map(v=><label key={v.id} className="min-h-[44px] flex items-center gap-2 text-sm border-b border-zinc-800"><input type="checkbox" checked={selection[key].includes(v.id)} onChange={()=>toggle(key,v.id)}/><span className="break-words">{v.label}</span></label>)}
   </>:<p className="text-sm text-zinc-400">No records.</p>}</fieldset>;
 }
 function review(){try{setPreview(makePackage(p.workspace,selection,p.currentView,preset==='view'?'view':'selection'));setStatus('');}catch(e){setStatus(e instanceof Error?e.message:'Export could not be prepared.');}}
 async function readFile(file:File|undefined){
   const n=++seq.current;setCandidate(null);setStatus('');if(!file)return;
   if(file.size>MAX_BACKUP_BYTES){setStatus('File exceeds 5 MB.');return;}
   try{const raw:unknown=JSON.parse(await file.text());if(n!==seq.current)return;
     if(raw!==null&&typeof raw==='object'&&'kind' in raw&&raw.kind==='core-awareness-package'){
       const value=parsePackage(raw);setCandidate({type:'package',value});setImportMode(value.mode==='view'?'view':'add');setApplyView(!!value.view);
     }else{setCandidate({type:'backup',value:restoreWorkspaceSnapshot(raw)});setImportMode('replace');}
   }catch(e){if(n===seq.current)setStatus('Not imported. '+(e instanceof Error?e.message:'Invalid file.'));}
 }
 function apply(){if(!candidate)return;try{
   if(candidate.type==='backup'){p.onRestore(candidate.value);setStatus('Workspace restored.');setCandidate(null);return;}
   if(importMode==='replace'&&!window.confirm('Replace the entire local workspace with this selected package? Unrelated records, messages, contact directory entries and history will be removed. Export a complete backup first if needed.'))return;
   if(p.onApply(candidate.value,importMode,applyView)){setStatus(importMode==='view'?'Map view applied.':'Package imported. Existing IDs were not overwritten.');setCandidate(null);}else setStatus('Package was not applied. See workspace status.');
 }catch(e){setStatus('Not imported. '+(e instanceof Error?e.message:'Import failed.'));}}
 const summary=candidate?.type==='package'?packageSummary(p.workspace,candidate.value):null;
 const packageDetails=(data:PortablePackage)=><div className="space-y-2 border border-zinc-700 rounded p-2">
   <p>{data.records.markers.length} markers / saved places · {data.records.sectors.length} sectors · {data.records.areas.length} areas · {data.records.contacts.length} contacts</p>
   {data.version===2&&<p className="text-amber-200">Service-linked package version 2. Update older CoRe versions before importing; structured source attachments are not supported by version 1.</p>}
   <p>{data.view?'Includes map view and '+data.layers.length+' layer preferences.':'No map view included.'}</p>
   {data.records.markers.map(m=><details key={m.id} className="border border-zinc-800 rounded p-2"><summary className="min-h-[44px] py-2 break-words">{m.savedName||markerLabels[m.type]}</summary><p className="break-words whitespace-pre-wrap">{m.remarks}</p>{m.address&&<p className="break-words">{m.address}</p>}<p className="text-xs break-words">Creator: {m.observation.creator} · Source: {m.observation.source} {m.observation.reference}</p><ServiceAttachmentList items={m.serviceAttachments}/></details>)}
   {data.records.sectors.map(s=><details key={s.id} className="border border-zinc-800 rounded p-2"><summary className="min-h-[44px] py-2 break-words">Sector: {s.name}</summary><p className="whitespace-pre-wrap break-words">{s.notes}</p><p className="text-xs break-words">{s.assignedTeam} · {s.observation.creator} · {s.observation.reference}</p></details>)}
   {data.records.areas.map(a=><details key={a.id} className="border border-zinc-800 rounded p-2"><summary className="min-h-[44px] py-2 break-words">Area: {a.name}</summary><p className="whitespace-pre-wrap break-words">{a.purpose} · {a.notes}</p><p className="text-xs break-words">{a.observation.creator} · {a.observation.reference}</p><ServiceAttachmentList items={a.serviceAttachments}/></details>)}
   {data.records.contacts.map(c=><details key={c.id} className="border border-zinc-800 rounded p-2"><summary className="min-h-[44px] py-2">{c.name} · Contact information</summary><p className="break-words">{[c.role,c.phone,c.email,c.notes].filter(Boolean).join(' · ')}</p></details>)}
   <p className="text-xs text-amber-200">A file snapshot is not a shared session or confirmed delivery. Records are unverified.</p>
 </div>;
 return <div className="fixed inset-0 bg-black/60 flex items-end sm:items-center justify-center sm:p-4"><section className="w-full max-w-xl max-h-[90dvh] flex flex-col bg-zinc-900 rounded-t-2xl sm:rounded-xl border border-zinc-700 text-zinc-100">
 <header className="shrink-0 px-3 py-2 border-b border-zinc-700 flex justify-between items-center"><h2 className="font-semibold text-lg">Portable workspaces</h2><button className={button} onClick={p.onClose}>Close</button></header>
 <div className="shrink-0 px-3 pt-2 flex gap-2"><button className={button} aria-pressed={tab==='export'} onClick={()=>{setTab('export');setStatus('');}}>Export</button><button className={button} aria-pressed={tab==='import'} onClick={()=>{setTab('import');setStatus('');}}>Import</button></div>
 <div className="min-h-0 overflow-auto p-3 space-y-3">
 {tab==='export'?<>
   <label className="block">Export mode<select aria-label="Export mode" className={button+' block w-full mt-1'} value={preset} onChange={e=>{setPreset(e.target.value as typeof preset);setPreview(null);setStatus('');}}><option value="selection">Share selected records</option><option value="view">Share current map view</option><option value="backup">Complete workspace backup</option></select></label>
   {preset==='backup'?<><p className="text-amber-200">A complete backup includes all markers, areas, sectors, contacts, notes, local messages, manually reported position, saved view and change history. It is not encrypted. Saved service reports, provider bookmarks and downloaded map or boundary data are managed separately.</p><p>{p.workspace.markers.length} markers · {p.workspace.areas.length} areas · {p.workspace.sectors.length} sectors · {p.workspace.contacts.length} contacts</p><button className={button} onClick={()=>{if(window.confirm('Export the entire workspace including personal information and history?'))p.onDownload(p.workspace,'Core-Awareness-workspace.json');}}>Download complete backup</button></>:<>
   {preset==='selection'&&<>
   {recordList('markerIds','Markers and saved places',p.workspace.markers.map(m=>({id:m.id,label:(m.savedName?m.savedName+' · ':'')+markerLabels[m.type]+(m.resolvedAt?' · Resolved':'')+(m.referenceState==='historical'?' · Historical':'')})))}
   {recordList('sectorIds','Sectors',p.workspace.sectors.map(s=>({id:s.id,label:s.name})))}
   {recordList('areaIds','Areas',p.workspace.areas.map(a=>({id:a.id,label:a.name})))}
   <label className="block">Contacts<select aria-label="Contacts" className={button+' block w-full mt-1'} value={selection.contactMode} onChange={e=>update({contactMode:e.target.value as ContactMode})}><option value="none">No contacts</option><option value="associated">Associated with selected markers</option><option value="manual">Manually select contacts</option><option value="all">All contacts (explicit inclusion)</option></select></label>
   {selection.contactMode==='manual'&&recordList('contactIds','Contacts',p.workspace.contacts.map(c=>({id:c.id,label:c.name})))}
   <label className="min-h-[44px] flex items-center gap-2"><input type="checkbox" checked={selection.includeNotes} onChange={e=>update({includeNotes:e.target.checked})}/>Include notes</label>
   <label className="min-h-[44px] flex items-center gap-2"><input type="checkbox" checked={selection.includeMetadata} onChange={e=>update({includeMetadata:e.target.checked})}/>Include observation and creator metadata</label>
   <label className="min-h-[44px] flex items-center gap-2"><input type="checkbox" checked={selection.includeView} onChange={e=>update({includeView:e.target.checked})}/>Include current map view and selected area display settings</label>
   <p className="text-sm text-zinc-400">Selective sharing excludes local messages, manually reported device position and change history. Review selected place names, addresses and notes for personal information. Redacting metadata or notes retains public directory identities for attached service reports, not their private content or incident-specific URLs. Review the preview before downloading.</p>
   </>}
   {preset==='view'&&<p>Shares map center, zoom, basemap preference and layer display settings only. No markers, areas, contacts, messages or device position records are included. A map center can itself be sensitive.</p>}
   <button className={button} onClick={review}>Review export</button>
   {preview&&<><h3 className="font-semibold">Export preview</h3>{packageDetails(preview)}<button className={button+' bg-sky-800'} onClick={()=>p.onDownload(preview,preview.mode==='view'?'Core-Awareness-view.json':'Core-Awareness-selected.json')}>Download package</button></>}
   </>}
 </>:<>
   <label className="block">Choose workspace or package JSON<input type="file" accept=".json" className="block mt-2 w-full text-sm" onChange={e=>{const file=e.target.files?.[0];e.target.value='';void readFile(file);}}/></label>
   {candidate&&<><h3 className="font-semibold">Import preview</h3>
     {candidate.type==='backup'?<p className="text-amber-200">Complete backup (schema {candidate.value.schemaVersion}): {candidate.value.markers.length} markers · {candidate.value.sectors.length} sectors · {candidate.value.areas.length} areas · {candidate.value.contacts.length} contacts. Restoring replaces existing data.</p>:<>
       {packageDetails(candidate.value)}
       <p>Package version {candidate.value.version} · {summary?.existing??0} record IDs already present. Add mode skips existing marker, area and sector IDs; a conflicting contact ID rejects the operation.</p>
       <label className="block">Import action<select aria-label="Import action" className={button+' block w-full mt-1'} value={importMode} onChange={e=>setImportMode(e.target.value as typeof importMode)}>{candidate.value.mode==='selection'&&<><option value="add">Add records without overwriting</option><option value="replace">Replace existing workspace</option></>}{candidate.value.view&&<option value="view">Restore map view only</option>}</select></label>
       {candidate.value.view&&importMode!=='view'&&<label className="min-h-[44px] flex items-center gap-2"><input type="checkbox" checked={applyView} onChange={e=>setApplyView(e.target.checked)}/>Restore package map view and matching layer preferences</label>}
       </>}
   </>}
 </>}
 {status&&<p role="status" className="break-words text-amber-100">{status}</p>}
 </div>
 <footer className="shrink-0 p-3 border-t border-zinc-700 flex gap-2">{tab==='import'&&candidate&&<button className={button+' bg-sky-800 flex-1'} onClick={apply}>Apply import</button>}<button className={button} onClick={p.onClose}>Done</button></footer>
 </section></div>;
}
