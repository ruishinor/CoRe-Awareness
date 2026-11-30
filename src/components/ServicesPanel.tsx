import React,{useState,useRef,useEffect} from 'react';
import {municipalities,categories,relevantSources,statuses,manualReport,incorporationText,sources,parseServiceLibrary,writeServiceLibrary,SERVICE_LIBRARY_KEY,type Category,type Source,type ReportStatus,type ServiceLibrary,type SavedServiceReport,type ExternalReport} from '../domain/serviceAwareness';
import {MunicipalityLookup,type GeographicTarget} from './MunicipalityLookup';
const button='min-h-[44px] rounded-lg border border-zinc-600 bg-zinc-800 px-3 py-2 text-sm text-zinc-100';
const input='block w-full min-h-[44px] bg-zinc-950 border border-zinc-700 rounded p-2';
type Props={geographicTargets:GeographicTarget[];onClose:()=>void;onDownload:(data:unknown,name:string)=>void;mapCenter:{lat:number;lng:number}|null;anchors:{id:string;label:string;lat:number;lng:number}[];onIncorporate:(lat:number,lng:number,notes:string,reference:string,serviceSourceId:string)=>boolean;onAttach:(target:string,report:ExternalReport)=>boolean};
export function ServicesPanel(p:Props){
 const [query,setQuery]=useState(''),[ids,setIds]=useState<string[]>([]),[category,setCategory]=useState<Category|'all'>('all');
 const [source,setSource]=useState<Source|null>(null),[title,setTitle]=useState(''),[summary,setSummary]=useState(''),[url,setUrl]=useState(''),[status,setStatus]=useState<ReportStatus>('reported outage'),[error,setError]=useState(''),[message,setMessage]=useState('');
 const [tab,setTab]=useState<'directory'|'bookmarks'|'reports'>('directory'),[editing,setEditing]=useState<SavedServiceReport|null>(null),[anchor,setAnchor]=useState(''),[attachmentTarget,setAttachmentTarget]=useState('');
 const raw=useRef<string|null>(null);
 const [initial]=useState(()=>{try{raw.current=localStorage.getItem(SERVICE_LIBRARY_KEY);return {library:parseServiceLibrary(raw.current),error:''};}catch{return {library:{version:1 as const,bookmarks:[],reports:[]},error:'Saved service information could not be read. Existing storage has not been overwritten.'};}});
 const [library,setLibrary]=useState<ServiceLibrary>(initial.library);
 const [readError,setReadError]=useState(initial.error),[restoreCandidate,setRestoreCandidate]=useState<ServiceLibrary|null>(null);
 const readSequence=useRef(0);useEffect(()=>()=>{readSequence.current++;},[]);
 function save(next:ServiceLibrary,recovery=false){if(readError&&!recovery){setError(readError);return false;}try{raw.current=writeServiceLibrary(localStorage,raw.current,next);setLibrary(next);setReadError('');setRestoreCandidate(null);setError('');return true;}catch(e){setError(e instanceof Error?e.message:'Could not save service information.');return false;}}
 async function reviewLibraryFile(file:File|undefined){
  const seq=++readSequence.current;setRestoreCandidate(null);setError('');if(!file)return;
  if(file.size>1600000){setError('Service library file is too large.');return;}
  try{const next=parseServiceLibrary(await file.text());if(seq===readSequence.current)setRestoreCandidate(next);}catch(e){if(seq===readSequence.current)setError(e instanceof Error?e.message:'Invalid service library.');}
 }
 function openForm(s:Source,record?:SavedServiceReport){setSource(s);setEditing(record??null);setTitle(record?.report.title??'');setSummary(record?.report.summary??'');setUrl(record?.report.originalUrl??s.url);setStatus(record?.report.status??'reported outage');setAnchor('');setAttachmentTarget('');setError('');setMessage('');}
 const location=anchor?p.anchors.find(a=>a.id===anchor)??null:p.mapCenter;
 function submit(incorporate:boolean){setError('');if(!source)return;try{const report=manualReport(source,title,summary,status,url);
  if(incorporate){if(!location)throw Error('Choose a map position first.');if(p.onIncorporate(location.lat,location.lng,incorporationText(report,source),report.originalUrl,source.id))p.onClose();else setError('Could not save local marker.');return;}
  const at=Date.now(),record={id:editing?.id??crypto.randomUUID(),recordedAt:editing?.recordedAt??at,modifiedAt:at,report};
  if(save({...library,reports:[record,...library.reports.filter(r=>r.id!==record.id)]})){setSource(null);setEditing(null);setTab('reports');setMessage('Report saved separately. No map record created.');}
 }catch(e){setError(e instanceof Error?e.message:'Could not save report.');}}
 function attach(){setError('');if(!source||!attachmentTarget)return;try{const report=manualReport(source,title,summary,status,url);
  if(p.onAttach(attachmentTarget,report))p.onClose();else setError('Could not attach source. Check workspace status.');
 }catch(e){setError(e instanceof Error?e.message:'Could not attach source.');}}
 const attachTargets=p.geographicTargets.filter(t=>t.id.startsWith('marker:')||t.id.startsWith('area:'));
 const visible=municipalities.filter(m=>(m.name+' '+m.id).toLocaleLowerCase('nb-NO').includes(query.trim().toLocaleLowerCase('nb-NO')));
 const entries=tab==='bookmarks'?sources.filter(s=>library.bookmarks.includes(s.id)):relevantSources(ids,category);
 return <div className="fixed inset-0 flex items-end sm:items-center justify-center bg-black/60 sm:p-4"><div className="w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-zinc-700 bg-zinc-900 p-4 text-base text-zinc-100 space-y-3">
 <header className="flex justify-between items-center gap-2"><h1 className="text-lg font-semibold">Services &amp; disruptions</h1><button className={button} onClick={p.onClose}>Close</button></header>
 <p className="text-sm text-amber-100">No live acquisition. Service availability unknown. Official alerts remain authoritative.</p>
 {readError&&<p role="alert">{readError}</p>}{error&&<p role="alert" className="text-red-200">{error}</p>}{message&&<p role="status">{message}</p>}
 {source?<form className="space-y-2" onSubmit={e=>{e.preventDefault();submit(true);}}>
 <h2 className="font-semibold">Record a report from {source.provider}</h2>
 <p>Write your own summary of public information. Do not include private account or customer details. Nothing is fetched or verified.</p>
 <label>Public source URL<input className={input} type="url" required maxLength={500} value={url} onChange={e=>setUrl(e.target.value)}/></label>
 <label>Report title<input className={input} required maxLength={120} value={title} onChange={e=>setTitle(e.target.value)}/></label>
 <label htmlFor="service-report-status">Reported status</label><select id="service-report-status" className={input} value={status} onChange={e=>setStatus(e.target.value as ReportStatus)}>{statuses.map(s=><option key={s}>{s}</option>)}</select>
 <label>Your summary<textarea className={input} rows={3} maxLength={800} value={summary} onChange={e=>setSummary(e.target.value)}/></label>
 <label htmlFor="service-placement">Optional map placement</label><select id="service-placement" className={input} value={anchor} onChange={e=>setAnchor(e.target.value)}><option value="">Current map centre</option>{p.anchors.map(a=><option key={a.id} value={a.id}>{a.label}</option>)}</select>
 <p>{location?'Approximate location: '+location.lat.toFixed(5)+', '+location.lng.toFixed(5):'Map centre unavailable.'} This is your placement, not an official affected area.</p>
 <div className="flex flex-wrap gap-2"><button type="button" className={button} onClick={()=>{setSource(null);setError('');}}>Cancel</button><button type="button" className={button} onClick={()=>submit(false)}>{editing?'Save report changes':'Save report separately'}</button><button type="submit" className={button} disabled={!location}>Create local information marker</button></div>
 {attachTargets.length>0&&<section className="border-t border-zinc-700 pt-2 space-y-2"><label htmlFor="service-attachment-target">Attach to existing marker or area</label><select id="service-attachment-target" className={input} value={attachmentTarget} onChange={e=>setAttachmentTarget(e.target.value)}><option value="">Choose a workspace record</option>{attachTargets.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select><p className="text-sm">Adds a local report snapshot. The existing record, its original source and geometry are not replaced.</p><button type="button" className={button} disabled={!attachmentTarget} onClick={attach}>Attach report to record</button></section>}
 </form>:<>
 <nav aria-label="Service views" className="flex flex-wrap gap-1">{([['directory','Directory'],['bookmarks','Saved sources'],['reports','Saved reports']] as const).map(([id,label])=><button key={id} className={button} aria-pressed={tab===id} onClick={()=>{setTab(id);setMessage('');setError('');}}>{label}</button>)}</nav>
 {tab==='reports'?<section className="space-y-2"><p>Manually recorded reports on this device. They are not automatically checked, refreshed or shared. A later edit does not verify a report.</p>
 <details className="border border-zinc-700 rounded p-2 space-y-2"><summary className="min-h-[44px] py-2 cursor-pointer font-semibold">Service library backup and storage</summary>
 <p>Saved reports and provider bookmarks are separate from map records. Workspace reset, backup and restore do not change them. These files are not encrypted; review private notes and URLs before sharing.</p>
 <div className="flex flex-wrap gap-2">{!readError?<button className={button} onClick={()=>{if(window.confirm('Download saved reports and bookmarks, including their notes and source URLs?'))p.onDownload(library,'Core-Awareness-services.json');}}>Download service library</button>:raw.current!==null&&<button className={button} onClick={()=>p.onDownload({kind:'core-awareness-service-recovery',raw:raw.current},'Core-Awareness-services-recovery.json')}>Download unreadable data for recovery</button>}
 <button className={button+' text-red-200'} onClick={()=>{if(window.confirm('Clear all saved reports and provider bookmarks on this device? Existing map records are not changed. Download a backup first if needed.')&&save({version:1,bookmarks:[],reports:[]},true))setMessage('Service library cleared. Map workspace unchanged.');}}>Clear service library</button></div>
 <label className="block">Choose service library backup<input type="file" accept=".json,application/json" className="block w-full mt-2" onChange={e=>{const file=e.target.files?.[0];e.target.value='';void reviewLibraryFile(file);}}/></label>
 {restoreCandidate&&<div className="space-y-2"><p>Backup contains {restoreCandidate.reports.length} reports and {restoreCandidate.bookmarks.length} bookmarks. Restore replaces the service library only.</p><button className={button} onClick={()=>{if(window.confirm('Replace saved service reports and bookmarks with this backup? Existing map records are unchanged.')&&save(restoreCandidate,true))setMessage('Service library restored. Map workspace unchanged.');}}>Restore service library</button> <button className={button} onClick={()=>setRestoreCandidate(null)}>Cancel restore</button></div>}
 </details>
 {!library.reports.length&&<p>No saved reports.</p>}{library.reports.map(r=>{const s=sources.find(s=>s.id===r.report.sourceId)!;return <article key={r.id} className="border border-zinc-700 rounded p-3 space-y-2"><strong>{r.report.title}</strong><p>{s.provider} · {r.report.status}</p><p className="whitespace-pre-wrap break-words">{r.report.summary}</p><p className="text-sm">Recorded {new Date(r.recordedAt).toLocaleString()} · last local edit {new Date(r.modifiedAt).toLocaleString()} · source publication and current status unknown</p><div className="flex flex-wrap gap-2"><a className={button} href={r.report.originalUrl} target="_blank" rel="noopener noreferrer">Open original source</a><button className={button} onClick={()=>openForm(s,r)}>Review or incorporate</button><button className={button} onClick={()=>{if(window.confirm('Remove this saved report? Existing workspace records are not changed.'))save({...library,reports:library.reports.filter(x=>x.id!==r.id)});}}>Remove report</button></div></article>;})}</section>:<>
 {tab==='directory'&&<>
 <label className="block">Search pilot municipalities<input className={input} value={query} onChange={e=>setQuery(e.target.value)}/></label>
 <div className="flex flex-wrap gap-1">{visible.map(m=><button key={m.id} className={button} aria-pressed={ids.includes(m.id)} onClick={()=>setIds(v=>v.includes(m.id)?v.filter(id=>id!==m.id):[...v,m.id])}>{ids.includes(m.id)?'✓ ':''}{m.name} ({m.id})</button>)}</div>
 {!visible.length&&<p>No matching pilot municipality.</p>}
 <p className="text-sm">Choose one or more municipalities manually or use local boundary matching. Administrative boundaries do not establish provider coverage. National provider links are always included.</p>
 <MunicipalityLookup targets={p.geographicTargets} onSelect={setIds}/>
 <label htmlFor="service-category">Service</label><select id="service-category" className={input} value={category} onChange={e=>setCategory(e.target.value as Category|'all')}><option value="all">All services</option>{Object.entries(categories).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
 </>}
 {tab==='bookmarks'&&<p>Saved source links are kept separately from workspace contacts and records on this device. Links need a connection; the directory itself is part of the app.</p>}
 <ul className="space-y-2">{entries.map(s=><li key={s.id} className="border border-zinc-700 rounded-lg p-3 space-y-1"><strong>{s.provider} · {s.label}</strong><p className="text-sm">{s.limitations}</p><p className="text-xs">Directory reviewed {s.reviewed} · {s.kind??'notice'} · live status unknown</p>{s.contacts?.map(c=><p key={c.phone} className="text-sm">{c.label}: <a className="underline" href={'tel:'+c.phone}>{c.phone}</a></p>)}<div className="flex flex-wrap gap-2"><a className={button} href={s.url} target="_blank" rel="noopener noreferrer">Open official source</a><button className={button} onClick={()=>{void navigator.clipboard?.writeText(s.url).then(()=>setMessage('Public directory link copied.'),()=>setError('Copy unavailable. Open the official source and copy its address.'));if(!navigator.clipboard)setError('Copy unavailable. Open the official source and copy its address.');}}>Copy source link</button><button className={button} aria-pressed={library.bookmarks.includes(s.id)} aria-label={(library.bookmarks.includes(s.id)?'Unsave ':'Save ')+s.provider+' '+s.label} onClick={()=>save({...library,bookmarks:library.bookmarks.includes(s.id)?library.bookmarks.filter(id=>id!==s.id):[...library.bookmarks,s.id]})}>{library.bookmarks.includes(s.id)?'Saved':'Save source'}</button>{s.access==='manual incorporation'&&<button className={button} onClick={()=>openForm(s)}>Record report</button>}</div></li>)}</ul>
 {!entries.length&&<p>No matching sources.</p>}
 </>}
 </>}
 </div></div>;
}
