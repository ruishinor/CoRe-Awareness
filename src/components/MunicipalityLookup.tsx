import React,{useEffect,useRef,useState} from 'react';
import {municipalities} from '../domain/serviceAwareness';
import {acquireBoundary,cacheBoundary,loadBoundary,resolveMunicipalities,BOUNDARY_ATTRIBUTION,type MunicipalityBoundary,type ResolutionTarget} from '../domain/municipalityBoundaries';
export type GeographicTarget={id:string;label:string;target:ResolutionTarget};
const button='min-h-[44px] rounded-lg border border-zinc-600 bg-zinc-800 px-3 py-2 text-sm text-zinc-100 disabled:opacity-50';
const FRESH_MS=30*24*60*60*1000;
export function MunicipalityLookup({targets,onSelect}:{targets:GeographicTarget[];onSelect:(ids:string[])=>void}){
 const [boundaries,setBoundaries]=useState<MunicipalityBoundary[]>([]),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[feedback,setFeedback]=useState(''),[selected,setSelected]=useState('centre');
 const controller=useRef<AbortController|null>(null),alive=useRef(false);
 useEffect(()=>{alive.current=true;void Promise.allSettled(municipalities.map(m=>loadBoundary(m.id))).then(results=>{if(!alive.current)return;setBoundaries(results.flatMap(r=>r.status==='fulfilled'&&r.value?[r.value]:[]));if(results.some(r=>r.status==='rejected'))setFeedback('Some cached boundaries could not be read. Manual selection remains available.');setLoading(false);});return()=>{alive.current=false;controller.current?.abort();};},[]);
 async function prepare(){
  if(busy||loading)return;
  const c=new AbortController();controller.current=c;setBusy(true);setFeedback('');
  const next=new Map(boundaries.map(b=>[b.id,b])),failed:string[]=[];
  try{
   for(const m of municipalities){
    if(c.signal.aborted)break;
    const existing=next.get(m.id);if(existing&&Date.now()-existing.retrievedAt<FRESH_MS&&existing.retrievedAt<=Date.now())continue;
    try{const b=await acquireBoundary(m.id,AbortSignal.any([c.signal,AbortSignal.timeout(20000)]));await cacheBoundary(b);next.set(b.id,b);if(alive.current)setBoundaries([...next.values()]);}
    catch(e){if(!c.signal.aborted){failed.push(m.name);if(e instanceof Error&&e.message.includes('limiting requests'))break;}}
   }
   if(alive.current)setFeedback(c.signal.aborted?'Preparation cancelled. Previously cached boundaries retained.':failed.length?'Some boundaries could not be refreshed: '+failed.join(', ')+'. Previously cached boundaries retained.': 'Available pilot boundaries prepared.');
  }finally{if(alive.current)setBusy(false);controller.current=null;}
 }
 function lookup(){
  const target=targets.find(t=>t.id===selected);if(!target){setFeedback('Choose an available location or area.');return;}
  try{const ids=resolveMunicipalities(boundaries,target.target);onSelect(ids);const names=municipalities.filter(m=>ids.includes(m.id)).map(m=>m.name);setFeedback((names.length?'Matched: '+names.join(', '):'No match among prepared pilot boundaries.')+' '+(boundaries.length<municipalities.length?'Incomplete pilot coverage. ':'Five pilot municipalities checked; other municipalities are not covered. ')+'Administrative boundaries only.');}catch(e){setFeedback(e instanceof Error?e.message:'Lookup failed.');}
 }
 return <details className="border border-zinc-700 rounded-lg p-2 space-y-2">
 <summary className="min-h-[44px] cursor-pointer font-medium">Find municipalities from map or workspace</summary>
 <p className="text-sm">Prepare public boundaries once, then match locally, even offline. Only the five pilot municipality IDs are requested; your positions and areas stay on this device.</p>
 <p className="text-sm">{loading?'Checking cached boundaries…':boundaries.length+' of 5 pilot boundaries cached'}</p>
 {boundaries.length>0&&<details><summary>Boundary dates and attribution</summary><p>{BOUNDARY_ATTRIBUTION} · <a className="underline" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">Licence</a></p>{municipalities.map(m=>{const b=boundaries.find(b=>b.id===m.id);return <p key={m.id}>{m.name}: {b?'retrieved '+new Date(b.retrievedAt).toLocaleDateString()+(Date.now()-b.retrievedAt>=FRESH_MS||b.retrievedAt>Date.now()?' · review age':''):'not prepared'}</p>;})}</details>}
 <div className="flex flex-wrap gap-2"><button type="button" className={button} disabled={loading||busy} onClick={()=>void prepare()}>Prepare or refresh boundaries</button>{busy&&<button type="button" className={button} onClick={()=>controller.current?.abort()}>Cancel download</button>}</div>
 <label htmlFor="municipality-target">Lookup location or area</label><select id="municipality-target" className="block w-full min-h-[44px] bg-zinc-950 border border-zinc-700 rounded p-2" value={selected} onChange={e=>setSelected(e.target.value)}><option value="centre" disabled={!targets.some(t=>t.id==='centre')}>Current map centre</option>{targets.filter(t=>t.id!=='centre').map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select>
 <button type="button" className={button} disabled={!boundaries.length||loading||busy||!targets.some(t=>t.id===selected)} onClick={lookup}>Find municipalities locally</button>
 {feedback&&<p role="status" className="text-sm break-words">{feedback}</p>}
 </details>;
}
