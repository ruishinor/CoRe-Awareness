import {ServiceAttachmentList} from './ServiceAttachmentList';
import React,{useEffect,useRef,useState} from 'react';
import L from 'leaflet';
import type {GeographicArea,OperationalSector} from '../types/cop';
import {normalizeSectorRing,sectorAreaKm2,toGeoPosition,isMapLatLng,type LatLng} from '../utils/sectorGeoJson';
import {AdaptiveNotes} from './MarkerSelectionSheet';

export type AreaDraft={id:string;name:string;purpose:string;notes:string;color:string;fillOpacity:number;visible:boolean;coordinates:LatLng[];sector:boolean};
type Props={map:L.Map;areas:GeographicArea[];sectors:OperationalSector[];onSave:(draft:AreaDraft)=>boolean;onDelete:(id:string)=>boolean;onRemoveServiceAttachment?:(target:string,id:string)=>boolean;onEditing:(editing:boolean)=>void;onClose?:()=>void};
const button='min-h-[44px] px-2 py-1 border border-zinc-600 bg-zinc-800 rounded text-sm text-zinc-100 disabled:opacity-50';
const field='block w-full min-h-[44px] rounded bg-zinc-950 border border-zinc-600 px-2 py-1 text-base';
const initial=():AreaDraft=>({id:crypto.randomUUID(),name:'',purpose:'',notes:'',color:'#0891b2',fillOpacity:.22,visible:true,coordinates:[],sector:false});
function validate(d:AreaDraft){try{const ring=normalizeSectorRing(d.coordinates.map(toGeoPosition));return {ring,size:sectorAreaKm2(ring),error:''};}catch(e){return {ring:null,size:0,error:e instanceof Error?e.message:'Invalid area'};}}
export function AreaTools({map,areas,sectors,onSave,onDelete,onEditing,onRemoveServiceAttachment}:Props){
 const [open,setOpen]=useState(false),[draft,setDraft]=useState<AreaDraft|null>(null),[selected,setSelected]=useState<number|null>(null),[error,setError]=useState('');
 const layer=useRef<L.LayerGroup|null>(null),preview=useRef<L.LayerGroup|null>(null);
 const editing=Boolean(draft);
 const menu=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(!open||editing)return;const dismiss=(e:Event)=>{if(e.target instanceof Node&&!menu.current?.contains(e.target))setOpen(false);};document.addEventListener('pointerdown',dismiss,true);document.addEventListener('focusin',dismiss);return()=>{document.removeEventListener('pointerdown',dismiss,true);document.removeEventListener('focusin',dismiss);};},[open,editing]);
 useEffect(()=>{onEditing(editing);return()=>onEditing(false);},[editing,onEditing]);
 useEffect(()=>{const g=L.layerGroup().addTo(map),p=L.layerGroup().addTo(map);layer.current=g;preview.current=p;return()=>{g.remove();p.remove();layer.current=null;preview.current=null;};},[map]);
 function begin(d:AreaDraft){setDraft({...d,coordinates:d.coordinates.map(p=>[...p] as LatLng)});setSelected(null);setError('');setOpen(true);if(d.coordinates.length)map.fitBounds(L.latLngBounds(d.coordinates),{padding:[60,60],maxZoom:17,animate:false});}
 function editArea(a:GeographicArea){begin({...a,sector:false});}
 function editSector(s:OperationalSector){begin({id:s.id,name:s.name,purpose:'',notes:s.notes,color:'#eab308',fillOpacity:.22,visible:true,coordinates:s.coordinates,sector:true});}
 useEffect(()=>{
   const group=layer.current;if(!group)return;group.clearLayers();
   for(const a of areas){
     if(!a.visible||a.id===draft?.id)continue;
     const p=L.polygon(a.coordinates,{color:a.color,fillColor:a.color,fillOpacity:a.fillOpacity,weight:2.5,opacity:1,interactive:!editing});
     const label=document.createElement('span');label.textContent=a.name+(a.purpose?' · '+a.purpose:'');p.bindTooltip(label,{sticky:true});
     p.on('click',()=>{if(!editing)editArea(a);});group.addLayer(p);
   }
 },[areas,draft?.id,editing,map]);
 useEffect(()=>{
   const g=preview.current;if(!g)return;g.clearLayers();if(!draft)return;
   const result=validate(draft);
   const color=result.ring?draft.color:'#f87171';
   if(draft.coordinates.length>=3)L.polygon(draft.coordinates,{color,weight:3,dashArray:'6 4',fillOpacity:draft.fillOpacity,interactive:false}).addTo(g);
   else if(draft.coordinates.length>1)L.polyline(draft.coordinates,{color,weight:3,dashArray:'6 4',interactive:false}).addTo(g);
   draft.coordinates.forEach((position,i)=>{
     const icon=L.divIcon({className:'area-vertex',html:'<span style="display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:'+(selected===i?'#0ea5e9':'#111827')+';border:2px solid white;color:white;font-weight:bold">'+(i+1)+'</span>',iconSize:[30,30],iconAnchor:[15,15]});
     const pin=L.marker(position,{icon,draggable:true,keyboard:true,zIndexOffset:1500,autoPan:true});
     pin.on('click',()=>setSelected(i));pin.on('dragend',()=>{const p=map.wrapLatLng(pin.getLatLng());if(!isMapLatLng(p.lat,p.lng)){pin.setLatLng(position);setError('Vertex is outside supported coordinates.');return;}setDraft(current=>current?{...current,coordinates:current.coordinates.map((v,n)=>n===i?[p.lat,p.lng]:v)}:null);setSelected(i);});
     pin.on('add',()=>pin.getElement()?.setAttribute('aria-label','Boundary vertex '+(i+1)));
     g.addLayer(pin);
   });
 },[draft,selected,map]);
 function point(){map.stop();const c=map.wrapLatLng(map.getCenter());if(!isMapLatLng(c.lat,c.lng)){setError('Center the map within supported coordinates.');return null;}return [c.lat,c.lng] as LatLng;}
 function insert(){if(!draft||draft.coordinates.length>=500)return;const p=point();if(!p)return;const index=selected===null?draft.coordinates.length:selected+1;const coords=[...draft.coordinates];coords.splice(index,0,p);setDraft({...draft,coordinates:coords});setSelected(index);setError('');}
 function move(){if(!draft||selected===null)return;const p=point();if(p)setDraft({...draft,coordinates:draft.coordinates.map((v,i)=>i===selected?p:v)});}
 function remove(){if(!draft||selected===null)return;setDraft({...draft,coordinates:draft.coordinates.filter((_,i)=>i!==selected)});setSelected(null);}
 const result=draft?validate(draft):null;
 function save(){if(!draft||!result?.ring||!draft.name.trim())return;try{if(onSave({...draft,name:draft.name.trim(),coordinates:result.ring})){setDraft(null);setSelected(null);setError('');setOpen(false);}}catch(e){setError(e instanceof Error?e.message:'Not saved');}}
 return <div ref={menu} className="relative" onKeyDown={e=>{if(e.key==='Escape'&&open&&!editing){e.stopPropagation();setOpen(false);menu.current?.querySelector('button')?.focus();}}}>
 {!editing&&<button type="button" className={button+' shadow-lg'} onClick={()=>setOpen(v=>!v)} aria-expanded={open}>Areas</button>}
 {open&&!draft&&<div data-map-overlay="areas" className="absolute z-10 right-0 top-full w-[min(300px,80vw)] max-h-[min(55dvh,calc(100dvh-12rem))] overflow-auto bg-zinc-950 border border-zinc-600 rounded-lg p-2 space-y-2 shadow-xl" aria-label="Manage areas">
 <div className="flex items-center justify-between"><strong>Areas and boundaries</strong><button className={button} onClick={()=>setOpen(false)}>Close</button></div>
 <button className={button+' w-full'} onClick={()=>begin(initial())}>Create area</button>
 {areas.map(a=><div key={a.id} className="border border-zinc-700 rounded p-2 space-y-1"><strong className="break-words">{a.name}</strong><p className="text-xs">{a.areaKm2.toFixed(3)} km² · {a.purpose||'General area'}</p>
 <ServiceAttachmentList items={a.serviceAttachments} onRemove={onRemoveServiceAttachment?id=>onRemoveServiceAttachment('area:'+a.id,id):undefined}/>
 <label className="flex items-center gap-2 min-h-[44px]"><input type="checkbox" checked={a.visible} onChange={e=>onSave({...a,sector:false,visible:e.target.checked})}/>Show area</label>
 <label className="block text-sm">Fill opacity {Math.round(a.fillOpacity*100)}%<input type="range" className="block w-full min-h-[44px]" min={0} max={100} value={Math.round(a.fillOpacity*100)} onChange={e=>onSave({...a,sector:false,fillOpacity:Number(e.target.value)/100})}/></label>
 <div className="flex flex-wrap gap-1"><button className={button} onClick={()=>editArea(a)}>Edit {a.name}</button><button className={button} onClick={()=>map.fitBounds(L.latLngBounds(a.coordinates),{padding:[50,50],maxZoom:17,animate:false})}>Fit area</button><button className={button+' text-red-200'} onClick={()=>onDelete(a.id)}>Delete area</button></div></div>)}
 {sectors.length>0&&<><h3 className="font-semibold">Operational sectors</h3>{sectors.map(s=><button key={s.id} className={button+' w-full text-left'} onClick={()=>editSector(s)}>Edit boundary: {s.name}</button>)}</>}
 </div>}
 {draft&&<div data-map-overlay="area-editor" className="fixed inset-x-2 bottom-2 sm:left-auto sm:right-3 sm:w-96 z-[1100] max-h-[44dvh] flex flex-col bg-zinc-950 border border-zinc-600 rounded-lg shadow-xl text-sm" aria-label="Edit area boundary">
 <header className="flex justify-between items-center p-2 shrink-0"><strong>{draft.sector?'Edit sector boundary':'Edit geographical area'}</strong><button className={button} onClick={()=>{setDraft(null);setSelected(null);setError('');setOpen(false);}}>Cancel</button></header>
 <div className="overflow-y-auto min-h-0 px-2 pb-2 space-y-2">
 <p>Pan the map to the center pin, then add a vertex. Drag numbered vertices to move them.</p>
 <label className="block">Area name<input className={field} value={draft.name} maxLength={256} onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
 <div className="flex flex-wrap gap-1"><button className={button} onClick={insert} disabled={draft.coordinates.length>=500}>Add vertex at center</button><button className={button} disabled={selected===null} onClick={move}>Move selected to center</button><button className={button} disabled={selected===null} onClick={remove}>Remove selected vertex</button></div>
 <label className="block">Selected vertex<select className={field} value={selected??''} onChange={e=>setSelected(e.target.value===''?null:Number(e.target.value))}><option value="">None</option>{draft.coordinates.map((_,i)=><option key={i} value={i}>Vertex {i+1}</option>)}</select></label>
 <p role="status">{draft.coordinates.length} vertices · {result?.ring?result.size.toFixed(3)+' km²':result?.error}</p>
 {!draft.sector&&<details><summary className="min-h-[44px] cursor-pointer py-2">Purpose, color, visibility and notes</summary>
 <label className="block">Purpose<input className={field} value={draft.purpose} maxLength={256} onChange={e=>setDraft({...draft,purpose:e.target.value})}/></label>
 <label className="block">Area color<input type="color" className="block w-full min-h-[44px]" value={draft.color} onChange={e=>setDraft({...draft,color:e.target.value})}/></label>
 <label className="block">Fill opacity {Math.round(draft.fillOpacity*100)}%<input type="range" min={0} max={100} className="block w-full min-h-[44px]" value={Math.round(draft.fillOpacity*100)} onChange={e=>setDraft({...draft,fillOpacity:Number(e.target.value)/100})}/></label>
 <label className="flex gap-2 items-center min-h-[44px]"><input type="checkbox" checked={draft.visible} onChange={e=>setDraft({...draft,visible:e.target.checked})}/>Show area</label>
 <label htmlFor="area-notes">Area notes</label><AdaptiveNotes id="area-notes" value={draft.notes} onChange={notes=>setDraft({...draft,notes})}/></details>}
 {draft.sector&&<p className="text-amber-200">Changing the boundary resets the sector to Not checked.</p>}
 {error&&<p role="alert" className="text-amber-200">{error}</p>}
 </div>
 <div className="p-2 border-t border-zinc-700 shrink-0"><button className={button+' bg-sky-800 w-full'} disabled={!result?.ring||!draft.name.trim()} onClick={save}>Save boundary</button></div>
 </div>}
 </div>;
}
