import type {ExternalReport,ServiceAttachment} from './domain/serviceAwareness';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Navigation, 
  MessageSquare, 
  AlertOctagon, 
  Compass, 
  Mountain, 
  Layers,
  Sparkles,
  Info
} from 'lucide-react';
import { 
  MapMarker, 
  PeerLocation, 
  OperationalSector, 
  ChatMessage, 
  CalculatedRoute, 
  MapTileMode,
  MarkerType, MarkerDetails, Contact, GeographicArea, MapView
} from './types/cop';
import { 
  BASE_OPERATIONAL_CENTER, 
  INITIAL_PEERS, 
  INITIAL_MARKERS, 
  INITIAL_SECTORS, 
  INITIAL_CHAT 
} from './data/initialData';
import { calculateDirectLine, formatCoordinates } from './utils/geoUtils';
import { isMapLatLng, areaFeature, markerFeature, parseMapGeoJson, sectorFeature, toGeoPosition, normalizeSectorRing, sectorAreaKm2 } from './utils/sectorGeoJson';
import { startSosAlarm, stopSosAlarm, playRadioChirp } from './utils/audioAlert';
import {PortableWorkspacePanel} from './components/PortableWorkspacePanel';
import {applyPackage,type PortablePackage} from './domain/portableWorkspace';
import {PlaceSearch} from './components/PlaceSearch';
import type {SearchResult} from './domain/placeSearch';
import { TopStatusBar } from './components/TopStatusBar';
import { SharedWorkspace } from './components/SharedWorkspace';
import type {AreaDraft} from './components/AreaTools';
import { TacticalMap } from './components/TacticalMap';
import { MarkerSelectionSheet } from './components/MarkerSelectionSheet';
import { BroadcastChatSheet } from './components/BroadcastChatSheet';
import { ElevationChartModal } from './components/ElevationChartModal';
import { OfflineManagerModal } from './components/OfflineManagerModal';
import { SectorDetailsModal } from './components/SectorDetailsModal';
import { AndroidCodeModal } from './components/AndroidCodeModal';
import type {GeographicTarget} from './components/MunicipalityLookup';
import { ServicesPanel } from './components/ServicesPanel';
import { FieldPanel } from './components/FieldPanel';
import { ModalBoundary } from './components/ModalBoundary';

import { useOffline } from './domain/useOffline';
import { useWorkspace } from './domain/useWorkspace';
import { ACTOR, newId, observation, change, unavailable, locationStatus, type LocationState, restoreWorkspaceSnapshot, type Workspace } from './domain/workspace';

function downloadJson(data: unknown, name: string) {
  const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export default function App(){
  const shared=window.location.pathname==='/shared'&&window.location.hostname==='127.0.0.1';
  return shared?<SharedWorkspace/>:<LocalWorkspace/>;
}

function LocalWorkspace() {
  const offline=useOffline();
  const {workspace,error,commit,restore,reset,recoveryRaw}=useWorkspace();
  const [demo,setDemo]=useState(false);
  const [devicePosition,setDevicePosition]=useState<LocationState>(unavailable);
  // The timer triggers age refreshes; use the current clock for each render so new records are not falsely future-dated.
  const [,setNow]=useState(Date.now());
  const now=Date.now();
  const userLocation:LocationState=demo?{lat:BASE_OPERATIONAL_CENTER[0],lng:BASE_OPERATIONAL_CENTER[1],altitude:null,accuracy:null,source:'demo',observedAt:0}:workspace.manualPosition??devicePosition;
  const positionStatus=locationStatus(userLocation,now);
  const [callsign] = useState(ACTOR);
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null);
  const [isSosActive, setIsSosActive] = useState(false);
  const markers=demo?INITIAL_MARKERS:workspace.markers;
  const peers=demo?INITIAL_PEERS:[];
  const sectors=demo?INITIAL_SECTORS:workspace.sectors;
  const chatMessages=demo?INITIAL_CHAT:workspace.messages;
  const [activeRoute, setActiveRoute] = useState<CalculatedRoute | null>(null);

  // Map & Orientation State
  const [tileMode, setTileMode] = useState<MapTileMode>(workspace.view?.basemap??'dark');
  const importSequence = useRef(0);
  const [centerTrigger, setCenterTrigger] = useState(0);
  const [mapTarget,setMapTarget]=useState<{lat:number;lng:number;zoom?:number}|null>(workspace.view);
  const currentView=useRef<MapView|null>(workspace.view);
  const onViewChange=useCallback((view:MapView)=>{currentView.current=view;},[]);
  const restoreMapView=(view:MapView)=>{setTileMode(view.basemap);setMapTarget({lat:view.lat,lng:view.lng,zoom:view.zoom});};
  const [portableOpen,setPortableOpen]=useState(false);
  const [servicesOpen,setServicesOpen]=useState(false);

  // UI Modal / Bottom Sheet States
  const [pendingDropCoords, setPendingDropCoords] = useState<{ lat: number; lng: number; search?:SearchResult } | null>(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isElevationOpen, setIsElevationOpen] = useState(false);
  const [isOfflineOpen, setIsOfflineOpen] = useState(false);
  const [isAndroidCodeOpen, setIsAndroidCodeOpen] = useState(false);
  const [selectedSectorId,setSelectedSectorId]=useState<string|null>(null);
  const selectedSector=sectors.find(s=>s.id===selectedSectorId)??null;
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [fieldOpen,setFieldOpen]=useState(false);
  const [selectedMarkerId,setSelectedMarkerId]=useState<string|null>(null);
  const selectedMarker=markers.find(m=>m.id===selectedMarkerId)??null;
  const openMarker=useCallback((m:MapMarker)=>{setSelectedMarkerId(m.id);setFieldOpen(true);},[]);
  const closeField=()=>{setFieldOpen(false);setSelectedMarkerId(null);};
  const latestMarkerChanges=new Map(workspace.changes.filter(c=>c.objectType==='marker').map(c=>[c.objectId,c]));
  const recoverable=[...workspace.changes].reverse().find(c=>c.objectType==='marker'&&c.action==='delete'&&c.before&&latestMarkerChanges.get(c.objectId)?.id===c.id&&!workspace.markers.some(m=>m.id===c.objectId));
  function recoverMarker(){
    if(demo||!recoverable?.before)return false;
    const original=recoverable.before as typeof workspace.markers[number];
    const before={...original,contactIds:original.contactIds?.filter(id=>workspace.contacts.some(c=>c.id===id))};
    return commit(w=>({...w,markers:[before,...w.markers],changes:[...w.changes,change('marker','restore',null,before)]}));
  }
  function saveContact(contact:Contact){if(demo)return false;return commit(w=>({...w,contacts:[...w.contacts.filter(c=>c.id!==contact.id),contact]}));}
  function deleteContact(id:string){if(demo||!window.confirm('Delete this contact and remove its associations from current markers? Historical backups may retain earlier references.'))return false;return commit(w=>({...w,contacts:w.contacts.filter(c=>c.id!==id),markers:w.markers.map(m=>({...m,contactIds:m.contactIds?.filter(c=>c!==id)}))}));}
  function editMarker(id:string,type:MarkerType,remarks:string,resolved:boolean,details:MarkerDetails){
    if(demo)return false;
    return commit(w=>{
      const before=w.markers.find(m=>m.id===id);if(!before)throw new Error('Record no longer exists.');
      const at=Date.now();
      const after={...before,...details,type,remarks,resolvedAt:resolved?(before.resolvedAt??at):undefined,observation:{...before.observation,modifiedAt:at}};
      return {...w,markers:w.markers.map(m=>m.id===id?after:m),changes:[...w.changes,change('marker','edit',before,after,at)]};
    });
  }
  function serviceTargets():GeographicTarget[]{
    const targets:GeographicTarget[]=[];
    const v=currentView.current;if(v)targets.push({id:'centre',label:'Current map centre',target:{kind:'point',position:[v.lng,v.lat]}});
    for(const m of workspace.markers)targets.push({id:'marker:'+m.id,label:(m.savedName?'Saved location: '+m.savedName:'Marker: '+(m.remarks.split('\n')[0]||m.type).slice(0,70)),target:{kind:'point',position:[m.longitude,m.latitude]}});
    for(const a of workspace.areas)targets.push({id:'area:'+a.id,label:'Area: '+a.name,target:{kind:'area',ring:a.coordinates.map(toGeoPosition)}});
    for(const s of workspace.sectors)targets.push({id:'sector:'+s.id,label:'Sector: '+s.name,target:{kind:'area',ring:s.coordinates.map(toGeoPosition)}});
    if(userLocation.source==='device'&&positionStatus!=='stale')targets.push({id:'device',label:'Current device fix (local only)',target:{kind:'point',position:[userLocation.lng,userLocation.lat]}});
    if(userLocation.source==='manual')targets.push({id:'manual',label:'Manually reported position',target:{kind:'point',position:[userLocation.lng,userLocation.lat]}});
    return targets;
  }
  function incorporateService(lat:number,lng:number,notes:string,reference:string,serviceSourceId:string){
    if(demo||!isMapLatLng(lat,lng)||notes.length>2000)return false;
    const at=Date.now();
    const marker:typeof workspace.markers[number]={id:newId(),type:'INFORMATION',latitude:lat,longitude:lng,createdBy:ACTOR,timestamp:at,remarks:notes,freeNotes:notes,observation:{...observation('import',null,at,ACTOR,reference),serviceSourceId}};
    return commit(w=>({...w,markers:[marker,...w.markers],changes:[...w.changes,change('marker','create',null,marker,at)]}));
  }
  function modifyServiceAttachment(target:string,report:ExternalReport|null,removeId?:string){
    if(demo)return false;
    const at=Date.now(),kind=target.startsWith('marker:')?'marker':target.startsWith('area:')?'area':null;
    if(!kind)return false;const id=target.slice(kind.length+1);
    const nextLinks=(existing:ServiceAttachment[]|undefined)=>{
      const links=existing??[];
      if(removeId){if(!links.some(x=>x.id===removeId))throw Error('Source attachment no longer exists.');return links.filter(x=>x.id!==removeId);}
      if(!report||links.length>=20)throw Error('A record can have up to 20 source attachments.');
      return [...links,{id:newId(),sourceId:report.sourceId,report,recordedAt:at}];
    };
    return commit(w=>{
      if(kind==='marker'){
        const before=w.markers.find(m=>m.id===id);if(!before)throw Error('Marker no longer exists.');
        const after={...before,serviceAttachments:nextLinks(before.serviceAttachments),observation:{...before.observation,modifiedAt:at}};
        return {...w,markers:w.markers.map(m=>m.id===id?after:m),changes:[...w.changes,change('marker','edit',before,after,at)]};
      }
      const before=w.areas.find(a=>a.id===id);if(!before)throw Error('Area no longer exists.');
      const after={...before,serviceAttachments:nextLinks(before.serviceAttachments),observation:{...before.observation,modifiedAt:at}};
      return {...w,areas:w.areas.map(a=>a.id===id?after:a),changes:[...w.changes,change('area','edit',before,after,at)]};
    });
  }
  function removeServiceAttachment(target:string,id:string){
    if(!window.confirm('Remove this source attachment from the current record? Earlier workspace history and backups may retain it.'))return false;
    return modifyServiceAttachment(target,null,id);
  }
  function exportHandover(){
    if(demo||!window.confirm('Export all local records, including contacts, notes, manually reported position and change history? Transfer only to the intended recipient. No receipt is confirmed.'))return;
    downloadJson({kind:'local-handover',exportedAt:new Date().toISOString(),shared:false,acknowledged:false,workspace},'Core-Awareness-handover.json');
  }

  useEffect(()=>{
    const timer=setInterval(()=>setNow(Date.now()),5000);
    return ()=>clearInterval(timer);
  },[]);
  useEffect(()=>{
    setDevicePosition(unavailable);
    if(demo||workspace.manualPosition||!navigator.geolocation)return;
    const watchId=navigator.geolocation.watchPosition(pos=>{
      if(!isMapLatLng(pos.coords.latitude,pos.coords.longitude))return;
      setDevicePosition({lat:pos.coords.latitude,lng:pos.coords.longitude,altitude:pos.coords.altitude!==null&&Number.isFinite(pos.coords.altitude)?pos.coords.altitude:null,accuracy:Number.isFinite(pos.coords.accuracy)?pos.coords.accuracy:null,source:'device',observedAt:pos.timestamp});
      setNow(Date.now());
    },()=>{/* retain last real observation; age determines staleness */},{enableHighAccuracy:true,timeout:10000,maximumAge:5000});
    return ()=>navigator.geolocation.clearWatch(watchId);
  },[demo,workspace.manualPosition]);
  function clearTransient() {
    setSelectedSectorId(null);setActiveRoute(null);setIsElevationOpen(false);setPendingDropCoords(null);setIsChatOpen(false);setPortableOpen(false);setServicesOpen(false);
    stopSosAlarm();setIsSosActive(false);setFieldOpen(false);setSelectedMarkerId(null);
  }
  function switchMode() {clearTransient();setDemo(v=>!v);}
  function resetLocal(remove:boolean) {
    if(demo)return;
    if(window.confirm(remove?'Delete the saved local workspace, including its change history? Saved service reports and bookmarks remain separate.':'Replace the saved local workspace with an empty one? Saved service reports and bookmarks remain separate. Export first if needed.')&&reset(remove)){clearTransient();restoreMapView({lat:BASE_OPERATIONAL_CENTER[0],lng:BASE_OPERATIONAL_CENTER[1],zoom:15,basemap:'dark'});}
  }
  function restoreLocal(data:unknown) {
    if(demo)throw new Error('Switch to the local workspace first.');
    const validated=restoreWorkspaceSnapshot(data);
    if(!window.confirm('Replace the entire local workspace with this backup or handover? '+validated.markers.length+' markers, '+validated.sectors.length+' sectors, '+validated.areas.length+' areas and '+validated.contacts.length+' contacts. This does not join a shared session.'))throw new Error('Restore cancelled.');
    if(!restore(validated))throw new Error('Workspace restore failed. See storage status.');
    clearTransient();if(validated.view)restoreMapView(validated.view);
  }

  function importPortable(p:PortablePackage,mode:'add'|'replace'|'view',view:boolean){
    if(demo)return false;
    let next:Workspace|undefined;
    if(mode==='replace'){next=applyPackage(workspace,p,mode,view);if(!restore(next))return false;clearTransient();}
    else{if(!commit(w=>{next=applyPackage(w,p,mode,view);return next;}))return false;}
    if((view||mode==='view')&&p.view&&next?.view)restoreMapView(next.view);
    return true;
  }

  // Web Battery API check
  useEffect(() => {
    if ('getBattery' in navigator) {
      (navigator as unknown as { getBattery: () => Promise<{ level: number; addEventListener: (t: string, fn: () => void) => void }> })
        .getBattery()
        .then((battery) => {
          setBatteryLevel(Math.round(battery.level * 100));
        })
        .catch(() => {});
    }
  }, []);

  // Peers are static demonstration fixtures.

  // Local-only alarm; no message or coordinate transmission.
  const handleToggleSos = useCallback(() => {
    if (isSosActive) stopSosAlarm();
    else {if(!window.confirm('Sound a local test alarm on this device? No emergency service or team will be notified.'))return;startSosAlarm();}
    setIsSosActive(!isSosActive);
  }, [isSosActive]);
  useEffect(() => () => { stopSosAlarm(); }, []);

  // Center Map on User
  const handleCenterUser = useCallback(() => {
    if(userLocation.source!=='unavailable')setCenterTrigger(Date.now());
  }, [userLocation.source]);

  // Explicit placement at the north-up map pin. Gestures do not create markers.
  const handleMapCenterPlacement = useCallback((lat: number, lng: number) => {
    if (demo || !isMapLatLng(lat, lng)) return;
    setPendingDropCoords({ lat, lng });
  }, [demo]);

  const handleDropMarker=useCallback((type:MarkerType,remarks:string,details:MarkerDetails)=>{
    if(demo||!pendingDropCoords)return false;
    const at=Date.now();
    const marker={id:newId(),type,latitude:pendingDropCoords.lat,longitude:pendingDropCoords.lng,createdBy:ACTOR,timestamp:at,remarks,...details,observation:pendingDropCoords.search?observation('import',null,at,ACTOR,'© Kartverket (CC BY 4.0) — '+pendingDropCoords.search.label):observation('manual',at,at)};
    if(!commit(w=>({...w,markers:[marker,...w.markers],changes:[...w.changes,change('marker','create',null,marker,at)]})))return false;
    setPendingDropCoords(null);playRadioChirp(false);return true;
  },[demo,pendingDropCoords,commit]);
  const handleDeleteMarker=useCallback((markerId:string)=>{
    if(demo||!window.confirm('Delete this marker? The local change history retains the deletion.'))return;
    if(commit(w=>{const before=w.markers.find(m=>m.id===markerId);return before?{...w,markers:w.markers.filter(m=>m.id!==markerId),changes:[...w.changes,change('marker','delete',before,null)]}:w;})){
      if(activeRoute?.targetMarkerId===markerId)setActiveRoute(null);
      setSelectedMarkerId(null);
    }
  },[demo,commit,activeRoute]);

  // Route To Marker / Waypoint
  const handleRouteToMarker = useCallback(
    (marker: MapMarker) => {
      if(userLocation.source==='unavailable'||positionStatus==='stale'){window.alert('A current or manual origin is required.');return;}
      playRadioChirp(false);
      const start: [number, number] = [userLocation.lat, userLocation.lng];
      const end: [number, number] = [marker.latitude, marker.longitude];

      const routeData = calculateDirectLine(start, end);
      const calcRoute: CalculatedRoute = {
        id: `route-${marker.id}`,
        name: `Direct line to ${marker.type.replace('_', ' ')}`,
        targetMarkerId: marker.id,
        points: routeData.points,
        distanceMeters: routeData.distanceMeters,
        bearingDeg: routeData.bearingDeg,
        origin: userLocation.source,
      };

      setActiveRoute(calcRoute);
      setIsElevationOpen(true);
    },
    [userLocation,positionStatus]
  );

  // Route To Sector Center
  const handleRouteToSector = useCallback(
    (sector: OperationalSector) => {
      if(userLocation.source==='unavailable'||positionStatus==='stale'){window.alert('A current or manual origin is required.');return;}
      // Vertex average of the open exterior ring (not a guaranteed interior point).
      const lats = sector.coordinates.map((c) => c[0]);
      const lngs = sector.coordinates.map((c) => c[1]);
      const centerLat = lats.reduce((a, b) => a + b, 0) / lats.length;
      const centerLng = lngs.reduce((a, b) => a + b, 0) / lngs.length;

      const start: [number, number] = [userLocation.lat, userLocation.lng];
      const end: [number, number] = [centerLat, centerLng];

      const routeData = calculateDirectLine(start, end);
      const calcRoute: CalculatedRoute = {
        id: `route-${sector.id}`,
        name: `Direct line to ${sector.name}`,
        points: routeData.points,
        distanceMeters: routeData.distanceMeters,
        bearingDeg: routeData.bearingDeg,
        origin: userLocation.source,
      };

      setActiveRoute(calcRoute);
      setIsElevationOpen(true);
    },
    [userLocation,positionStatus]
  );

  const handleSendMessage=useCallback((text:string,isEmergency:boolean)=>{
    if(demo||!text.trim())return false;
    const at=Date.now();
    const msg={id:newId(),senderUid:'alpha-1',callsign:ACTOR,message:text,timestamp:at,isEmergency,observation:observation('local',at,at)};
    if(!commit(w=>({...w,messages:[...w.messages,msg]})))return false;
    playRadioChirp(isEmergency);return true;
  },[demo,commit]);
  const handleUpdateSectorStatus=useCallback((sectorId:string,newStatus:OperationalSector['status'])=>{
    if(demo)return;
    if(newStatus==='cleared'&&!window.confirm('Mark this sector checked in this local workspace? This does not establish safety or notify anyone.'))return;
    commit(w=>{const before=w.sectors.find(s=>s.id===sectorId);if(!before||before.status===newStatus)return w;
      const at=Date.now();
      const after={...before,status:newStatus,observation:{...before.observation,modifiedAt:at}};
      return {...w,sectors:w.sectors.map(s=>s.id===sectorId?after:s),changes:[...w.changes,change('sector','status',before,after,at)]};
    });
  },[demo,commit]);
  const handleDeleteSector=useCallback((id:string)=>{
    if(demo||!window.confirm('Delete this sector? The change history retains the deletion.'))return;
    if(commit(w=>{const before=w.sectors.find(s=>s.id===id);return before?{...w,sectors:w.sectors.filter(s=>s.id!==id),changes:[...w.changes,change('sector','delete',before,null)]}:w;})){
      setSelectedSectorId(null);setActiveRoute(null);
    }
  },[demo,commit]);
  function saveArea(draft:AreaDraft){
    if(demo)return false;
    return commit(w=>{
      const coordinates=normalizeSectorRing(draft.coordinates.map(toGeoPosition)),areaKm2=sectorAreaKm2(coordinates),at=Date.now();
      if(draft.sector){
        const before=w.sectors.find(s=>s.id===draft.id);if(!before)throw Error('Sector no longer exists.');
        const changed=JSON.stringify(before.coordinates)!==JSON.stringify(coordinates);
        const after={...before,name:draft.name,coordinates,areaKm2,status:changed?'unsearched' as const:before.status,observation:{...before.observation,modifiedAt:at}};
        return {...w,sectors:w.sectors.map(s=>s.id===draft.id?after:s),changes:[...w.changes,change('sector','edit',before,after,at)]};
      }
      const before=w.areas.find(a=>a.id===draft.id);
      const after:GeographicArea={...(before?.serviceAttachments?{serviceAttachments:before.serviceAttachments}:{}),id:draft.id,name:draft.name,purpose:draft.purpose,notes:draft.notes,coordinates,areaKm2,color:draft.color,fillOpacity:draft.fillOpacity,visible:draft.visible,observation:before?{...before.observation,modifiedAt:at}:observation('manual',at,at)};
      const displayOnly=before&&JSON.stringify({...before,fillOpacity:0,visible:false,observation:null})===JSON.stringify({...after,fillOpacity:0,visible:false,observation:null});
      if(displayOnly&&before)after.observation=before.observation;
      return {...w,areas:before?w.areas.map(a=>a.id===after.id?after:a):[...w.areas,after],changes:displayOnly?w.changes:[...w.changes,change('area',before?'edit':'create',before??null,after,at)]};
    });
  }
  function deleteArea(id:string){
    if(demo||!window.confirm('Delete this geographical area? Change history retains the deletion.'))return false;
    return commit(w=>{const before=w.areas.find(a=>a.id===id);if(!before)throw Error('Area no longer exists.');return {...w,areas:w.areas.filter(a=>a.id!==id),changes:[...w.changes,change('area','delete',before,null)]};});
  }
  const handleImportCustomGeoJson=useCallback((fileName:string,data:unknown,asAreas=false)=>{
    if(demo)throw new Error('Switch to the local workspace first.');
    const input=data as {metadata?:{demonstration?:boolean};features?:{properties?:{timestamp?:number;sourceReference?:unknown}}[]};
    if(input?.metadata?.demonstration===true)throw new Error('Demonstration exports cannot enter the local workspace.');
    const at=Date.now(),parsed=parseMapGeoJson(data,fileName,newId(),at,true,asAreas);
    const markers=parsed.markers.map(m=>{const p=input.features?.[Number(m.id.split('-').pop())]?.properties;const ref=typeof p?.sourceReference==='string'&&p.sourceReference.startsWith('© Kartverket')?p.sourceReference.slice(0,1000):fileName;return {...m,observation:observation('import',p?.timestamp??null,at,ACTOR,ref)};});
    const sectors=parsed.sectors.map(s=>({...s,observation:observation('import',null,at,ACTOR,fileName)}));
    const areas=parsed.areas.map(a=>({...a,observation:observation('import',null,at,ACTOR,fileName)}));
    if(!commit(w=>({...w,markers:[...markers,...w.markers],sectors:[...sectors,...w.sectors],areas:[...areas,...w.areas],changes:[...w.changes,...markers.map(m=>change('marker','import',null,m,at)),...sectors.map(s=>change('sector','import',null,s,at)),...areas.map(a=>change('area','import',null,a,at))]})))throw new Error('Storage commit failed; nothing imported.');
    return {markers:markers.length,sectors:sectors.length,areas:areas.length,skippedDemoPeers:parsed.skippedDemoPeers};
  },[demo,commit]);
  const handleExportCop=()=>downloadJson({type:'FeatureCollection',metadata:{demonstration:demo,exportedAt:new Date().toISOString(),author:ACTOR},features:[...markers.map(markerFeature),...sectors.map(sectorFeature),...(demo?[]:workspace.areas.map(areaFeature))]},'Core-Awareness-map.geojson');
  const handleManualPosition=useCallback((lat:number,lng:number)=>{
    if(demo||!isMapLatLng(lat,lng)||!window.confirm('Use the selected pin location as a manually reported position (not GPS)?'))return;
    if(commit(w=>({...w,manualPosition:{lat,lng,source:'manual',observedAt:Date.now(),altitude:null,accuracy:null}})))setActiveRoute(null);
  },[demo,commit]);

  return (
    <div className="relative w-full h-[100dvh] flex flex-col bg-zinc-950 text-zinc-100 overflow-y-auto font-sans">
      {/* Header and search share one overlay anchor, preserving access to both controls. */}
      <div className="relative z-40 shrink-0">
      <TopStatusBar
        callsign={callsign}
        locationSource={positionStatus}
        demo={demo}
        altitudeMeters={userLocation.altitude}
        batteryLevel={batteryLevel}
        accuracyMeters={userLocation.accuracy}
        isSosActive={isSosActive}
        tileMode={tileMode}
        onTileModeChange={setTileMode}
        offline={offline}
        workspaceId={workspace.id}
        observedAt={userLocation.observedAt}
        now={now}
        onOpenField={()=>{setSelectedMarkerId(null);setFieldOpen(true);}}
        onOpenServices={()=>setServicesOpen(true)}
        onOpenPortable={()=>setPortableOpen(true)}
        onStopAlarm={handleToggleSos}
        onOpenOfflineManager={() => setIsOfflineOpen(true)}
        onOpenExportCop={handleExportCop}
        onCenterUser={handleCenterUser}
        workspaceTools={<div className="border-t border-zinc-700 pt-2 text-sm flex flex-wrap gap-2 items-center">
        <button className="underline min-h-[44px]" onClick={switchMode}>{demo?'Open local workspace':'View fictional demo'}</button>
        {!demo&&workspace.manualPosition&&<button className="underline min-h-[44px]" onClick={()=>{if(commit(w=>({...w,manualPosition:null})))setActiveRoute(null);}}>Resume device location</button>}
        {!demo&&<span>{workspace.markers.length} markers · {workspace.sectors.length} sectors · {workspace.changes.length} changes</span>}
      </div>}
      />

      {!demo&&<PlaceSearch markers={workspace.markers} offline={offline.localMap} onCenter={r=>setMapTarget({lat:r.lat,lng:r.lng})} onCreate={r=>{if(r.source==='Kartverket')setPendingDropCoords({lat:r.lat,lng:r.lng,search:r});}} onOpen={id=>{setSelectedMarkerId(id);setFieldOpen(true);}}/>}
      </div>
      {error&&!fieldOpen&&!pendingDropCoords&&!isChatOpen&&!isElevationOpen&&!isOfflineOpen&&!selectedSector&&!isAndroidCodeOpen&&<div role="alert" className="relative z-[1100] bg-red-950 text-red-100 p-2 text-xs">{error} <button className="underline" onClick={()=>location.reload()}>Reload</button></div>}
      {/* Main Interactive Map Canvas */}
      <main className="relative isolate flex-1 w-full min-h-[240px] overflow-hidden">
        <TacticalMap
          userLocation={userLocation}
          locationStatus={positionStatus}
          demo={demo}
          onManualPosition={handleManualPosition}
          peers={peers}
          markers={markers}
          sectors={sectors}
          areas={demo?undefined:workspace.areas}
          onSaveArea={saveArea}
          onDeleteArea={deleteArea}
          onRemoveServiceAttachment={removeServiceAttachment}
          activeRoute={activeRoute}
          tileMode={tileMode}
          localMap={offline.localMap}
          offlinePackage={offline.stored?.data??null}
          isSosActive={isSosActive}
          centerTrigger={centerTrigger}
          mapTarget={mapTarget}
          savedView={workspace.view}
          onViewChange={onViewChange}
          onSaveView={view=>!demo&&commit(w=>({...w,view}))}
          onRestoreView={restoreMapView}
          onMapCenterPlacement={handleMapCenterPlacement}
          onSelectMarker={openMarker}
          onSelectSector={sector=>setSelectedSectorId(sector.id)}
          onDeleteMarker={handleDeleteMarker}
          onRouteToMarker={handleRouteToMarker}
        />

        {/* Primary Tactical Floating Action Buttons (Large 48dp+ for Gloved Use) */}
        <div data-map-overlay="floating-actions" className="absolute bottom-12 right-3 z-[1000] flex flex-col items-end gap-3.5 pointer-events-auto">
          {/* Active Route / Elevation Profile Button (Appears when route active) */}
          {activeRoute && (
            <button
              onClick={() => setIsElevationOpen(true)}
              title="View direct distance and bearing" aria-label="View direct distance and bearing"
              className="w-13 h-13 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-xl shadow-indigo-950/50 flex items-center justify-center transition-transform active:scale-95 border border-indigo-400/50"
            >
              <Mountain className="w-6 h-6" />
            </button>
          )}

          {/* Open Low-Bandwidth Chat FAB */}
          <button
            onClick={() => {
              setIsChatOpen(true);
              setUnreadChatCount(0);
            }}
            title="Local message log" aria-label="Local message log"
            className="relative w-13 h-13 rounded-2xl bg-zinc-900/90 hover:bg-zinc-800 text-zinc-100 border border-zinc-700 shadow-xl flex items-center justify-center transition-transform active:scale-95"
          >
            <MessageSquare className="w-6 h-6 text-sky-400" />
            {unreadChatCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center animate-bounce">
                {unreadChatCount}
              </span>
            )}
          </button>

          {/* Center Location FAB */}
          <button
            onClick={handleCenterUser}
            title="Center map on device fix or demonstration origin" aria-label="Center map on reported position" disabled={userLocation.source==='unavailable'}
            className="w-13 h-13 rounded-2xl bg-zinc-900/90 hover:bg-zinc-800 text-zinc-100 border border-zinc-700 shadow-xl flex items-center justify-center transition-transform active:scale-95"
          >
            <Navigation className="w-6 h-6 text-emerald-400" />
          </button>

        </div>

      </main>

      {fieldOpen&&<ModalBoundary error={error} label="Field overview" onClose={closeField}><FieldPanel
        demo={demo} now={now} markers={markers} sectors={sectors} peers={peers}
        contacts={workspace.contacts} onSaveContact={saveContact} onDeleteContact={deleteContact}
        selected={selectedMarker} onSelect={setSelectedMarkerId} onClose={closeField}
        onSector={sector=>{closeField();setSelectedSectorId(sector.id);}}
        onEdit={editMarker} onRemoveServiceAttachment={removeServiceAttachment} onDelete={handleDeleteMarker} onRecover={recoverMarker} canRecover={Boolean(recoverable)}
        onCenterMarker={m=>{closeField();setMapTarget({lat:m.latitude,lng:m.longitude});}}
        onOpenPortable={()=>{closeField();setPortableOpen(true);}}
        onMeasure={m=>{closeField();handleRouteToMarker(m);}} onHandover={exportHandover}
        onDeveloper={()=>{closeField();setIsAndroidCodeOpen(true);}}
        onAlarm={handleToggleSos} alarm={isSosActive}
      /></ModalBoundary>}

      {!demo&&servicesOpen&&<ModalBoundary error={error} label="Services & disruptions" onClose={()=>setServicesOpen(false)}><ServicesPanel geographicTargets={serviceTargets()} anchors={workspace.markers.filter(m=>m.savedName).map(m=>({id:m.id,label:m.savedName!,lat:m.latitude,lng:m.longitude}))} mapCenter={currentView.current} onClose={()=>setServicesOpen(false)} onDownload={downloadJson} onIncorporate={incorporateService} onAttach={(target,report)=>modifyServiceAttachment(target,report)}/></ModalBoundary>}

      {!demo&&portableOpen&&<ModalBoundary error={error} label="Portable workspaces" onClose={()=>setPortableOpen(false)}><PortableWorkspacePanel workspace={workspace} currentView={currentView.current} onClose={()=>setPortableOpen(false)} onDownload={downloadJson} onApply={importPortable} onRestore={restoreLocal}/></ModalBoundary>}

      {/* Marker Selection Bottom Sheet */}
      {pendingDropCoords && (
        <ModalBoundary error={error} label="Add local marker" onClose={()=>setPendingDropCoords(null)}>
        <MarkerSelectionSheet
          coordinates={pendingDropCoords}
          onClose={() => setPendingDropCoords(null)}
          contacts={workspace.contacts}
          initialDetails={pendingDropCoords.search?{savedName:pendingDropCoords.search.label.slice(0,256),address:pendingDropCoords.search.detail? (pendingDropCoords.search.label+' · '+pendingDropCoords.search.detail).slice(0,500):pendingDropCoords.search.label.slice(0,500)}:undefined}
          onDropMarker={handleDropMarker}
        />
        </ModalBoundary>
      )}

      {/* Broadcast Comms Bottom Sheet */}
      {isChatOpen && (
        <ModalBoundary error={error} label="Local message log" onClose={()=>setIsChatOpen(false)}>
        <BroadcastChatSheet
          currentCallsign={callsign}
          messages={chatMessages}
          onClose={() => setIsChatOpen(false)}
          onSendMessage={handleSendMessage}
          demo={demo}
        />
        </ModalBoundary>
      )}

      {/* 3D SRTM Elevation Profile Modal */}
      {isElevationOpen && activeRoute && (
        <ModalBoundary error={error} label="Direct distance and bearing" onClose={()=>setIsElevationOpen(false)}>
        <ElevationChartModal
          route={activeRoute}
          onClose={() => setIsElevationOpen(false)}
          onClearRoute={() => {
            setActiveRoute(null);
            setIsElevationOpen(false);
          }}
        />
        </ModalBoundary>
      )}

      {/* Offline Tile & Storage Manager Modal */}
      {isOfflineOpen && (
        <ModalBoundary error={error} label="Map files and workspace" onClose={()=>setIsOfflineOpen(false)}>
        <OfflineManagerModal
          onClose={() => setIsOfflineOpen(false)}
          onImportCustomGeoJson={handleImportCustomGeoJson}
          onExportCop={handleExportCop}
          demo={demo}
          onExportWorkspace={()=>downloadJson(workspace,'Core-Awareness-workspace.json')}
          onRestoreWorkspace={restoreLocal}
          onReset={()=>resetLocal(false)}
          onDelete={()=>resetLocal(true)}
          recoveryRaw={recoveryRaw}
          offline={offline}
        />
        </ModalBoundary>
      )}

      {/* Operational Sector Inspector Modal */}
      {selectedSector && (
        <ModalBoundary error={error} label="Sector details" onClose={()=>setSelectedSectorId(null)}>
        <SectorDetailsModal
          sector={selectedSector}
          onClose={() => setSelectedSectorId(null)}
          demo={demo}
          onDelete={handleDeleteSector}
          onUpdateStatus={handleUpdateSectorStatus}
          onRouteToSector={handleRouteToSector}
        />
        </ModalBoundary>
      )}

      {/* Android Kotlin Project & Architecture Hub Modal */}
      {isAndroidCodeOpen && (
        <ModalBoundary error={error} label="Android developer source" onClose={()=>setIsAndroidCodeOpen(false)}><AndroidCodeModal onClose={() => setIsAndroidCodeOpen(false)} /></ModalBoundary>
      )}
    </div>
  );
}
