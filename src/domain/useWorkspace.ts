import { useState, useRef, useEffect, useCallback } from 'react';
import { emptyWorkspace, STORAGE_KEY, validateWorkspace, restoreWorkspaceSnapshot, writeWorkspace, deleteWorkspace, type Workspace } from './workspace';

function boot() {
  let raw:string|null=null;
  try {
    raw=localStorage.getItem(STORAGE_KEY);
    return {workspace:raw===null?emptyWorkspace():validateWorkspace(JSON.parse(raw)),raw,blocked:false,error:''};
  } catch(e) {
    return {workspace:emptyWorkspace(),raw,blocked:true,error:'Local workspace could not be read. Existing storage was not overwritten. '+String(e)};
  }
}
export function useWorkspace() {
  const [initial]=useState(boot);
  const [workspace,setWorkspace]=useState(initial.workspace);
  const current=useRef(initial.workspace);
  const raw=useRef(initial.raw);
  const blocked=useRef(initial.blocked);
  const [error,setError]=useState(initial.error);
  useEffect(()=>{
    const listener=(e:StorageEvent)=>{if(e.key===STORAGE_KEY||e.key===null)setError('Local storage changed in another tab. Reload before making changes.');};
    window.addEventListener('storage',listener);
    return ()=>window.removeEventListener('storage',listener);
  },[]);
  const commit=useCallback((update:(old:Workspace)=>Workspace):boolean=>{
    try{
      if(blocked.current)throw new Error('Workspace recovery required before editing.');
      const old=current.current;
      const next={...update(old),revision:old.revision+1};
      raw.current=writeWorkspace(localStorage,raw.current,next);
      current.current=next;setWorkspace(next);setError('');return true;
    }catch(e){setError('Change not saved or applied. '+String(e));return false;}
  },[]);
  const restore=useCallback((input:unknown):boolean=>{
    try{
      const next=restoreWorkspaceSnapshot(input);
      raw.current=writeWorkspace(localStorage,raw.current,next);
      current.current=next;blocked.current=false;setWorkspace(next);setError('');return true;
    }catch(e){setError('Restore not applied. '+String(e));return false;}
  },[]);
  const reset=useCallback((remove:boolean):boolean=>{
    try{
      const next=emptyWorkspace();
      if(remove){deleteWorkspace(localStorage,raw.current);raw.current=null;}
      else raw.current=writeWorkspace(localStorage,raw.current,next);
      current.current=next;blocked.current=false;setWorkspace(next);setError('');return true;
    }catch(e){setError('Workspace not reset or deleted. '+String(e));return false;}
  },[]);
  return {workspace,error,commit,restore,reset,recoveryRaw:initial.blocked?initial.raw:null};
}
