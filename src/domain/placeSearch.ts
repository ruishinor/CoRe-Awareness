import {isMapLatLng} from '../utils/sectorGeoJson';
import type {MapMarker} from '../types/cop';
export type SearchKind='address'|'place';
export type SearchResult={id:string;label:string;detail:string;lat:number;lng:number;source:'saved'|'Kartverket';markerId?:string};
const object=(v:unknown):Record<string,unknown>=>v!==null&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:{};
const text=(v:unknown)=>typeof v==='string'?v.slice(0,500):'';
export function savedSearch(markers:MapMarker[],query:string):SearchResult[]{
 const q=query.trim().toLocaleLowerCase('nb-NO');if(!q)return [];
 return markers.filter(m=>m.savedName&&[m.savedName,m.address??''].some(v=>v?.toLocaleLowerCase('nb-NO').includes(q))).slice(0,10).map(m=>({id:m.id,label:m.savedName!,detail:m.address??'Saved location',lat:m.latitude,lng:m.longitude,source:'saved',markerId:m.id}));
}
export function searchUrl(kind:SearchKind,query:string):URL{
 const q=query.trim();if(q.length<3||q.length>120||q.includes('*')||q.includes('?'))throw Error('Enter 3–120 ordinary address or place-name characters.');
 const url=new URL(kind==='address'?'https://api.kartverket.no/adresser/v1/sok':'https://api.kartverket.no/stedsnavn/v1/navn');
 url.search=new URLSearchParams({sok:q+'*',treffPerSide:'8',side:kind==='address'?'0':'1',utkoordsys:'4326'}).toString();
 return url;
}
export function parseSearchResults(kind:SearchKind,raw:unknown):SearchResult[]{
 const rows=object(raw)[kind==='address'?'adresser':'navn'];if(!Array.isArray(rows))throw Error('Unexpected search response.');
 const results:SearchResult[]=[];
 for(const item of rows.slice(0,8)){
   const row=object(item),p=object(row.representasjonspunkt);
   const lat=kind==='address'?p.lat:p.nord,lng=kind==='address'?p.lon:p['øst'];
   const crs=kind==='address'?p.epsg:p.koordsys;
   if(!['4326','EPSG:4326','4258','EPSG:4258'].includes(String(crs).toUpperCase())||typeof lat!=='number'||typeof lng!=='number'||!isMapLatLng(lat,lng))continue;
   const label=text(kind==='address'?row.adressetekst:row['skrivemåte']);if(!label)continue;
   const detail=kind==='address'?[text(row.postnummer),text(row.poststed),text(row.kommunenavn)].filter(Boolean).join(' · '):[text(row.navneobjekttype),...(Array.isArray(row.kommuner)?row.kommuner.slice(0,3).map(v=>text(object(v).kommunenavn)):[])].filter(Boolean).join(' · ');
   results.push({id:kind+'-'+results.length+'-'+lat+'-'+lng,label,detail,lat,lng,source:'Kartverket'});
 }
 return results;
}
export async function remoteSearch(kind:SearchKind,query:string,signal:AbortSignal):Promise<SearchResult[]>{
 const response=await fetch(searchUrl(kind,query),{signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',headers:{Accept:'application/json'}});
 if(response.status===429)throw Error('Search provider is limiting requests. Try again later.');
 if(!response.ok)throw Error('Search unavailable ('+response.status+').');
 const body=await response.text();if(body.length>512000)throw Error('Search response exceeds the supported size.');
 return parseSearchResults(kind,JSON.parse(body));
}
