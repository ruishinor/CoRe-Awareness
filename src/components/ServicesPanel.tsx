import React,{useState} from 'react';
import {municipalities,categories,relevantSources,statuses,manualReport,incorporationText,type Category,type Source,type ReportStatus} from '../domain/serviceAwareness';
const button='min-h-[44px] rounded-lg border border-zinc-600 bg-zinc-800 px-3 py-2 text-sm text-zinc-100';
const input='block w-full min-h-[44px] bg-zinc-950 border border-zinc-700 rounded p-2';
type Props={onClose:()=>void;mapCenter:{lat:number;lng:number}|null;onIncorporate:(lat:number,lng:number,notes:string,reference:string)=>boolean};
export function ServicesPanel(p:Props){
 const [query,setQuery]=useState(''),[ids,setIds]=useState<string[]>([]),[category,setCategory]=useState<Category|'all'>('all');
 const [source,setSource]=useState<Source|null>(null),[title,setTitle]=useState(''),[summary,setSummary]=useState(''),[url,setUrl]=useState(''),[status,setStatus]=useState<ReportStatus>('reported outage'),[error,setError]=useState('');
 const visible=municipalities.filter(m=>(m.name+' '+m.id).toLocaleLowerCase('nb-NO').includes(query.trim().toLocaleLowerCase('nb-NO')));
 return <div className="fixed inset-0 flex items-end sm:items-center justify-center bg-black/60 sm:p-4"><div className="w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-zinc-700 bg-zinc-900 p-4 text-base text-zinc-100 space-y-3">
 <header className="flex justify-between items-center gap-2"><h1 className="text-lg font-semibold">Services &amp; disruptions</h1><button className={button} onClick={p.onClose}>Close</button></header>
 <p className="text-sm text-amber-100">Directory only · no live acquisition. No reports checked; service availability unknown. Official alerts remain authoritative.</p>
 {source?<form className="space-y-2" onSubmit={e=>{e.preventDefault();setError('');try{const report=manualReport(source,title,summary,status,url);if(!p.mapCenter)throw Error('Map centre unavailable. Close and position the map first.');if(p.onIncorporate(p.mapCenter.lat,p.mapCenter.lng,incorporationText(report,source),report.originalUrl))p.onClose();else setError('Could not save local marker.');}catch(e){setError(e instanceof Error?e.message:'Could not save report.');}}}>
 <h2 className="font-semibold">Record a report from {source.provider}</h2>
 <p>Write your own summary of public information. Do not include private account or customer details. Nothing is fetched or verified.</p>
 <label>Public source URL<input className={input} type="url" required maxLength={500} value={url} onChange={e=>setUrl(e.target.value)}/></label>
 <label>Report title<input className={input} required maxLength={120} value={title} onChange={e=>setTitle(e.target.value)}/></label>
 <label htmlFor="service-report-status">Reported status</label><select id="service-report-status" className={input} value={status} onChange={e=>setStatus(e.target.value as ReportStatus)}>{statuses.map(s=><option key={s}>{s}</option>)}</select>
 <label>Your summary<textarea className={input} rows={3} maxLength={800} value={summary} onChange={e=>setSummary(e.target.value)}/></label>
 <p>{p.mapCenter?'Approximate location at map centre: '+p.mapCenter.lat.toFixed(5)+', '+p.mapCenter.lng.toFixed(5):'Map centre unavailable.'} This is your placement, not an official affected area.</p>
 {error&&<p role="alert" className="text-red-200">{error}</p>}
 <div className="flex flex-wrap gap-2"><button type="button" className={button} onClick={()=>{setSource(null);setError('');}}>Cancel</button><button type="submit" className={button} disabled={!p.mapCenter}>Create local information marker</button></div>
 </form>:<>
 <label className="block">Search pilot municipalities<input className={input} value={query} onChange={e=>setQuery(e.target.value)}/></label>
 <div className="flex flex-wrap gap-1">{visible.map(m=><button key={m.id} className={button} aria-pressed={ids.includes(m.id)} onClick={()=>setIds(v=>v.includes(m.id)?v.filter(id=>id!==m.id):[...v,m.id])}>{ids.includes(m.id)?'✓ ':''}{m.name} ({m.id})</button>)}</div>
 {!visible.length&&<p>No matching pilot municipality.</p>}
 <p className="text-sm">Choose one or more municipalities. This is not a boundary or provider-coverage lookup. National provider links are always included.</p>
 <label htmlFor="service-category">Service</label><select id="service-category" className={input} value={category} onChange={e=>setCategory(e.target.value as Category|'all')}><option value="all">All services</option>{Object.entries(categories).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
 <ul className="space-y-2">{relevantSources(ids,category).map(s=><li key={s.id} className="border border-zinc-700 rounded-lg p-3 space-y-1"><strong>{s.provider} · {s.label}</strong><p className="text-sm">{s.limitations}</p><p className="text-xs">Directory checked {s.reviewed} · live status unknown</p><div className="flex flex-wrap gap-2"><a className={button} href={s.url} target="_blank" rel="noopener noreferrer">Open official source</a><button className={button} onClick={()=>{setSource(s);setTitle('');setSummary('');setUrl(s.url);setStatus('reported outage');setError('');}}>Record report</button></div></li>)}</ul>
 {!relevantSources(ids,category).length&&<p>No matching directory entries. Select a municipality or different service.</p>}
 </>}
 </div></div>;
}
