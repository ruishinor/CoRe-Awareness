import {ServiceAttachmentList} from './ServiceAttachmentList';
import {publicServiceReference} from '../domain/serviceAwareness';
import {AdaptiveNotes,MarkerAttributes,normalizedAttributes,quickPresets} from './MarkerSelectionSheet';
import React,{useState} from 'react';
import {composeNotes,type MapMarker,type PeerLocation,type OperationalSector,type MarkerType,type MarkerDetails,type Contact} from '../types/cop';
import {formatCoordinates} from '../utils/geoUtils';
import {freshness,isObservation,markerLabels,sectorLabels} from '../domain/fieldWorkflow';

type Props={demo:boolean;now:number;markers:MapMarker[];sectors:OperationalSector[];peers:PeerLocation[];selected:MapMarker|null;onSelect:(id:string|null)=>void;onSector:(sector:OperationalSector)=>void;onClose:()=>void;onEdit:(id:string,type:MarkerType,remarks:string,resolved:boolean,details:MarkerDetails)=>boolean;onRemoveServiceAttachment?:(target:string,id:string)=>boolean;contacts:Contact[];onSaveContact:(c:Contact)=>boolean;onDeleteContact:(id:string)=>boolean;onDelete:(id:string)=>void;onRecover:()=>boolean;canRecover:boolean;onMeasure:(marker:MapMarker)=>void;onCenterMarker:(marker:MapMarker)=>void;onHandover:()=>void;onOpenPortable:()=>void;onDeveloper:()=>void;onAlarm:()=>void;alarm:boolean};
const button='min-h-[44px] rounded-lg border border-zinc-600 bg-zinc-800 px-3 py-2 text-sm text-zinc-100 hover:bg-zinc-700';
function MarkerEditor({marker,p}:{marker:MapMarker;p:Props}){
 const [type,setType]=useState(marker.type),[remarks,setRemarks]=useState(marker.freeNotes??marker.remarks),[resolved,setResolved]=useState(Boolean(marker.resolvedAt));
 const [attributes,setAttributes]=useState<MarkerDetails>({supportingPurposes:marker.supportingPurposes,contactIds:marker.contactIds,priority:marker.priority,savedName:marker.savedName,address:marker.address,referenceState:marker.referenceState});
 const [suggestions,setSuggestions]=useState(marker.noteSuggestions??[]);
 const summary=composeNotes(suggestions,remarks);
 return <section className="space-y-3">
 <button className={button} onClick={()=>p.onSelect(null)}>Back to field list</button>
 <h2 className="text-xl font-semibold">{marker.savedName?marker.savedName+' · ':''}{markerLabels[marker.type]}</h2>
 {marker.supportingPurposes?.length?<p>Also: {marker.supportingPurposes.map(t=>markerLabels[t]).join(', ')}</p>:null}
 {marker.referenceState&&<p>{marker.referenceState==='planned'?'Planned reference':'Historical · manually recorded'}</p>}
 {marker.address&&<p>{marker.address}</p>}
 {marker.contactIds?.map(id=>{const c=p.contacts.find(v=>v.id===id);return c?<ContactDetails key={id} contact={c}/>:<p key={id}>Contact removed</p>;})}
 <p>{freshness(marker.observation,p.now,p.demo)}</p>
 <p>{formatCoordinates(marker.latitude,marker.longitude)}</p>
 <p>Source: {marker.observation?.source??'fictional'} · {marker.observation?.creator??marker.createdBy}</p>
 {publicServiceReference(marker.observation?.reference)&&<p>Manually incorporated service information; location and service status are not verified. The reference may be a public directory rather than the exact report. <a className="underline" href={publicServiceReference(marker.observation?.reference)} target="_blank" rel="noopener noreferrer">Open source reference</a></p>}
 <ServiceAttachmentList items={marker.serviceAttachments} onRemove={!p.demo&&p.onRemoveServiceAttachment?id=>p.onRemoveServiceAttachment!('marker:'+marker.id,id):undefined}/>
 <p>{marker.resolvedAt?'Resolved locally':'Open record'} · {p.demo?'Read only':'No shared acknowledgement'}</p>
 {p.demo?<p className="whitespace-pre-wrap break-words">{marker.remarks}</p>:<form className="space-y-3" onSubmit={e=>{e.preventDefault();if(summary.length<=2000&&p.onEdit(marker.id,type,summary,resolved,{...normalizedAttributes(type,attributes),noteSuggestions:suggestions,freeNotes:remarks.trim()}))p.onSelect(null);}}>
 <label className="block">Category<select className={'block w-full mt-1 '+button} value={type} onChange={e=>setType(e.target.value as MarkerType)}>{Object.entries(markerLabels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
 <div><label htmlFor="edit-marker-notes" className="block mb-1">Notes</label><AdaptiveNotes id="edit-marker-notes" value={remarks} onChange={setRemarks}/></div>
 <div className="flex flex-wrap gap-1">{Array.from(new Set([...suggestions,...quickPresets[type]])).map(s=><button key={s} className={button} type="button" aria-pressed={suggestions.includes(s)} onClick={()=>setSuggestions(v=>v.includes(s)?v.filter(x=>x!==s):[...v,s])}>{suggestions.includes(s)?'✓ ':'+ '}{s}</button>)}</div>
 <MarkerAttributes type={type} value={attributes} onChange={setAttributes} contacts={p.contacts}/>
 <label className="flex items-center gap-3 min-h-[44px]"><input type="checkbox" className="w-5 h-5" checked={resolved} onChange={e=>setResolved(e.target.checked)}/> Mark resolved locally</label>
 <p className="text-sm text-zinc-300">Editing a record does not refresh its observation time or verify it.</p>
 <button className={button} type="submit" disabled={summary.length>2000}>Save local changes</button>
 </form>}
 <div className="flex flex-wrap gap-2"><button className={button} onClick={()=>p.onCenterMarker(marker)}>Show on map</button><button className={button} onClick={()=>p.onMeasure(marker)}>Measure direct line</button>{!p.demo&&<button className={button+' text-red-200'} onClick={()=>p.onDelete(marker.id)}>Delete record</button>}</div>
 </section>;
}
function ContactDetails({contact:c}:{contact:Contact}){
 const phone=c.phone.trim(),email=c.email.trim();
 return <details className="border border-zinc-700 rounded p-2"><summary className="min-h-[44px] flex items-center cursor-pointer">{c.name}{c.role?' · '+c.role:''}</summary>
 {phone&&<p>{/^\+?[0-9 ()-]{3,40}$/.test(phone)?<a className="underline" href={'tel:'+phone.replace(/[ ()-]/g,'')}>{phone}</a>:phone}</p>}
 {email&&<p>{/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(email)?<a className="underline" href={'mailto:'+encodeURIComponent(email)}>{email}</a>:email}</p>}
 <p className="whitespace-pre-wrap break-words">{c.notes}</p></details>;
}
function Directory({p}:{p:Props}){
 const [query,setQuery]=useState(''),[draft,setDraft]=useState<Contact|null>(null);
 const q=query.trim().toLowerCase();
 const field=(key:'name'|'role'|'phone'|'email',label:string)=>draft&&<label className="block">{label}<input className="block w-full min-h-[44px] bg-zinc-950 border border-zinc-700 rounded p-2" value={draft[key]} maxLength={key==='name'?256:500} required={key==='name'} onChange={e=>setDraft({...draft,[key]:e.target.value})}/></label>;
 return <section className="space-y-2"><h2 className="font-semibold">Saved contacts and locations</h2>
 <label className="block">Search directory<input className="block w-full min-h-[44px] bg-zinc-950 border border-zinc-700 rounded p-2" value={query} onChange={e=>setQuery(e.target.value)}/></label>
 {p.markers.filter(m=>m.savedName&&[m.savedName,m.address,markerLabels[m.type]].some(v=>v?.toLowerCase().includes(q))).map(m=><button key={m.id} className={button+' w-full text-left'} onClick={()=>p.onSelect(m.id)}>{m.savedName} · {markerLabels[m.type]}{m.referenceState?' · '+m.referenceState:''}</button>)}
 {!p.demo&&<><button className={button} onClick={()=>setDraft({id:crypto.randomUUID(),name:'',role:'',phone:'',email:'',notes:''})}>Add contact</button>
 {draft&&<form className="space-y-2 border border-zinc-700 rounded p-2" onSubmit={e=>{e.preventDefault();if(draft.name.trim()&&p.onSaveContact({...draft,name:draft.name.trim()}))setDraft(null);}}>
 {field('name','Contact name')}{field('role','Role or function')}{field('phone','Telephone')}{field('email','Email')}
 <label htmlFor="contact-notes">Contact notes</label><AdaptiveNotes id="contact-notes" value={draft.notes} onChange={notes=>setDraft({...draft,notes})}/>
 <div className="flex gap-2"><button className={button} type="submit">Save contact</button><button className={button} type="button" onClick={()=>setDraft(null)}>Cancel contact edit</button></div>
 </form>}
 {p.contacts.filter(c=>[c.name,c.role,c.phone,c.email].some(v=>v.toLowerCase().includes(q))).map(c=><div key={c.id} className="space-y-1"><ContactDetails contact={c}/><button className={button} onClick={()=>setDraft({...c})}>Edit {c.name}</button> <button className={button} onClick={()=>p.onDeleteContact(c.id)}>Delete {c.name}</button></div>)}</>}
 </section>;
}
export function FieldPanel(p:Props){
 const [filter,setFilter]=useState('');
 const matches=(m:MapMarker)=>[markerLabels[m.type],...(m.supportingPurposes??[]).map(t=>markerLabels[t]),m.remarks,m.savedName??'',m.address??''].some(v=>v.toLowerCase().includes(filter.trim().toLowerCase()));
 const items=(list:MapMarker[])=>list.filter(matches).length?list.filter(matches).map(m=><li key={m.id}><button className={button+' w-full text-left'} onClick={()=>p.onSelect(m.id)}><strong>{m.savedName?m.savedName+' · ':''}{markerLabels[m.type]}{m.resolvedAt?' · Resolved':''}</strong><span className="block break-words">{m.remarks||'No notes'}</span><span className="block text-sm text-zinc-300">{freshness(m.observation,p.now,p.demo)}</span></button></li>):<li>No records.</li>;
 return <div className="fixed inset-0 flex items-end sm:items-center justify-center bg-black/60 sm:p-4"><div className="w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-zinc-700 bg-zinc-900 p-4 text-base text-zinc-100 space-y-4">
 <header className="flex items-center justify-between gap-3"><h1 className="text-lg font-semibold">Field overview</h1><button className={button} onClick={p.onClose}>Close</button></header>
 <p className="text-sm text-amber-100">{p.demo?'Fictional exercise · read only':'Local workspace · one device · nothing sent'}</p>
 {p.selected?<MarkerEditor key={p.selected.id} marker={p.selected} p={p}/>:<>
 <label className="block">Search markers<input className="block w-full min-h-[44px] bg-zinc-950 border border-zinc-700 rounded p-2" value={filter} onChange={e=>setFilter(e.target.value)}/></label>
 <section><h2 className="font-semibold mb-2">Resources</h2><ul className="space-y-2">{items(p.markers.filter(m=>!isObservation(m)))}</ul></section>
 <section><h2 className="font-semibold mb-2">Observations</h2><ul className="space-y-2">{items(p.markers.filter(isObservation))}</ul></section>
 <section><h2 className="font-semibold mb-2">Sectors</h2><ul className="space-y-2">{p.sectors.length?p.sectors.map(s=><li key={s.id}><button className={button+' w-full text-left'} onClick={()=>p.onSector(s)}>{s.name} · {sectorLabels[s.status]}<span className="block text-sm text-zinc-300">{freshness(s.observation,p.now,p.demo)}</span></button></li>):<li>No sectors. Import a boundary using Map files.</li>}</ul></section>
 <Directory p={p}/>
 <section><h2 className="font-semibold mb-2">Teams</h2>{p.demo?<ul>{p.peers.map(t=><li key={t.uid}>{t.callsign} · {t.role} · fictional</li>)}</ul>:<><p>No connected teams. Sector assignments are local records, not live team tracking.</p><ul>{[...new Set(p.sectors.map(s=>s.assignedTeam).filter(Boolean))].map(t=><li key={t}>{t} · assigned locally</li>)}</ul></>}</section>
 {!p.demo&&<section className="space-y-2"><h2 className="font-semibold">Handover and recovery</h2><p>Export a dated snapshot and transfer it through an agreed channel. Receipt is not confirmed by this app.</p><button className={button} onClick={p.onOpenPortable}>Share selected records or view</button> <button className={button} onClick={p.onHandover}>Export local handover</button>{p.canRecover&&<button className={button+' ml-2'} onClick={p.onRecover}>Restore last deleted record</button>}</section>}
 <details><summary className="min-h-[44px] py-2 cursor-pointer">How to use and limitations</summary><p>Pan the map, select Add marker, choose the pin location and save a record. Open any record from the map or this list. Review observations older than 30 minutes; this is a pilot convention, not a safety guarantee. Online tiles need a connection. Map files can prepare the bounded offline pilot and show application readiness; local coverage is not complete. No shared communications, emergency dispatch or route guidance in this workspace.</p></details>
 <details><summary className="min-h-[44px] py-2 cursor-pointer">Developer and demonstration tools</summary><div className="flex flex-wrap gap-2"><button className={button} onClick={p.onDeveloper}>Android source</button>{import.meta.env.PROD&&<a className={button} href="/third-party-notices.txt" target="_blank" rel="noreferrer">Browser notices</a>}<button className={button} onClick={p.onAlarm}>{p.alarm?'Stop local alarm':'Test local alarm'}</button></div><p className="text-sm">Sound only; no transmission.</p></details>
 </>}
 </div></div>;
}
