import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {AreaTools,type AreaDraft} from './AreaTools';
import type {GeographicArea,MapView} from '../types/cop';
import { MapPin } from 'lucide-react';
import {PILOT,type PilotPackage} from '../domain/offlineGeography';
import { 
  MapMarker, 
  PeerLocation, 
  OperationalSector, 
  CalculatedRoute, 
  MapTileMode 
} from '../types/cop';
import { formatCoordinates, escapeHtml } from '../utils/geoUtils';
import { isMapLatLng } from '../utils/sectorGeoJson';

import type { LocationState, locationStatus } from '../domain/workspace';
import { BASE_OPERATIONAL_CENTER } from '../data/initialData';

interface TacticalMapProps {
  userLocation: LocationState;
  locationStatus: ReturnType<typeof locationStatus>;
  demo: boolean;
  sharedMode?: boolean;
  showTiles?: boolean;
  readOnly?: boolean;
  allowDelete?: boolean;
  sharedLocations?: {actor:string;name:string;lat:number;lng:number;accuracy:number;observedAt:number;receivedAt:number}[];
  onManualPosition: (lat:number,lng:number)=>void;
  peers: PeerLocation[];
  markers: MapMarker[];
  sectors: OperationalSector[];
  areas?: GeographicArea[];
  onSaveArea?: (draft:AreaDraft)=>boolean;
  onDeleteArea?: (id:string)=>boolean;
  onRemoveServiceAttachment?:(target:string,id:string)=>boolean;
  activeRoute: CalculatedRoute | null;
  tileMode: MapTileMode;
  localMap?:boolean;
  offlinePackage?:PilotPackage|null;
  isSosActive: boolean;
  centerTrigger?: number;
  mapTarget?: {lat:number;lng:number;zoom?:number}|null;
  savedView?:MapView|null;
  onViewChange?:(view:MapView)=>void;
  onSaveView?:(view:MapView)=>boolean;
  onRestoreView?:(view:MapView)=>void;
  onMapCenterPlacement: (lat: number, lng: number) => void;
  onSelectMarker: (marker: MapMarker) => void;
  onSelectSector: (sector: OperationalSector) => void;
  onDeleteMarker: (id: string) => void;
  onRouteToMarker: (marker: MapMarker) => void;
}

export const TacticalMap: React.FC<TacticalMapProps> = ({
  userLocation,
  locationStatus: status,
  demo,
  sharedMode=false,
  showTiles=true,
  readOnly=false,
  sharedLocations,
  onManualPosition,
  peers,
  markers,
  sectors,
  areas,
  onSaveArea,
  onDeleteArea,
  onRemoveServiceAttachment,
  activeRoute,
  tileMode,
  localMap=false,
  offlinePackage=null,
  isSosActive,
  centerTrigger,
  mapTarget,
  savedView,onViewChange,onSaveView,onRestoreView,
  onMapCenterPlacement,
  onSelectMarker,
  onSelectSector,
  onDeleteMarker,
  onRouteToMarker,
}) => {
  const fitWorkspace=()=>{
    const map=mapInstanceRef.current;if(!map)return;
    const points:L.LatLngTuple[]=[...markers.map(m=>[m.latitude,m.longitude] as L.LatLngTuple),...sectors.flatMap(s=>s.coordinates),...(areas??[]).filter(a=>a.visible).flatMap(a=>a.coordinates)];
    if(points.length)map.fitBounds(L.latLngBounds(points),{padding:[48,48],maxZoom:16,animate:false});
  };
  const resetView=()=>{mapInstanceRef.current?.setView(BASE_OPERATIONAL_CENTER,15,{animate:false});};
  const [mapReady,setMapReady]=useState<L.Map|null>(null);
  const [areaEditing,setAreaEditing]=useState(false);
  const viewMenu=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{const dismiss=(e:Event)=>{if(viewMenu.current?.open&&e.target instanceof Node&&!viewMenu.current.contains(e.target))viewMenu.current.open=false;};document.addEventListener('pointerdown',dismiss,true);document.addEventListener('focusin',dismiss);return()=>{document.removeEventListener('pointerdown',dismiss,true);document.removeEventListener('focusin',dismiss);};},[]);
  const [placementMode, setPlacementMode] = useState<'marker' | 'manual' | null>(null);
  useEffect(() => { if (demo || readOnly) { setPlacementMode(null); setPlacementError(null); } }, [demo,readOnly]);
  const [placementError, setPlacementError] = useState<string | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const [coverage,setCoverage]=useState('Map not verified');
  
  // Independent layer groups to prevent popup destruction during periodic BFT updates
  const sectorsGroupRef = useRef<L.LayerGroup | null>(null);
  const routeGroupRef = useRef<L.LayerGroup | null>(null);
  const peersGroupRef = useRef<L.LayerGroup | null>(null);
  const markersGroupRef = useRef<L.LayerGroup | null>(null);

  const userMarkerRef = useRef<L.Marker | null>(null);
  const accuracyCircleRef = useRef<L.Circle | null>(null);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: userLocation.source==='unavailable'?BASE_OPERATIONAL_CENTER:[userLocation.lat,userLocation.lng],
      zoom: 15,
      minZoom:0,maxZoom:19,
      zoomControl: false,
      attributionControl: true,
    });

    // Custom tactical dark zoom control on bottom left
    L.control.zoom({ position: 'bottomleft' }).addTo(map);

    map.createPane('offlineGeography');
    map.getPane('offlineGeography')!.style.zIndex='250';
    map.getPane('offlineGeography')!.style.pointerEvents='none';

    // Create separate layer groups in correct z-stack order
    sectorsGroupRef.current = L.layerGroup().addTo(map);
    routeGroupRef.current = L.layerGroup().addTo(map);
    markersGroupRef.current = L.layerGroup().addTo(map);
    peersGroupRef.current = L.layerGroup().addTo(map);

    mapInstanceRef.current = map;
    setMapReady(map);

    // No map pointer, touch, long-press or contextmenu handlers create markers.
    // Keep Leaflet's viewport and projected center synchronized with layout changes.
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
      map.invalidateSize({ pan: false });
    });
    observer?.observe(mapContainerRef.current);

    return () => {
      observer?.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      userMarkerRef.current = null;
      accuracyCircleRef.current = null;
    };
  }, []);

  // Explicit map source selection. No third-party tile fetching in local mode.
  useEffect(()=>{
    const map=mapInstanceRef.current;if(!map)return;
    if(!localMap&&!showTiles){setCoverage('External basemap disabled');return;}
    if(!localMap){
      setCoverage('Online map loading — not verified');
      const layer=L.tileLayer(getTileUrl(tileMode),{maxZoom:19,attribution:getAttribution(tileMode),className:tileMode==='dark'?'tactical-dark-tiles':''});
      let failed=false;
      layer.on('loading',()=>{failed=false;setCoverage('Online map loading — not verified');});
      layer.on('tileerror',()=>{failed=true;setCoverage('Online map incomplete or unavailable');});
      layer.on('load',()=>setCoverage(failed?'Online map incomplete or unavailable':'Online tiles loaded for current view'));
      layer.addTo(map);tileLayerRef.current=layer;
      return()=>{layer.remove();tileLayerRef.current=null;};
    }
    if(!offlinePackage){setCoverage('No offline geographical coverage');return;}
    const [w,s,e,n]=PILOT.bounds,bounds=L.latLngBounds([s,w],[n,e]);
    const group=L.layerGroup().addTo(map);
    const renderer=L.canvas({pane:'offlineGeography',padding:0.1});
    for(const f of offlinePackage.features){
      const color=f.properties.kind==='water'?'#38bdf8':f.properties.kind==='path'?'#a3a3a3':'#e2e8f0';
      L.polyline(f.geometry.coordinates.map(([lon,lat]):[number,number]=>[lat,lon]),{pane:'offlineGeography',renderer,color,weight:f.properties.kind==='road'?2:1.5,interactive:false}).addTo(group);
    }
    L.rectangle(bounds,{pane:'offlineGeography',renderer,color:'#fbbf24',dashArray:'5 5',weight:2,fill:false,interactive:false}).addTo(group);
    const attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · ODbL 1.0';
    map.attributionControl.addAttribution(attribution);
    const update=()=>{const view=map.getBounds();setCoverage(bounds.contains(view)?'Offline pilot · selected features only':bounds.intersects(view)?'Partial coverage · outside pilot is blank':'Outside offline pilot · no geographical coverage');};
    map.on('moveend zoomend resize',update);update();
    return()=>{map.off('moveend zoomend resize',update);group.remove();renderer.remove();map.attributionControl.removeAttribution(attribution);};
  },[tileMode,localMap,offlinePackage,showTiles]);

  useEffect(()=>{const map=mapInstanceRef.current;if(!map||!markers.some(m=>m.observation?.reference?.includes('© Kartverket')))return;const attribution='&copy; <a href="https://www.kartverket.no/">Kartverket</a> · CC BY 4.0';map.attributionControl.addAttribution(attribution);return()=>{map.attributionControl.removeAttribution(attribution);};},[markers]);

  // Handle Center Map on User trigger
  useEffect(() => {
    if (!mapInstanceRef.current || !centerTrigger || userLocation.source==='unavailable') return;
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){mapInstanceRef.current.setView([userLocation.lat,userLocation.lng],15,{animate:false});return;}
    mapInstanceRef.current.flyTo([userLocation.lat, userLocation.lng], 15, {
      duration: 0.75,
      easeLinearity: 0.25,
    });
  }, [centerTrigger]);

  useEffect(()=>{if(mapTarget&&isMapLatLng(mapTarget.lat,mapTarget.lng))mapInstanceRef.current?.setView([mapTarget.lat,mapTarget.lng],mapTarget.zoom??15,{animate:false});},[mapTarget]);

  const readView=():MapView|null=>{const map=mapInstanceRef.current;if(!map)return null;const c=map.wrapLatLng(map.getCenter());if(!isMapLatLng(c.lat,c.lng))return null;return {lat:c.lat,lng:c.lng,zoom:map.getZoom(),basemap:tileMode==='offline_cached'?'dark':tileMode};};
  useEffect(()=>{if(!mapReady||!onViewChange)return;const update=()=>{const view=readView();if(view)onViewChange(view);};mapReady.on('moveend zoomend',update);update();return()=>{mapReady.off('moveend zoomend',update);};},[mapReady,tileMode,onViewChange]);
  // Update User Marker & Accuracy Circle
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    const map = mapInstanceRef.current;
    if(userLocation.source==='unavailable'){
      userMarkerRef.current?.remove();userMarkerRef.current=null;
      accuracyCircleRef.current?.remove();accuracyCircleRef.current=null;return;
    }
    const userLatLng = L.latLng(userLocation.lat, userLocation.lng);

    // Update accuracy halo
    if (userLocation.accuracy === null) {
      accuracyCircleRef.current?.remove();
      accuracyCircleRef.current = null;
    } else if (!accuracyCircleRef.current) {
      accuracyCircleRef.current = L.circle(userLatLng, {
        radius: userLocation.accuracy,
        color: isSosActive ? '#ef4444' : '#38bdf8',
        fillColor: isSosActive ? '#ef4444' : '#38bdf8',
        fillOpacity: 0.15,
        weight: 1.5,
        dashArray: '4, 4',
      }).addTo(map);
    } else {
      accuracyCircleRef.current.setLatLng(userLatLng);
      accuracyCircleRef.current.setRadius(userLocation.accuracy);
      accuracyCircleRef.current.setStyle({
        color: isSosActive ? '#ef4444' : '#38bdf8',
        fillColor: isSosActive ? '#ef4444' : '#38bdf8',
      });
    }

    // Update user icon
    const userHtml = `
      <div class="relative flex items-center justify-center">
        ${isSosActive ? '<span class="absolute w-12 h-12 rounded-full bg-red-600/50 animate-ping"></span>' : '<span class="absolute w-8 h-8 rounded-full bg-sky-500/30 animate-pulse"></span>'}
        <div class="w-8 h-8 rounded-full ${isSosActive ? 'bg-red-600 border-2 border-white' : 'bg-sky-500 border-2 border-white'} shadow-lg flex items-center justify-center text-white font-bold text-[10px]">
          ●
        </div>
        <div class="absolute -bottom-5 whitespace-nowrap bg-zinc-950/90 border border-zinc-700 text-zinc-100 px-1.5 py-0.5 rounded text-[10px] font-mono shadow-sm">
          ${status==='simulated'?'DEMO ORIGIN — no fix':status==='stale'?'STALE DEVICE FIX':status==='manual'?'MANUAL — not GPS':'DEVICE FIX (local)'}
        </div>
      </div>
    `;

    const userIcon = L.divIcon({
      html: userHtml,
      className: 'user-bft-marker',
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });

    if (!userMarkerRef.current) {
      userMarkerRef.current = L.marker(userLatLng, { icon: userIcon, zIndexOffset: 1000 }).addTo(map);
    } else {
      userMarkerRef.current.setLatLng(userLatLng);
      userMarkerRef.current.setIcon(userIcon);
    }
  }, [userLocation, isSosActive,status]);

  // 1. Render Operational Sectors (GeoJSON style polygons) - only re-renders when sectors change
  useEffect(() => {
    if (!mapInstanceRef.current || !sectorsGroupRef.current) return;
    const group = sectorsGroupRef.current;
    group.clearLayers();

    sectors.forEach((sec) => {
      const color =
        sec.status === 'cleared'
          ? '#22c55e'
          : sec.status === 'in_progress'
          ? '#eab308'
          : '#ef4444';

      const polygon = L.polygon(sec.coordinates, {
        color: color,
        fillColor: color,
        fillOpacity: 0.22,
        weight: 2.5,
        dashArray: sec.status === 'unsearched' ? '6, 6' : undefined,
      });

      polygon.on('click', () => {
        if(!areaEditing)onSelectSector(sec);
      });

      polygon.bindTooltip(
        `<div class="font-mono text-xs font-bold text-zinc-100">${escapeHtml(sec.name)}</div>
         <div class="text-[10px] uppercase text-zinc-400">Status: <span style="color:${color}">${escapeHtml(sec.status.replace('_', ' '))}</span></div>`,
        { sticky: true, className: 'tactical-tooltip' }
      );

      group.addLayer(polygon);
    });
  }, [sectors, onSelectSector,areaEditing]);

  // 2. Render Calculated Active Route - auto-fits bounds when route changes
  useEffect(() => {
    if (!mapInstanceRef.current || !routeGroupRef.current) return;
    const group = routeGroupRef.current;
    group.clearLayers();

    if (activeRoute && activeRoute.points.length > 0) {
      const routeLine = L.polyline(activeRoute.points, {
        color: '#0284c7',
        weight: 5,
        opacity: 0.9,
        lineCap: 'round',
      });

      routeLine.bindTooltip(
        `Direct line: ${(activeRoute.distanceMeters / 1000).toFixed(2)} km (${activeRoute.origin} origin; not a route)`,
        { sticky: true, className: 'tactical-tooltip' }
      );

      group.addLayer(routeLine);

      // Smoothly fit route bounds
      try {
        const bounds = routeLine.getBounds();
        if (bounds.isValid()) {
          mapInstanceRef.current.fitBounds(bounds, { padding: [60, 60], maxZoom: 16, animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches });
        }
      } catch (err) {
        // Ignored if map container not yet measured
      }
    }
  }, [activeRoute]);

  // 3. Render Remote Peers (Blue Force Tracking) - only updates peer group
  useEffect(() => {
    if (!mapInstanceRef.current || !peersGroupRef.current) return;
    const group = peersGroupRef.current;
    group.clearLayers();

    peers.forEach((peer) => {
      const isPeerSos = peer.isEmergency;

      const peerHtml = `
        <div class="relative flex flex-col items-center">
          ${isPeerSos ? '<span class="absolute w-10 h-10 -top-1 rounded-full bg-red-600/60 animate-ping"></span>' : ''}
          <div class="w-7 h-7 rounded-full bg-zinc-900 border-2 ${isPeerSos ? 'border-red-500 text-red-500' : 'border-sky-400 text-sky-400'} shadow-md flex items-center justify-center font-bold text-xs">
            ${isPeerSos ? 'SOS' : '●'}
          </div>
          <div class="mt-1 bg-zinc-900/90 border border-zinc-700 text-zinc-200 px-1.5 py-0.5 rounded text-[9px] font-mono shadow whitespace-nowrap">
            DEMO · ${escapeHtml(peer.callsign)}
          </div>
        </div>
      `;

      const peerIcon = L.divIcon({
        html: peerHtml,
        className: 'peer-bft-marker',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const peerMarker = L.marker([peer.latitude, peer.longitude], { icon: peerIcon });
      peerMarker.bindPopup(
        `<div class="p-1 text-zinc-200 font-sans">
          <div class="font-bold text-sm text-sky-400">DEMO · ${escapeHtml(peer.callsign)}</div>
          <div class="text-xs text-zinc-400">${escapeHtml(peer.role)}</div>
          <div class="mt-2 text-xs font-mono space-y-0.5 border-t border-zinc-700 pt-1">
            <div>Simulated position: ${formatCoordinates(peer.latitude, peer.longitude)}</div>

            <div>Simulated acc: ±${peer.accuracy}m | Alt: ${peer.altitude}m</div>
            <div>Simulated battery: ${peer.batteryLevel}% | Speed: ${peer.speedKmh ?? 'unknown'} km/h</div>
          </div>
        </div>`,
        { className: 'tactical-popup' }
      );

      group.addLayer(peerMarker);
    });
    for (const loc of sharedLocations??[]) {
      const dot=L.circleMarker([loc.lat,loc.lng],{radius:7,color:'#fff',weight:2,fillColor:'#0ea5e9',fillOpacity:1});
      const label=document.createElement('span');label.textContent=loc.name+' · shared position';
      dot.bindTooltip(label,{direction:'top'});
      const info=document.createElement('div');info.textContent=loc.name+' · observed '+new Date(loc.observedAt).toISOString()+' · received '+new Date(loc.receivedAt).toISOString()+' · accuracy ±'+Math.round(loc.accuracy)+' m';
      dot.bindPopup(info);group.addLayer(dot);
    }
  }, [peers,sharedLocations]);

  // 4. Render Shared Map Markers (Standard ICS) - only re-renders when markers change
  useEffect(() => {
    if (!mapInstanceRef.current || !markersGroupRef.current) return;
    const group = markersGroupRef.current;
    group.clearLayers();

    markers.forEach((marker) => {
      const config = getMarkerConfig(marker.type);
      const isCritical = !marker.resolvedAt && marker.priority === 'CRITICAL';

      const markerHtml = `
        <div class="relative w-11 h-11 flex items-center justify-center cursor-pointer group">
          ${isCritical ? `<span class="absolute w-8 h-8 rounded-full ${config.glowColor} animate-ping"></span>` : ''}
          <div class="w-8 h-8 ${marker.type==='INFORMATION'?'rounded-full':'rounded-lg'} ${config.bgColor} border-2 ${config.borderColor} shadow-lg flex items-center justify-center text-white ${marker.resolvedAt?'opacity-70 border-dashed':''}">
            ${config.icon}
          </div>
          ${marker.resolvedAt?'<span class="absolute right-0 bottom-0 rounded-full bg-zinc-900 border border-white text-white text-xs px-1">✓</span>':''}
        </div>
      `;

      const icon = L.divIcon({
        html: markerHtml,
        className: 'cop-marker',
        iconSize: [44, 44],
        iconAnchor: [22, 22],
      });

      const m = L.marker([marker.latitude, marker.longitude], { icon });

      const label=document.createElement('span');label.textContent=(marker.savedName?marker.savedName+' · ':'')+config.label+(marker.referenceState?' · '+marker.referenceState:'')+(marker.supportingPurposes?.length?' +'+marker.supportingPurposes.length:'')+(marker.resolvedAt?' · RESOLVED':'');
      m.bindTooltip(label,{direction:'top',offset:[0,-18]});
      m.on('click', () => {if(!areaEditing)onSelectMarker(marker);});
      m.on('add', () => {
        const element=m.getElement();
        element?.setAttribute('aria-label',config.label+(marker.resolvedAt?' — resolved locally':'')+': '+(marker.remarks||'No notes'));
      });
      group.addLayer(m);
    });
  }, [markers, onSelectMarker,areaEditing]);

  return (
    <div className="relative w-full h-full overflow-hidden">
      <div 
        ref={mapContainerRef} 
        className="w-full h-full bg-zinc-950" 
        style={{ transform: 'none' }}
      />

      {/* The tip of the temporary location pin denotes the map center. Pan to position it; no gesture commits a record. */}
      {!demo && !readOnly && (placementMode||areaEditing) && <div className="pointer-events-none absolute inset-0 z-[650]" aria-hidden="true">
        <svg className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full drop-shadow-lg" width="32" height="40" viewBox="0 0 32 40">
          <path d="M16 39 C12 33 1 22 1 16 A15 15 0 0 1 31 16 C31 22 20 33 16 39Z" fill="#0369a1" stroke="white" strokeWidth="2"/>
          <circle cx="16" cy="15" r="5" fill="white"/>
        </svg>
      </div>}
      <div data-map-overlay="map-actions" className="absolute top-3 right-3 z-[1000] flex flex-col items-end gap-1 max-w-[55%]">
        <div className="flex flex-wrap justify-end gap-1">
        {!sharedMode&&!placementMode&&!areaEditing&&<details ref={viewMenu} className="relative" onKeyDown={e=>{if(e.key==='Escape'&&viewMenu.current?.open){e.stopPropagation();viewMenu.current.open=false;viewMenu.current.querySelector('summary')?.focus();}}}>
          <summary className="min-h-[44px] flex items-center px-3 bg-zinc-900 border border-zinc-700 rounded-lg text-xs cursor-pointer">Map view</summary>
          <div data-map-overlay="map-view" className="absolute z-10 right-0 top-full w-max flex flex-col gap-1 rounded-lg bg-zinc-950 p-1 border border-zinc-700 shadow-xl">
            <button className="min-h-[44px] px-3 text-left text-sm" disabled={!markers.length&&!sectors.length&&!areas?.some(a=>a.visible)} onClick={fitWorkspace}>Fit workspace records</button>
            <button className="min-h-[44px] px-3 text-left text-sm" onClick={resetView}>Restore default map view</button>
            {!demo&&onSaveView&&<button className="min-h-[44px] px-3 text-left text-sm" onClick={()=>{const view=readView();if(view)onSaveView(view);}}>Save current map view</button>}
            {!demo&&savedView&&onRestoreView&&<button className="min-h-[44px] px-3 text-left text-sm" onClick={()=>onRestoreView(savedView)}>Restore saved map view</button>}
          </div>
        </details>}
        {!demo&&!sharedMode&&!readOnly&&!placementMode&&mapReady&&areas&&onSaveArea&&onDeleteArea&&<AreaTools map={mapReady} areas={areas} sectors={sectors} onSave={onSaveArea} onDelete={onDeleteArea} onRemoveServiceAttachment={onRemoveServiceAttachment} onEditing={setAreaEditing}/>}
        </div>
        {!demo && !readOnly && !placementMode && !areaEditing && <>
          <button type="button" className="min-h-[44px] rounded-xl bg-sky-700 border border-sky-400 px-3 text-xs font-bold text-white shadow-lg flex items-center gap-2" onClick={() => {setPlacementError(null);setPlacementMode('marker');}}><MapPin size={16}/> Add marker</button>
          {!sharedMode&&<button type="button" className="min-h-[44px] bg-zinc-900 text-xs rounded p-2 border border-zinc-700" onClick={() => {setPlacementError(null);setPlacementMode('manual');}}>Set manual position</button>}
        </>}
        {!demo && !readOnly && placementMode && <>
          <span className="bg-zinc-950 text-white text-xs p-2 rounded">Move the map to position the pin.</span>
          <button type="button" className="min-h-[44px] rounded-xl bg-sky-700 border border-sky-400 px-3 text-xs font-bold text-white shadow-lg" onClick={() => {
            const map = mapInstanceRef.current;
            if (!map) return;
            map.stop();
            const center = map.wrapLatLng(map.getCenter());
            if (!isMapLatLng(center.lat, center.lng)) {
              setPlacementError('Move the pin within the supported map latitude range.');
              return;
            }
            setPlacementError(null);
            const mode = placementMode;
            setPlacementMode(null);
            if (mode === 'marker') onMapCenterPlacement(center.lat, center.lng);
            else onManualPosition(center.lat, center.lng);
          }}>Use pin location</button>
          <button type="button" className="min-h-[44px] bg-zinc-900 text-xs rounded p-2 border border-zinc-700" onClick={() => {setPlacementMode(null);setPlacementError(null);}}>Cancel placement</button>
        </>}
        {placementError && <span role="status" className="bg-zinc-950 text-amber-300 text-xs p-2 rounded">{placementError}</span>}
      </div>

      {/* Fixed north-up orientation. No inferred or simulated device heading. */}
      <div data-map-overlay="orientation" className="absolute top-3 left-3 z-[1000] pointer-events-none flex flex-col items-center">
        <div 
          className="w-11 h-11 rounded-full bg-zinc-950/85 backdrop-blur border border-zinc-700 shadow-lg flex items-center justify-center transition-transform"
          style={{ transform: 'none' }}
        >
          <div className="flex flex-col items-center text-[10px] font-bold">
            <span className="text-red-500">N</span>
            <span className="text-zinc-600">|</span>
          </div>
        </div>
        <span className="mt-1 text-[10px] font-mono text-zinc-400 bg-zinc-950/80 px-1.5 py-0.5 rounded border border-zinc-800">
          Map: north-up · 0°
        </span>
        <span className="text-[10px] text-zinc-400 bg-zinc-950/80 px-1.5 rounded">Device heading unavailable</span>
        <span role="status" className="text-xs max-w-[135px] text-amber-200 bg-zinc-950/90 px-1.5 py-1 rounded">{coverage}</span>
        {localMap&&offlinePackage&&<button className="pointer-events-auto bg-zinc-900 border border-zinc-700 rounded p-2 min-h-[44px] text-xs" onClick={()=>{const [w,s,e,n]=PILOT.bounds;mapInstanceRef.current?.fitBounds([[s,w],[n,e]],{padding:[30,30],animate:!window.matchMedia('(prefers-reduced-motion: reduce)').matches});}}>Show pilot</button>}
      </div>
    </div>
  );
};

function getAttribution(mode: MapTileMode): string {
  const osm = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
  return mode === 'topo' ? osm + ' | SRTM | Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA</a>)' : osm;
}

function getTileUrl(mode: MapTileMode): string {
  switch (mode) {
    case 'dark':
      return 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
    case 'topo':
      return 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png';
    case 'osm':
      return 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
    case 'offline_cached':
      return 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
    default:
      return 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  }
}

function getMarkerConfig(type: string) {
  switch (type) {
    case 'HAZARD':
      return {
        icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2 20h20L12 3Z"/><path d="M12 9v4m0 3h.01"/></svg>',
        label: 'HAZARD',
        bgColor: 'bg-amber-600',
        borderColor: 'border-amber-400',
        glowColor: 'bg-amber-600/50',
        hexColor: '#f59e0b',
      };
    case 'VICTIM':
      return {
        icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="7" r="3"/><path d="M5 21v-3a7 7 0 0 1 14 0v3"/></svg>',
        label: 'NEEDS HELP',
        bgColor: 'bg-red-600',
        borderColor: 'border-red-300',
        glowColor: 'bg-red-600/60',
        hexColor: '#ef4444',
      };
    case 'STAGING_AREA':
      return {
        icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V3m0 1h13l-3 4 3 4H5"/></svg>',
        label: 'ASSEMBLY',
        bgColor: 'bg-blue-600',
        borderColor: 'border-blue-400',
        glowColor: 'bg-blue-600/40',
        hexColor: '#3b82f6',
      };
    case 'MEDICAL':
      return {
        icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>',
        label: 'FIRST AID',
        bgColor: 'bg-emerald-600',
        borderColor: 'border-emerald-400',
        glowColor: 'bg-emerald-600/40',
        hexColor: '#10b981',
      };
    case 'WATER':
      return {
        icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c-3 4-7 8-7 12a7 7 0 1 0 14 0c0-4-4-8-7-12Z"/></svg>',
        label: 'WATER',
        bgColor: 'bg-cyan-600',
        borderColor: 'border-cyan-400',
        glowColor: 'bg-cyan-600/40',
        hexColor: '#06b6d4',
      };
    case 'SUPPLY':
      return {
        icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 7 9-4 9 4v10l-9 4-9-4V7Zm0 0 9 4 9-4m-9 4v10"/></svg>',
        label: 'SUPPLIES',
        bgColor: 'bg-orange-600',
        borderColor: 'border-orange-400',
        glowColor: 'bg-orange-600/40',
        hexColor: '#f97316',
      };
    case 'RALLY':
      return {
        icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>',
        label: 'MEETING POINT',
        bgColor: 'bg-purple-600',
        borderColor: 'border-purple-400',
        glowColor: 'bg-purple-600/40',
        hexColor: '#a855f7',
      };
    case 'INFORMATION':
      return {icon:'<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.7"/><rect x="10.5" y="9" width="3" height="11" rx="1.5"/></svg>',label:'INFORMATION',bgColor:'bg-blue-700',borderColor:'border-white',glowColor:'bg-blue-600/40',hexColor:'#1d4ed8'};
    case 'TURNAROUND':
      return {icon:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 9h10a5 5 0 0 1 0 10h-3M9 5 5 9l4 4"/></svg>',label:'TURNAROUND',bgColor:'bg-indigo-600',borderColor:'border-indigo-300',glowColor:'bg-indigo-600/40',hexColor:'#4f46e5'};
    case 'REFERENCE':
      return {icon:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',label:'REFERENCE',bgColor:'bg-zinc-700',borderColor:'border-white',glowColor:'bg-zinc-600/40',hexColor:'#71717a'};
    default:
      return {
        icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>',
        label: 'POINT',
        bgColor: 'bg-zinc-700',
        borderColor: 'border-zinc-500',
        glowColor: 'bg-zinc-600/40',
        hexColor: '#94a3b8',
      };
  }
}

function getCardinalDirection(angle: number): string {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const index = Math.round(((angle %= 360) < 0 ? angle + 360 : angle) / 45) % 8;
  return directions[index];
}
