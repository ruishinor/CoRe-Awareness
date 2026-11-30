import {useCallback,useEffect,useState} from 'react';
import {loadPilot,type StoredPilot} from './offlineStorage';
type Shell={ready:boolean;version?:string;available?:number;total?:number};
export function useOffline(){
  const [online,setOnline]=useState(navigator.onLine);
  const [localMap,setLocalMap]=useState(!navigator.onLine);
  const [stored,setStored]=useState<StoredPilot|null>(null);
  const [storageError,setStorageError]=useState('');
  const [shell,setShell]=useState<Shell>({ready:false});
  const refresh=useCallback(async()=>{
    try{setStored(await loadPilot());setStorageError('');}catch(e){setStored(null);setStorageError(e instanceof Error?e.message:'Geographical storage unavailable');}
    const controller=navigator.serviceWorker?.controller;
    if(!controller){setShell({ready:false});return;}
    const channel=new MessageChannel();
    const timer=window.setTimeout(()=>{channel.port1.close();setShell({ready:false});},3000);
    channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();setShell(e.data?.ready===true?e.data:{ready:false});};
    try{controller.postMessage('ca-shell-status',[channel.port2]);}catch{clearTimeout(timer);channel.port1.close();setShell({ready:false});}
  },[]);
  useEffect(()=>{
    const network=()=>{setOnline(navigator.onLine);if(!navigator.onLine)setLocalMap(true);void refresh();};
    const focus=()=>{void refresh();};
    window.addEventListener('online',network);window.addEventListener('offline',network);window.addEventListener('focus',focus);
    document.addEventListener('visibilitychange',focus);navigator.serviceWorker?.addEventListener('controllerchange',focus);
    const interval=window.setInterval(focus,30000);
    void refresh();
    return()=>{clearInterval(interval);window.removeEventListener('online',network);window.removeEventListener('offline',network);window.removeEventListener('focus',focus);document.removeEventListener('visibilitychange',focus);navigator.serviceWorker?.removeEventListener('controllerchange',focus);};
  },[refresh]);
  return {online,localMap,setLocalMap,stored,setStored,storageError,shell,refresh};
}
export type OfflineState=ReturnType<typeof useOffline>;
