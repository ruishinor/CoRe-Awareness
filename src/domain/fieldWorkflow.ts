import type {MapMarker, MarkerType, ObservationMeta, OperationalSector} from '../types/cop';
export const OBSERVATION_REVIEW_MS=30*60*1000;
export const markerLabels:Record<MarkerType,string>={HAZARD:'Hazard',VICTIM:'Person needing help',STAGING_AREA:'Assembly area',MEDICAL:'First aid',WATER:'Water',SUPPLY:'Supplies',RALLY:'Meeting point',INFORMATION:'Information point',TURNAROUND:'Turnaround point',REFERENCE:'Reference location'};
export const sectorLabels:Record<OperationalSector['status'],string>={cleared:'Checked',in_progress:'In progress',unsearched:'Not checked'};
export function freshness(meta:ObservationMeta|undefined,now:number,demo:boolean):string {
  if(demo)return 'Fictional example';
  if(!meta||meta.observedAt===null)return 'Observation time unknown — unverified';
  if(meta.observedAt>now)return 'Observation time in future — check clock';
  const age=Math.floor((now-meta.observedAt)/60000);
  return (age>=30?'Review needed · ':'Reported · ')+ (age===0?'less than 1 min ago':age+' min ago')+' · unverified';
}
export function isObservation(marker:MapMarker):boolean {
  return marker.type==='HAZARD'||marker.type==='VICTIM';
}
