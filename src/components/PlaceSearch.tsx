import React,{useEffect,useRef,useState} from 'react';
import type {MapMarker} from '../types/cop';
import {remoteSearch,savedSearch,type SearchResult,type SearchKind} from '../domain/placeSearch';
const button='min-h-[44px] rounded border border-zinc-600 px-2 text-sm bg-zinc-800 text-zinc-100';
export function PlaceSearch({markers,offline,onCenter,onCreate,onOpen}:{markers:MapMarker[];offline:boolean;onCenter:(r:SearchResult)=>void;onCreate:(r:SearchResult)=>void;onOpen:(id:string)=>void}){
 const [query,setQuery]=useState(''),[kind,setKind]=useState<SearchKind>('address'),[open,setOpen]=useState(false),[remote,setRemote]=useState<SearchResult[]>([]),[selected,setSelected]=useState<SearchResult|null>(null),[status,setStatus]=useState('');
 const root=useRef<HTMLDivElement>(null);
 const abort=useRef<AbortController|null>(null),lastRequest=useRef(0),[online,setOnline]=useState(navigator.onLine);
 // External typeahead is gated pending provider-specific request limits; local typeahead is always available.
 const typeaheadAvailable=import.meta.env.VITE_CA_KARTVERKET_TYPEAHEAD==='true';
 const [typeahead,setTypeahead]=useState(false);
 const allowed=online&&!offline;
 const local=savedSearch(markers,query);
 const close=()=>{abort.current?.abort();setOpen(false);setSelected(null);setRemote([]);setStatus('');};
 useEffect(()=>{if(!open)return;const dismiss=(e:Event)=>{if(e.target instanceof Node&&!root.current?.contains(e.target))close();};document.addEventListener('pointerdown',dismiss,true);document.addEventListener('focusin',dismiss);return()=>{document.removeEventListener('pointerdown',dismiss,true);document.removeEventListener('focusin',dismiss);};},[open]);
 useEffect(()=>{const update=()=>setOnline(navigator.onLine);window.addEventListener('online',update);window.addEventListener('offline',update);return()=>{window.removeEventListener('online',update);window.removeEventListener('offline',update);abort.current?.abort();};},[]);
 useEffect(()=>{abort.current?.abort();setRemote([]);setStatus('');setSelected(null);},[query,kind,allowed]);
 async function search(){
   if(!allowed||query.trim().length<3||query.trim().length>120)return;
   if(Date.now()-lastRequest.current<1000){setStatus('Please wait before searching again.');return;}
   abort.current?.abort();const controller=new AbortController();abort.current=controller;lastRequest.current=Date.now();setStatus('Searching…');setRemote([]);
   const timeout=window.setTimeout(()=>controller.abort('timeout'),8000);
   try{const results=await remoteSearch(kind,query,controller.signal);if(!controller.signal.aborted){setRemote(results);setStatus(results.length?'':'No matching results.');}}catch(e){if(controller.signal.reason==='timeout')setStatus('Search timed out.');else if(!controller.signal.aborted){setStatus(e instanceof Error?e.message:'Search unavailable.');setTypeahead(false);}}finally{clearTimeout(timeout);}
 }
 useEffect(()=>{if(!typeaheadAvailable||!typeahead||!open||!allowed||query.trim().length<3)return;const timer=window.setTimeout(()=>void search(),1000);return()=>clearTimeout(timer);},[query,kind,open,allowed,typeahead,typeaheadAvailable]);
 function choose(r:SearchResult){onCenter(r);setSelected(r);setRemote([]);setStatus('');}
 return <div ref={root} className="map-workspace-search relative z-30 shrink-0 bg-zinc-950 px-3 py-1 border-b border-zinc-700" onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();close();}}}>
 <div className="flex gap-1"><input aria-label="Search address or saved place" placeholder="Search address or place" value={query} maxLength={120} className="w-full min-w-0 min-h-[44px] bg-zinc-900 rounded border border-zinc-700 px-3 text-base" onFocus={()=>setOpen(true)} onChange={e=>{setQuery(e.target.value);setOpen(true);}} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();if(local.length===1&&!allowed)choose(local[0]);else void search();}}}/>{open&&<button className={button} onClick={close}>Close search</button>}</div>
 {open&&<div data-map-overlay="search" className="absolute top-full inset-x-2 max-h-[55dvh] overflow-auto bg-zinc-950 border border-zinc-700 rounded-lg p-2 space-y-2 shadow-xl">
 {selected?<div className="space-y-2"><strong>{selected.label}</strong><p className="text-sm">{selected.detail} · {selected.lat.toFixed(5)}, {selected.lng.toFixed(5)}</p>{selected.source==='Kartverket'?<button className={button} onClick={()=>{onCreate(selected);close();}}>Create marker here</button>:<button className={button} onClick={()=>{if(selected.markerId)onOpen(selected.markerId);close();}}>Open saved record</button>}<button className={button} onClick={()=>setSelected(null)}>Back to results</button></div>:<>
 {local.map(r=><button key={r.id} className={button+' w-full text-left'} onClick={()=>choose(r)}>{r.label}<span className="block text-xs text-zinc-400">{r.detail} · Saved locally</span></button>)}
 <div className="flex flex-wrap gap-2"><label className="sr-only" htmlFor="place-search-kind">Search type</label><select id="place-search-kind" className={button} value={kind} onChange={e=>setKind(e.target.value as SearchKind)}><option value="address">Norwegian address</option><option value="place">Norwegian place name</option></select><button className={button} disabled={!allowed||query.trim().length<3} onClick={()=>void search()}>Search online</button></div>
 {typeaheadAvailable&&<label className="flex gap-2 min-h-[44px] items-center"><input type="checkbox" checked={typeahead} onChange={e=>setTypeahead(e.target.checked)}/>Online suggestions as you type</label>}
 <p className="text-xs text-zinc-300">{allowed?'Online search sends the typed query to Kartverket. Do not enter sensitive operational details.':offline?'Online search is disabled while using the local map. Saved places remain searchable.':'Online search unavailable. Saved places remain searchable.'}</p>
 {status&&<p role="status">{status}</p>}
 {remote.map(r=><button key={r.id} className={button+' w-full text-left'} onClick={()=>choose(r)}>{r.label}<span className="block text-xs text-zinc-400">{r.detail} · {r.lat.toFixed(4)}, {r.lng.toFixed(4)}</span></button>)}
 </>}
 <p className="text-xs"><a className="underline" href="https://www.kartverket.no/" target="_blank" rel="noreferrer">© Kartverket</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer" className="underline">CC BY 4.0</a></p>
 </div>}
 </div>;
}
