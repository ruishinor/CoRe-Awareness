import React, { useLayoutEffect, useRef } from 'react';

// Native modal top layer: keyboard focus stays inside; Escape is a deliberate close.
export function ModalBoundary({label,onClose,children}:{label:string;onClose:()=>void;children:React.ReactNode}) {
  const ref=useRef<HTMLDialogElement>(null);
  useLayoutEffect(()=>{
    const dialog=ref.current;
    if(!dialog)return;
    dialog.showModal();
    return ()=>{if(dialog.open)dialog.close();};
  },[]);
  return <dialog ref={ref} aria-label={label} className="field-modal" onCancel={e=>{e.preventDefault();onClose();}}>{children}</dialog>;
}
