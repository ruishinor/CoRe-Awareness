import {MAX_PACKAGE_BYTES,validatePackage,type PilotPackage} from './offlineGeography';
import {checkPilotTrust} from './pilotTrust';
const NAME='ca-geography-v1';
const key=()=>new URL('/__ca_offline_geography__/oslo-north.json',location.origin).href;
export type StoredPilot={data:PilotPackage;bytes:number;sha256:string;releaseVerified:boolean};
export async function loadPilot():Promise<StoredPilot|null>{
  const cache=await caches.open(NAME);
  const response=await cache.match(key());if(!response)return null;
  const blob=await response.blob();if(blob.size>MAX_PACKAGE_BYTES)throw Error('Stored package exceeds size limit');
  const data=validatePackage(JSON.parse(await blob.text()));
  const canonical=new Blob([JSON.stringify(data)]);
  return {data,bytes:blob.size,...await checkPilotTrust(await canonical.arrayBuffer())};
}
export async function savePilot(value:unknown):Promise<StoredPilot>{
  const data=validatePackage(value);
  const blob=new Blob([JSON.stringify(data)],{type:'application/json'});
  if(blob.size>MAX_PACKAGE_BYTES)throw Error('Package exceeds 8 MiB');
  const cache=await caches.open(NAME);
  await cache.put(key(),new Response(blob)); // one atomic entry, separate from application shell
  const saved=await loadPilot();if(!saved)throw Error('Package not retained by browser');
  return saved;
}
export async function removePilot(){
  const cache=await caches.open(NAME);await cache.delete(key());
  if(await cache.match(key()))throw Error('Removal could not be verified');
}
