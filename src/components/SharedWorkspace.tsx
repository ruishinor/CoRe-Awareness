import React,{useEffect,useState,useRef,useMemo,useCallback} from 'react';
import {TacticalMap} from './TacticalMap';
import {useOffline} from '../domain/useOffline';
import {OfflineCoveragePanel} from './OfflineCoveragePanel';
import {unavailable,observation} from '../domain/workspace';
import type {MapMarker,MarkerType,OperationalSector,ChatMessage} from '../types/cop';

type Actor={id:string;name:string};
type Role='coordinator'|'participant';
type Session={id:string;title:string;revision:number;role?:Role};
type SharedObject={id:string;kind:'marker'|'sector'|'message';actor:string;revision:number;observedAt:number|null;receivedAt:number;data:MapMarker|OperationalSector|ChatMessage};
type SharedLocation={actor:string;name:string;lat:number;lng:number;accuracy:number;observedAt:number;receivedAt:number};
type Snapshot={session:Session;actor:Actor;role:Role;objects:SharedObject[];members:(Actor&{role:Role})[];locations:SharedLocation[];locationVersion:number;events?:{revision:number;actor:string;kind:string;objectId:string;operation:string;receivedAt:number}[]};
type Command={commandId:string;objectId:string;expectedRevision:number;kind:SharedObject['kind'];operation:'create'|'update'|'delete';observedAt:number|null;payload:unknown};
class ApiError extends Error{constructor(public status:number,message:string){super(message);}}
const errorText=(e:unknown)=>e instanceof Error?e.message:'Unexpected error';
async function api<T>(path:string,method='GET',payload?:unknown,signal?:AbortSignal):Promise<T>{
  const res=await fetch('/api/shared'+path,{method,credentials:'same-origin',cache:'no-store',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(10000)]):AbortSignal.timeout(10000),...(payload===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})});
  let data:unknown;try{data=await res.json();}catch{throw new Error('Shared service response unavailable');}
  if(!res.ok)throw new ApiError(res.status,typeof (data as {error?:unknown})?.error==='string'?(data as {error:string}).error:'Request rejected');
  return data as T;
}
const input='w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm';
const button='rounded border border-zinc-600 bg-zinc-800 px-3 py-2 text-sm disabled:opacity-40';
const primary=button+' bg-sky-800';
const markerTypes:MarkerType[]=['HAZARD','VICTIM','STAGING_AREA','MEDICAL','WATER','SUPPLY','RALLY'];
const noop=()=>{};
const date=(n:number|null)=>n===null?'Unknown':new Date(n).toLocaleString();

export function SharedWorkspace(){
  const [enabled,setEnabled]=useState<boolean|null>(null),[actor,setActor]=useState<Actor|null>(null),[sessions,setSessions]=useState<Session[]>([]),[selected,setSelected]=useState<string|null>(null);
  const [name,setName]=useState(''),[password,setPassword]=useState(''),[key,setKey]=useState(''),[enroll,setEnroll]=useState(false),[title,setTitle]=useState(''),[invite,setInvite]=useState('');
  const [busy,setBusy]=useState(false),[status,setStatus]=useState('');
  const refresh=async()=>{const v=await api<{actor:Actor;sessions:Session[]}>('/sessions');setActor(v.actor);setSessions(v.sessions);};
  useEffect(()=>{let active=true;(async()=>{try{const c=await api<{enabled:boolean;pilot:boolean}>('/config');if(!active)return;setEnabled(c.enabled&&c.pilot);if(c.enabled&&c.pilot)await refresh();}catch(e){if(!active)return;if(!(e instanceof ApiError&&e.status===401))setEnabled(false);}})();return()=>{active=false;};},[]);
  async function action(fn:()=>Promise<void>){if(busy)return;setBusy(true);setStatus('');try{await fn();}catch(e){setStatus(errorText(e));}finally{setBusy(false);}}
  if(enabled!==true)return <main className="min-h-screen bg-zinc-950 text-zinc-100 p-6"><h1 className="text-xl font-semibold">Shared sessions</h1><p className="my-4">{enabled===null?'Checking pilot service…':'Shared sessions are disabled or unavailable.'}</p><a className="underline" href="/">Return to local workspace</a></main>;
  if(selected&&actor)return <SessionView key={actor.id+selected} actor={actor} id={selected} onExit={()=>{setSelected(null);void refresh().catch(e=>{if(e instanceof ApiError&&e.status===401)setActor(null);else setStatus(errorText(e));});}}/>;
  return <main className="min-h-screen bg-zinc-950 text-zinc-100 p-6"><div className="max-w-xl mx-auto space-y-4">
    <a href="/" className="underline text-sm">Local workspace</a><h1 className="text-2xl font-semibold">Shared-session pilot</h1>
    <p className="text-amber-300 text-sm">Loopback only. Synthetic data only. Not an operational coordination service.</p>
    {status&&<p role="status" className="text-amber-300">{status}</p>}
    {!actor?<form className="space-y-3" onSubmit={e=>{e.preventDefault();void action(async()=>{await api(enroll?'/enroll':'/login','POST',enroll?{name,password,enrollmentKey:key}:{name,password});setPassword('');setKey('');await refresh();});}}>
      <label className="block">Account name<input className={input} value={name} onChange={e=>setName(e.target.value)} autoComplete="username" required/></label>
      <label className="block">Password<input className={input} type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete={enroll?'new-password':'current-password'} required/></label>
      {enroll&&<label className="block">Pilot enrollment key<input className={input} type="password" value={key} onChange={e=>setKey(e.target.value)} required/></label>}
      <button className={primary} disabled={busy}>{enroll?'Enroll':'Sign in'}</button> <button type="button" className={button} onClick={()=>{setEnroll(v=>!v);setPassword('');setKey('');}}>{enroll?'Use existing account':'Enroll account'}</button>
    </form>:<>
      <div className="flex justify-between"><span>Signed in as {actor.name}</span><button className={button} disabled={busy} onClick={()=>void action(async()=>{await api('/logout','POST',{});setActor(null);setSessions([]);})}>Sign out</button></div>
      <form className="space-y-2" onSubmit={e=>{e.preventDefault();void action(async()=>{const s=await api<Snapshot>('/sessions','POST',{title});setTitle('');setSelected(s.session.id);});}}><label>Create session<input className={input} value={title} onChange={e=>setTitle(e.target.value)} required maxLength={120}/></label><button className={primary} disabled={busy}>Create session</button></form>
      <form className="space-y-2" onSubmit={e=>{e.preventDefault();void action(async()=>{const s=await api<Snapshot>('/join','POST',{invite:invite.trim()});setInvite('');setSelected(s.session.id);});}}><label>One-time invitation<input className={input} value={invite} onChange={e=>setInvite(e.target.value)} required autoComplete="off"/></label><button className={button} disabled={busy}>Join session</button></form>
      <h2 className="font-semibold">Your sessions</h2>{sessions.length===0&&<p>No sessions yet.</p>}
      {sessions.map(s=><button key={s.id} className={button+' w-full text-left'} onClick={()=>setSelected(s.id)} disabled={busy}>{s.title} · {s.role}</button>)}
      <button className={button} disabled={busy} onClick={()=>void action(refresh)}>Refresh list</button>
    </>}
  </div></main>;
}

function SessionView({actor,id,onExit}:{actor:Actor;id:string;onExit:()=>void}){
  const geography=useOffline();
  const [geographyOpen,setGeographyOpen]=useState(false);
  const base='/sessions/'+id,storageKey='core-awareness.shared.pending.v1.'+actor.id+'.'+id;
  const [snap,setSnap]=useState<Snapshot|null>(null),[online,setOnline]=useState(false),[unavailableSession,setUnavailable]=useState(false),[busy,setBusy]=useState(false),[status,setStatus]=useState('Checking session…');
  const [pending,setPending]=useState<Command|null>(null),[storageProblem,setStorageProblem]=useState(false),[pendingReady,setPendingReady]=useState(false);
  const [pin,setPin]=useState<{lat:number;lng:number}|null>(null),[type,setType]=useState<MarkerType>('WATER'),[remarks,setRemarks]=useState('');
  const [selected,setSelected]=useState<{object:SharedObject;remarks:string}|null>(null),[message,setMessage]=useState(''),[sectorName,setSectorName]=useState(''),[ring,setRing]=useState(''),[invitation,setInvitation]=useState('');
  const [clock,setClock]=useState(Date.now()),[tiles,setTiles]=useState(false),[panel,setPanel]=useState(true);
  const actionInFlight=useRef(false),pollRequest=useRef<AbortController|null>(null),active=useRef(true);
  useEffect(()=>{active.current=true;try{const raw=localStorage.getItem(storageKey);if(raw){const c=JSON.parse(raw) as Command;if(!c||typeof c.commandId!=='string'||typeof c.objectId!=='string'||!Number.isInteger(c.expectedRevision)||!['marker','sector','message'].includes(c.kind)||!['create','update','delete'].includes(c.operation))throw Error('Invalid pending command');setPending(c);}}catch{setStorageProblem(true);setStatus('Pending storage is unavailable or invalid. Editing blocked.');}finally{setPendingReady(true);}return()=>{active.current=false;};},[storageKey]);
  const apply=(s:Snapshot)=>{if(s.actor.id!==actor.id||s.session.id!==id)throw new Error('Session identity changed');if(active.current){setSnap(s);setOnline(true);setClock(Date.now());setStatus(v=>v==='Checking session…'?'Session loaded.':v);}};
  const fail=(e:unknown)=>{if(!active.current)return;if(e instanceof ApiError&&(e.status===401||e.status===404)){setUnavailable(true);setSnap(null);setOnline(false);setInvitation('');setSelected(null);setPin(null);setStatus('Session unavailable or access revoked.');}else{setOnline(false);setStatus(errorText(e));}};
  const poll=useCallback(async()=>{
    if(actionInFlight.current||pollRequest.current)return;
    const controller=new AbortController();pollRequest.current=controller;
    try{const snapshot=await api<Snapshot>(base,'GET',undefined,controller.signal);if(!controller.signal.aborted)apply(snapshot);}
    catch(e){if(!controller.signal.aborted)fail(e);}
    finally{if(pollRequest.current===controller)pollRequest.current=null;}
  },[base,actor.id]);
  useEffect(()=>{void poll();const t=setInterval(()=>{setClock(Date.now());void poll();},3000);return()=>{clearInterval(t);pollRequest.current?.abort();pollRequest.current=null;};},[poll]);
  const coordinator=snap?.role==='coordinator';
  const canEdit=online&&geography.online&&!busy&&!pending&&!storageProblem&&pendingReady&&!unavailableSession;
  const run=async(fn:()=>Promise<void>)=>{
    if(actionInFlight.current){setStatus('Another action is in progress. Try again.');return;}
    // A background read must not discard a deliberate user action or overwrite its newer snapshot.
    actionInFlight.current=true;pollRequest.current?.abort();pollRequest.current=null;setBusy(true);
    try{await fn();}catch(e){fail(e);}finally{actionInFlight.current=false;if(active.current)setBusy(false);}
  };
  function clearPending(expected?:Command){try{if(expected){const raw=localStorage.getItem(storageKey);if(raw!==null&&JSON.parse(raw)?.commandId!==expected.commandId)throw Error('Pending command changed in another tab');}localStorage.removeItem(storageKey);setPending(null);setStorageProblem(false);}catch{setStorageProblem(true);setStatus('Command state could not be cleared. Editing blocked.');}}
  async function send(c:Command){
    try{const receipt=await api<{commandId:string;committed:boolean}>(base+'/commands','POST',c);if(receipt.commandId!==c.commandId||receipt.committed!==true)throw Error('Commit unconfirmed');clearPending(c);setStatus(v=>v.includes('Editing blocked.')?v:'Command committed.');}
    catch(e){if(e instanceof ApiError&&[400,403,404,409,413,415].includes(e.status)){setStatus('Rejected: '+e.message+' — discard pending command and resolve against refreshed state.');try{apply(await api<Snapshot>(base));}catch(err){fail(err);}return;}fail(e);return;}
    try{apply(await api<Snapshot>(base));}catch(e){fail(e);}
  }
  function submit(kind:Command['kind'],operation:Command['operation'],payload:unknown,old?:SharedObject){
    if(!canEdit||actionInFlight.current){setStatus('Editing is temporarily unavailable. Try again after the current request.');return;}
    const c:Command={commandId:crypto.randomUUID(),objectId:old?.id??crypto.randomUUID(),expectedRevision:old?.revision??0,kind,operation,observedAt:operation==='delete'?null:kind==='sector'?(old?.observedAt??null):operation==='update'?(old?.observedAt??null):Date.now(),payload};
    try{if(localStorage.getItem(storageKey)!==null)throw Error('A pending command already exists in this browser. Reload to recover it.');localStorage.setItem(storageKey,JSON.stringify(c));setPending(c);}catch(e){setStorageProblem(true);setStatus(errorText(e));return;}
    setPin(null);setSelected(null);if(kind==='message')setMessage('');void run(()=>send(c));
  }
  async function changeSession(path:string,method:string,payload?:unknown){
    await api(base+path,method,payload);apply(await api<Snapshot>(base));
  }
  const markers=useMemo(()=>snap?.objects.filter(o=>o.kind==='marker').map(o=>({...o.data as MapMarker,observation:observation('manual',o.observedAt,o.receivedAt,o.actor)}))??[],[snap]);
  const sectors=useMemo(()=>snap?.objects.filter(o=>o.kind==='sector').map(o=>({...o.data as OperationalSector,observation:observation('manual',o.observedAt,o.receivedAt,o.actor)}))??[],[snap]);
  const locations=useMemo(()=>snap?.locations.filter(l=>online&&clock-l.observedAt<60000)??[],[snap,clock,online]);
  const selectObject=(objectId:string)=>{const o=snap?.objects.find(x=>x.id===objectId);if(o){setSelected({object:o,remarks:o.kind==='marker'?(o.data as MapMarker).remarks:''});setPanel(true);}};
  const remove=(objectId:string)=>{const o=snap?.objects.find(x=>x.id===objectId);if(o&&coordinator&&window.confirm('Delete shared object?'))submit(o.kind,'delete',null,o);};
  const share=()=>{if(!canEdit||!snap||!navigator.geolocation)return;const version=snap.locationVersion;void run(async()=>{const pos=await new Promise<GeolocationPosition>((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:true,timeout:10000,maximumAge:0}));await changeSession('/location','POST',{version,latitude:pos.coords.latitude,longitude:pos.coords.longitude,accuracy:pos.coords.accuracy,observedAt:pos.timestamp});setStatus('Position shared for up to 60 seconds.');});};
  const revoke=()=>{void run(async()=>{await changeSession('/location','DELETE');setStatus('Position sharing revoked.');});};
  const ownLocation=locations.some(l=>l.actor===actor.id);
  return <main className="h-dvh flex flex-col bg-zinc-950 text-zinc-100 overflow-hidden">
    <header className="shrink-0 p-3 space-y-1 border-b border-zinc-700"><div className="flex flex-wrap justify-between gap-2"><strong>{snap?.session.title??'Shared session'}</strong><button className={button} disabled={busy} onClick={onExit}>Session list</button></div>
      <div className="text-xs">{unavailableSession?'Access unavailable':online?'Connected · revision '+snap?.session.revision:'Disconnected / checking · last view only'} · {snap?.role??'unverified role'} · {actor.name}</div>
      <div role="status" className="text-xs text-amber-300">{status}</div><div className="text-xs text-zinc-400">Synthetic pilot · no emergency dispatch. {tiles&&geography.online&&!geography.localMap?'External OpenStreetMap tiles disclose viewed area.':'External tiles off.'} · {geography.stored?'Saved geography available':'No saved geography'} · Shared edits require connection.</div>
      {(pending||storageProblem)&&<div className="flex flex-wrap gap-2 items-center"><span className="text-xs">Pending command / storage issue. New edits blocked.</span>{pending&&<button className={button} disabled={!online||busy} onClick={()=>void run(()=>send(pending))}>Retry same command</button>}<button className={button} disabled={busy} onClick={()=>{if(window.confirm('Discard local pending record? A previously committed server change will not be undone.'))clearPending();}}>Discard pending record</button></div>}
    </header>
    <div className="min-h-0 flex-1 flex flex-col md:flex-row">
      <div className="relative isolate flex-1 min-h-40"><TacticalMap demo={false} sharedMode readOnly={!canEdit} allowDelete={!!coordinator} sharedLocations={locations} showTiles={tiles&&geography.online&&!geography.localMap} localMap={geography.localMap||!geography.online} offlinePackage={geography.stored?.data??null} userLocation={unavailable} locationStatus="unavailable" peers={[]} markers={markers} sectors={sectors} activeRoute={null} tileMode="osm" isSosActive={false} onManualPosition={noop} onMapCenterPlacement={(lat,lng)=>{if(canEdit){setPin({lat,lng});setSelected(null);setRemarks('');setPanel(true);}}} onSelectMarker={m=>selectObject(m.id)} onSelectSector={s=>selectObject(s.id)} onDeleteMarker={remove} onRouteToMarker={noop}/></div>
      <aside className="shrink-0 border-t md:border-t-0 md:border-l border-zinc-700 md:w-80 max-h-[48dvh] md:max-h-full overflow-auto p-3 space-y-3">
        <div className="flex justify-between gap-2"><button className={button} onClick={()=>setPanel(v=>!v)}>{panel?'Hide controls':'Show controls'}</button><button className={button} onClick={()=>{geography.setLocalMap(false);setTiles(v=>!v);}}>{tiles?'Hide basemap':'Show external basemap'}</button></div><div className="flex gap-2"><button className={button} onClick={()=>{geography.setLocalMap(true);setTiles(false);}}>Use saved geography</button><button className={button} onClick={()=>setGeographyOpen(v=>!v)}>Offline geography</button></div>{geographyOpen&&<OfflineCoveragePanel offline={geography} sharedMode/>}
        {panel&&snap&&!unavailableSession&&<>
          <div className="space-y-2"><h2 className="font-semibold">Location sharing</h2><p className="text-xs">{ownLocation?'Current fix visible to members.':'No current shared fix.'} Explicit one-time fix, expires after 60 seconds; no background tracking.</p><button className={button} disabled={!canEdit||!navigator.geolocation} onClick={share}>Share current position once</button> <button className={button} disabled={busy} onClick={revoke}>Revoke position</button></div>
          {pin&&<form className="space-y-2 border-t border-zinc-700 pt-2" onSubmit={e=>{e.preventDefault();submit('marker','create',{type,latitude:pin.lat,longitude:pin.lng,remarks,priority:'ROUTINE'});}}><h2 className="font-semibold">New marker at selected pin</h2><label>Type<select className={input} value={type} onChange={e=>setType(e.target.value as MarkerType)}>{markerTypes.map(t=><option key={t}>{t}</option>)}</select></label><label>Remarks<input className={input} value={remarks} onChange={e=>setRemarks(e.target.value)} required maxLength={2000}/></label><button className={primary} disabled={!canEdit}>Submit marker</button> <button type="button" className={button} onClick={()=>setPin(null)}>Cancel</button></form>}
          {selected&&<section className="space-y-2 border-t border-zinc-700 pt-2"><h2 className="font-semibold">{selected.object.kind} · revision {selected.object.revision}</h2><p className="text-xs">Author: {selected.object.actor} · observed {date(selected.object.observedAt)} · received {date(selected.object.receivedAt)}</p>
            {selected.object.kind==='marker'&&<><label>Remarks<input className={input} value={selected.remarks} onChange={e=>setSelected({...selected,remarks:e.target.value})} maxLength={2000}/></label><button className={button} disabled={!canEdit||(!coordinator&&selected.object.actor!==actor.id)||!selected.remarks.trim()} onClick={()=>{const m=selected.object.data as MapMarker;submit('marker','update',{type:m.type,latitude:m.latitude,longitude:m.longitude,remarks:selected.remarks,priority:m.priority??'ROUTINE'},selected.object);}}>Update marker</button></>}
            {selected.object.kind==='sector'&&<><p>{(selected.object.data as OperationalSector).name} · {(selected.object.data as OperationalSector).status}</p>{coordinator&&(['unsearched','in_progress','cleared'] as const).map(s=><button key={s} className={button} disabled={!canEdit} onClick={()=>{const o=selected.object.data as OperationalSector;submit('sector','update',{name:o.name,status:s,coordinates:o.coordinates.map(([lat,lng])=>[lng,lat]),assignedTeam:o.assignedTeam,priority:o.priority,notes:o.notes},selected.object);}}>{s}</button>)}</>}
            {coordinator&&<button className={button} disabled={!canEdit} onClick={()=>{if(window.confirm('Delete this revision?'))submit(selected.object.kind,'delete',null,selected.object);}}>Delete</button>} <button className={button} onClick={()=>setSelected(null)}>Close details</button>
          </section>}
          <section className="space-y-2"><h2 className="font-semibold">Objects ({snap.objects.length})</h2>{snap.objects.filter(o=>o.kind!=='message').map(o=><button key={o.id} className={button+' w-full text-left'} onClick={()=>selectObject(o.id)}>{o.kind==='marker'?(o.data as MapMarker).remarks:(o.data as OperationalSector).name} · r{o.revision}</button>)}</section>
          {coordinator&&<form className="space-y-2 border-t border-zinc-700 pt-2" onSubmit={e=>{e.preventDefault();let coordinates:unknown;try{coordinates=JSON.parse(ring);}catch{setStatus('Enter a JSON exterior ring of [longitude,latitude] points.');return;}submit('sector','create',{name:sectorName,status:'unsearched',coordinates,assignedTeam:'Unassigned',priority:'MEDIUM',notes:'Synthetic pilot'});}}><h2 className="font-semibold">Create sector</h2><label>Name<input className={input} value={sectorName} onChange={e=>setSectorName(e.target.value)} maxLength={120} required/></label><label>Exterior ring (JSON [longitude, latitude] pairs)<textarea className={input} value={ring} onChange={e=>setRing(e.target.value)} required/></label><button className={button} disabled={!canEdit}>Submit sector</button></form>}
          <section className="space-y-2 border-t border-zinc-700 pt-2"><h2 className="font-semibold">Messages</h2>{snap.objects.filter(o=>o.kind==='message').sort((a,b)=>a.receivedAt-b.receivedAt).map(o=><p key={o.id} className="text-sm break-words">{(o.data as ChatMessage).callsign}: {(o.data as ChatMessage).message}</p>)}<form className="space-y-2" onSubmit={e=>{e.preventDefault();submit('message','create',{message});}}><label>Message<input className={input} value={message} onChange={e=>setMessage(e.target.value)} maxLength={2000} required/></label><button className={button} disabled={!canEdit}>Send message</button></form></section>
          <section className="space-y-2 border-t border-zinc-700 pt-2"><h2 className="font-semibold">Members</h2>{snap.members.map(m=><div key={m.id} className="flex justify-between text-sm gap-2">{m.name} · {m.role}{coordinator&&m.id!==actor.id&&<button className={button} disabled={!canEdit} onClick={()=>{if(window.confirm('Remove member access?'))void run(()=>changeSession('/members/'+m.id,'DELETE'));}}>Remove</button>}</div>)}
          {coordinator&&<><button className={button} disabled={!canEdit} onClick={()=>void run(async()=>{const v=await api<{invite:string}>(base+'/invites','POST',{});setInvitation(v.invite);})}>Create one-time invite</button>{invitation&&<p className="break-all text-xs">Invite (expires in one hour): {invitation}</p>}<button className={button} disabled={!canEdit} onClick={()=>{if(window.confirm('Permanently delete session and its shared records?'))void run(async()=>{await api(base,'DELETE');onExit();});}}>Delete session</button></>}</section>
          {snap.events&&<section><h2 className="font-semibold">Recent changes</h2>{snap.events.map(e=><p key={e.revision} className="text-xs">r{e.revision} · {e.operation} {e.kind} · {e.actor} · {date(e.receivedAt)}</p>)}</section>}
        </>}
      </aside>
    </div>
  </main>;
}
