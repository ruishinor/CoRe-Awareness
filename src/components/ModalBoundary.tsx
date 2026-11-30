import React, { useLayoutEffect, useRef } from 'react';

// Native modal top layer: keyboard focus stays inside; Escape is a deliberate close.
export function ModalBoundary({label,onClose,children,error}:{label:string;onClose:()=>void;children:React.ReactNode;error?:string}) {
  const ref=useRef<HTMLDialogElement>(null);
  useLayoutEffect(()=>{
    const dialog=ref.current;
    if(!dialog)return;
    const opener=document.activeElement;
    dialog.showModal();
    return ()=>{
      if(dialog.open)dialog.close();
      if(opener instanceof HTMLElement && opener.isConnected)opener.focus({preventScroll:true});
    };
  },[]);
  return <dialog ref={ref} aria-label={label} className="field-modal" onCancel={e=>{e.preventDefault();onClose();}}>{children}{error&&<div role="alert" className="fixed z-[1200] top-0 inset-x-0 bg-red-950 text-red-100 p-3 text-sm">{error}</div>}</dialog>;
}
