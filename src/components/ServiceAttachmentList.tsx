import React from 'react';
import {sources,publicServiceReference,type ServiceAttachment} from '../domain/serviceAwareness';

export function ServiceAttachmentList({items,onRemove}:{items?:ServiceAttachment[];onRemove?:(id:string)=>boolean}){
 if(!items?.length)return null;
 return <details className="border border-zinc-700 rounded p-2 space-y-2">
  <summary className="min-h-[44px] py-2 cursor-pointer font-medium">Attached sources ({items.length})</summary>
  {items.map(link=>{
   const source=sources.find(s=>s.id===link.sourceId);if(!source)return null;
   const url=publicServiceReference(link.report?.originalUrl)??source.url;
   return <article key={link.id} className="border-t border-zinc-700 pt-2 space-y-1 text-sm">
    <strong>{source.provider} · {source.label}</strong>
    {link.report?<><p className="break-words">{link.report.title} · {link.report.status}</p><p className="whitespace-pre-wrap break-words">{link.report.summary}</p><p className="text-xs">User-transcribed; source publication, current status and affected geometry are unknown. Attached locally {new Date(link.recordedAt!).toLocaleString()}.</p></>:<p>Public directory reference only. Report content and incident-specific URL were omitted.</p>}
    <div className="flex flex-wrap gap-2"><a className="min-h-[44px] inline-flex items-center underline" href={url} target="_blank" rel="noopener noreferrer">{link.report?'Open source reference':'Open public directory'}</a>
    {onRemove&&<button type="button" className="min-h-[44px] border border-zinc-600 rounded px-2 text-red-200" onClick={()=>onRemove(link.id)}>Remove attached source</button>}</div>
   </article>;
  })}
 </details>;
}
