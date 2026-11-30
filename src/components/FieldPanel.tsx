import {AdaptiveNotes} from './MarkerSelectionSheet';
import React,{useState} from 'react';
import type {MapMarker,PeerLocation,OperationalSector,MarkerType} from '../types/cop';
import {formatCoordinates} from '../utils/geoUtils';
import {freshness,isObservation,markerLabels,sectorLabels} from '../domain/fieldWorkflow';

type Props={demo:boolean;now:number;markers:MapMarker[];sectors:OperationalSector[];peers:PeerLocation[];selected:MapMarker|null;onSelect:(id:string|null)=>void;onSector:(sector:OperationalSector)=>void;onClose:()=>void;onEdit:(id:string,type:MarkerType,remarks:string,resolved:boolean)=>boolean;onDelete:(id:string)=>void;onRecover:()=>boolean;canRecover:boolean;onMeasure:(marker:MapMarker)=>void;onHandover:()=>void;onDeveloper:()=>void;onAlarm:()=>void;alarm:boolean};
const button='min-h-[44px] rounded-lg border border-zinc-600 bg-zinc-800 px-3 py-2 text-sm text-zinc-100 hover:bg-zinc-700';
function MarkerEditor({marker,p}:{marker:MapMarker;p:Props}){
 const [type,setType]=useState(marker.type),[remarks,setRemarks]=useState(marker.remarks),[resolved,setResolved]=useState(Boolean(marker.resolvedAt));
 return <section className="space-y-3">
 <button className={button} onClick={()=>p.onSelect(null)}>Back to field list</button>
 <h2 className="text-xl font-semibold">{markerLabels[marker.type]}</h2>
 <p>{freshness(marker.observation,p.now,p.demo)}</p>
 <p>{formatCoordinates(marker.latitude,marker.longitude)}</p>
 <p>Source: {marker.observation?.source??'fictional'} · {marker.observation?.creator??marker.createdBy}</p>
 <p>{marker.resolvedAt?'Resolved locally':'Open record'} · {p.demo?'Read only':'No shared acknowledgement'}</p>
 {p.demo?<p className="whitespace-pre-wrap break-words">{marker.remarks}</p>:<form className="space-y-3" onSubmit={e=>{e.preventDefault();if(p.onEdit(marker.id,type,remarks.trim(),resolved))p.onSelect(null);}}>
 <label className="block">Category<select className={'block w-full mt-1 '+button} value={type} onChange={e=>setType(e.target.value as MarkerType)}>{Object.entries(markerLabels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
 <div><label htmlFor="edit-marker-notes" className="block mb-1">Notes</label><AdaptiveNotes id="edit-marker-notes" value={remarks} onChange={setRemarks}/></div>
 <label className="flex items-center gap-3 min-h-[44px]"><input type="checkbox" className="w-5 h-5" checked={resolved} onChange={e=>setResolved(e.target.checked)}/> Mark resolved locally</label>
 <p className="text-sm text-zinc-300">Editing a record does not refresh its observation time or verify it.</p>
 <button className={button} type="submit">Save local changes</button>
 </form>}
 <div className="flex flex-wrap gap-2"><button className={button} onClick={()=>p.onMeasure(marker)}>Measure direct line</button>{!p.demo&&<button className={button+' text-red-200'} onClick={()=>p.onDelete(marker.id)}>Delete record</button>}</div>
 </section>;
}
export function FieldPanel(p:Props){
 const items=(list:MapMarker[])=>list.length?list.map(m=><li key={m.id}><button className={button+' w-full text-left'} onClick={()=>p.onSelect(m.id)}><strong>{markerLabels[m.type]}{m.resolvedAt?' · Resolved':''}</strong><span className="block break-words">{m.remarks||'No notes'}</span><span className="block text-sm text-zinc-300">{freshness(m.observation,p.now,p.demo)}</span></button></li>):<li>No records.</li>;
 return <div className="fixed inset-0 flex items-end sm:items-center justify-center bg-black/60 sm:p-4"><div className="w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-zinc-700 bg-zinc-900 p-4 text-base text-zinc-100 space-y-4">
 <header className="flex items-center justify-between gap-3"><h1 className="text-lg font-semibold">Field overview</h1><button className={button} onClick={p.onClose}>Close</button></header>
 <p className="text-sm text-amber-100">{p.demo?'Fictional exercise · read only':'Local workspace · one device · nothing sent'}</p>
 {p.selected?<MarkerEditor key={p.selected.id} marker={p.selected} p={p}/>:<>
 <section><h2 className="font-semibold mb-2">Resources</h2><ul className="space-y-2">{items(p.markers.filter(m=>!isObservation(m)))}</ul></section>
 <section><h2 className="font-semibold mb-2">Observations</h2><ul className="space-y-2">{items(p.markers.filter(isObservation))}</ul></section>
 <section><h2 className="font-semibold mb-2">Sectors</h2><ul className="space-y-2">{p.sectors.length?p.sectors.map(s=><li key={s.id}><button className={button+' w-full text-left'} onClick={()=>p.onSector(s)}>{s.name} · {sectorLabels[s.status]}<span className="block text-sm text-zinc-300">{freshness(s.observation,p.now,p.demo)}</span></button></li>):<li>No sectors. Import a boundary using Map files.</li>}</ul></section>
 <section><h2 className="font-semibold mb-2">Teams</h2>{p.demo?<ul>{p.peers.map(t=><li key={t.uid}>{t.callsign} · {t.role} · fictional</li>)}</ul>:<><p>No connected teams. Sector assignments are local records, not live team tracking.</p><ul>{[...new Set(p.sectors.map(s=>s.assignedTeam).filter(Boolean))].map(t=><li key={t}>{t} · assigned locally</li>)}</ul></>}</section>
 {!p.demo&&<section className="space-y-2"><h2 className="font-semibold">Handover and recovery</h2><p>Export a dated snapshot and transfer it through an agreed channel. Receipt is not confirmed by this app.</p><button className={button} onClick={p.onHandover}>Export local handover</button>{p.canRecover&&<button className={button+' ml-2'} onClick={p.onRecover}>Restore last deleted record</button>}</section>}
 <details><summary className="min-h-[44px] py-2 cursor-pointer">How to use and limitations</summary><p>Pan the map, select Add marker, choose the pin location and save a record. Open any record from the map or this list. Review observations older than 30 minutes; this is a pilot convention, not a safety guarantee. Online tiles need a connection. Map files can prepare the bounded offline pilot and show application readiness; local coverage is not complete. No shared communications, emergency dispatch or route guidance in this workspace.</p></details>
 <details><summary className="min-h-[44px] py-2 cursor-pointer">Developer and demonstration tools</summary><div className="flex flex-wrap gap-2"><button className={button} onClick={p.onDeveloper}>Android source</button>{import.meta.env.PROD&&<a className={button} href="/third-party-notices.txt" target="_blank" rel="noreferrer">Browser notices</a>}<button className={button} onClick={p.onAlarm}>{p.alarm?'Stop local alarm':'Test local alarm'}</button></div><p className="text-sm">Sound only; no transmission.</p></details>
 </>}
 </div></div>;
}
