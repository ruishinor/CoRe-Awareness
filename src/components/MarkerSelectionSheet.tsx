import React, { useState, useLayoutEffect, useRef, useId } from 'react';
import { 
  AlertTriangle, 
  User, 
  Flag, 
  Cross, 
  Droplet, 
  Package, 
  X,
  MapPin, Info, CornerDownLeft, Bookmark
} from 'lucide-react';
import {composeNotes,type MarkerType,type MarkerDetails,type Contact,type MarkerPriority} from '../types/cop';
import {markerLabels} from '../domain/fieldWorkflow';
import { formatCoordinates } from '../utils/geoUtils';

interface MarkerOption {
  type: MarkerType;
  label: string;
  icon: React.ReactNode;
  isCritical?: boolean;
  bgClass: string;
  borderClass: string;
  textClass: string;
}

const MARKER_OPTIONS: MarkerOption[] = [
  {
    type: 'HAZARD',
    label: 'Hazard',
    icon: <AlertTriangle className="w-5 h-5" />,
    bgClass: 'bg-amber-950/50 hover:bg-amber-900/60',
    borderClass: 'border-amber-600',
    textClass: 'text-amber-400',
  },
  {
    type: 'VICTIM',
    label: 'Person needing help',
    icon: <User className="w-5 h-5" />,
    bgClass: 'bg-red-950/60 hover:bg-red-900/70',
    borderClass: 'border-red-600',
    textClass: 'text-red-400',
  },
  {
    type: 'STAGING_AREA',
    label: 'Assembly area',
    icon: <Flag className="w-5 h-5" />,
    bgClass: 'bg-blue-950/50 hover:bg-blue-900/60',
    borderClass: 'border-blue-600',
    textClass: 'text-blue-400',
  },
  {
    type: 'MEDICAL',
    label: 'First aid',
    icon: <Cross className="w-5 h-5" />,
    bgClass: 'bg-emerald-950/50 hover:bg-emerald-900/60',
    borderClass: 'border-emerald-600',
    textClass: 'text-emerald-400',
  },
  {
    type: 'WATER',
    label: 'Water Point',
    icon: <Droplet className="w-5 h-5" />,
    bgClass: 'bg-cyan-950/50 hover:bg-cyan-900/60',
    borderClass: 'border-cyan-600',
    textClass: 'text-cyan-400',
  },
  {
    type: 'SUPPLY',
    label: 'Supplies',
    icon: <Package className="w-5 h-5" />,
    bgClass: 'bg-orange-950/50 hover:bg-orange-900/60',
    borderClass: 'border-orange-600',
    textClass: 'text-orange-400',
  },
  {
    type: 'RALLY',
    label: 'Meeting point',
    icon: <MapPin className="w-5 h-5" />,
    bgClass: 'bg-purple-950/50 hover:bg-purple-900/60',
    borderClass: 'border-purple-600',
    textClass: 'text-purple-400',
  },
  {type:'INFORMATION',label:'Information point',icon:<Info className="w-5 h-5"/>,bgClass:'bg-blue-950',borderClass:'border-blue-500',textClass:'text-blue-300'},
  {type:'TURNAROUND',label:'Turnaround point',icon:<CornerDownLeft className="w-5 h-5"/>,bgClass:'bg-indigo-950',borderClass:'border-indigo-500',textClass:'text-indigo-300'},
  {type:'REFERENCE',label:'Reference location',icon:<Bookmark className="w-5 h-5"/>,bgClass:'bg-zinc-800',borderClass:'border-zinc-500',textClass:'text-zinc-200'},
];

// A single mounted text area preserves its selection and unsaved content when expanded.
export function AdaptiveNotes({id,value,onChange,placeholder,maxLength=2000}:{id?:string;value:string;onChange:(value:string)=>void;placeholder?:string;maxLength?:number}){
  const fallbackId=useId();
  const input=useRef<HTMLTextAreaElement>(null);
  const [expanded,setExpanded]=useState(false);
  const [long,setLong]=useState(false);
  useLayoutEffect(()=>{
    const el=input.current;if(!el)return;
    const resize=()=>{
      el.style.height='auto';
      const height=el.scrollHeight+2;
      setLong(height>120);
      el.style.height=Math.min(height,expanded?Infinity:120)+'px';
      el.style.overflowY=expanded||height<=120?'hidden':'auto';
    };
    resize();
    window.addEventListener('resize',resize);
    return()=>window.removeEventListener('resize',resize);
  },[value,expanded]);
  return <div>
    <textarea ref={input} id={id??fallbackId} rows={1} value={value} maxLength={maxLength}
      onChange={e=>onChange(e.target.value)} placeholder={placeholder}
      className="block w-full min-h-[44px] resize-none rounded-lg bg-zinc-950 border border-zinc-700 px-3 py-2.5 text-base text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-sky-500"/>
    {(long||expanded)&&<button type="button" aria-controls={id??fallbackId} aria-expanded={expanded}
      className="min-h-[44px] text-sm underline text-zinc-300" onClick={()=>setExpanded(v=>!v)}>
      {expanded?'Collapse notes':'Expand notes'}
    </button>}
  </div>;
}

export function MarkerAttributes({type,value,onChange,contacts}:{type:MarkerType;value:MarkerDetails;onChange:(v:MarkerDetails)=>void;contacts:Contact[]}){
  const toggle=(values:string[],id:string)=>values.includes(id)?values.filter(v=>v!==id):[...values,id];
  return <details className="rounded-lg border border-zinc-700 p-2">
    <summary className="min-h-[44px] flex items-center cursor-pointer">Supporting purposes, urgency &amp; saved location</summary>
    <div className="space-y-3">
      <fieldset><legend>Supporting purposes</legend><div className="grid grid-cols-2 gap-1">
      {Object.entries(markerLabels).filter(([key])=>key!==type).map(([key,label])=><label key={key} className="min-h-[44px] flex items-center gap-2 text-sm"><input type="checkbox" checked={value.supportingPurposes?.includes(key as MarkerType)??false} onChange={()=>onChange({...value,supportingPurposes:toggle(value.supportingPurposes??[],key) as MarkerType[]})}/>{label}</label>)}
      </div></fieldset>
      <label className="block">Urgency<select className="block w-full min-h-[44px] bg-zinc-950 border border-zinc-700 rounded p-2" value={value.priority??'ROUTINE'} onChange={e=>onChange({...value,priority:e.target.value as MarkerPriority})}><option value="ROUTINE">Routine</option><option value="HIGH">High</option><option value="CRITICAL">Critical</option></select></label>
      {(type==='TURNAROUND'||type==='REFERENCE')&&<label className="block">Reference status<select className="block w-full min-h-[44px] bg-zinc-950 border border-zinc-700 rounded p-2" value={value.referenceState??'planned'} onChange={e=>onChange({...value,referenceState:e.target.value as 'planned'|'historical'})}><option value="planned">Planned</option><option value="historical">Historical (manually recorded)</option></select></label>}
      <label className="block">Saved location name (optional)<input className="block w-full min-h-[44px] bg-zinc-950 border border-zinc-700 rounded p-2" maxLength={256} value={value.savedName??''} onChange={e=>onChange({...value,savedName:e.target.value})}/></label>
      <label className="block">Address (optional)<input className="block w-full min-h-[44px] bg-zinc-950 border border-zinc-700 rounded p-2" maxLength={500} value={value.address??''} onChange={e=>onChange({...value,address:e.target.value})}/></label>
      <fieldset><legend>Associated contacts</legend>{contacts.length?contacts.map(c=><label key={c.id} className="min-h-[44px] flex items-center gap-2"><input type="checkbox" checked={value.contactIds?.includes(c.id)??false} onChange={()=>onChange({...value,contactIds:toggle(value.contactIds??[],c.id)})}/>{c.name}</label>):<p className="text-sm text-zinc-400">No saved contacts. Create one from Field overview.</p>}</fieldset>
    </div>
  </details>;
}
export function normalizedAttributes(type:MarkerType,v:MarkerDetails):MarkerDetails {
  return {...v,supportingPurposes:(v.supportingPurposes??[]).filter(p=>p!==type),savedName:v.savedName?.trim()||undefined,address:v.address?.trim()||undefined,referenceState:type==='TURNAROUND'||type==='REFERENCE'?v.referenceState??'planned':undefined,priority:v.priority??'ROUTINE'};
}

interface MarkerSelectionSheetProps {
  coordinates: { lat: number; lng: number };
  onClose: () => void;
  contacts: Contact[];
  initialDetails?: MarkerDetails;
  onDropMarker: (type: MarkerType, remarks: string,details:MarkerDetails) => boolean;
}

export const MarkerSelectionSheet: React.FC<MarkerSelectionSheetProps> = ({
  coordinates,
  onClose,
  onDropMarker,contacts,initialDetails,
}) => {
  const [selectedType, setSelectedType] = useState<MarkerType>(initialDetails?'REFERENCE':'HAZARD');
  const [remarks, setRemarks] = useState('');
  const [attributes,setAttributes]=useState<MarkerDetails>({priority:'ROUTINE',...initialDetails});
  const [selectedPresets,setSelectedPresets]=useState<string[]>([]);
  const summary=composeNotes(selectedPresets,remarks);



  const handleConfirm = () => {
    if(summary.length>2000)return;
    if(onDropMarker(selectedType,summary,{...normalizedAttributes(selectedType,attributes),noteSuggestions:selectedPresets,freeNotes:remarks.trim()}))onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-150">
      <div 
        className="w-full max-w-lg bg-zinc-900 border-t sm:border border-zinc-800 rounded-t-2xl sm:rounded-2xl shadow-2xl p-3 flex flex-col max-h-[90dvh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between border-b border-zinc-800 pb-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sky-400">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-100">Confirm marker at selected location</h2>
              <div className="text-[11px] font-mono text-zinc-400">
                {formatCoordinates(coordinates.lat, coordinates.lng)}
              </div>
            </div>
          </div>
          <button 
            onClick={onClose} aria-label="Close marker form"
            className="min-w-[44px] min-h-[44px] rounded-full bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center text-zinc-300 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="min-h-0 overflow-y-auto overscroll-contain py-2">
        <div>
          <p id="marker-category-label" className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-2">
            Choose a record category
          </p>
          <div role="group" aria-labelledby="marker-category-label" className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {MARKER_OPTIONS.map((opt) => {
              const isSelected = selectedType === opt.type;
              return (
                <button
                  key={opt.type}
                  type="button"
                  aria-pressed={isSelected} onClick={() => setSelectedType(opt.type)}
                  className={`min-h-[48px] p-1.5 rounded-lg border-2 flex items-center justify-start gap-2 transition-all text-center ${
                    isSelected
                      ? `${opt.bgClass} ${opt.borderClass} ring-2 ring-sky-400/50 scale-[1.02]`
                      : 'bg-zinc-950/70 border-zinc-800 hover:border-zinc-700 text-zinc-400'
                  }`}
                >
                  <div className={isSelected ? opt.textClass : 'text-zinc-400'}>
                    {opt.icon}
                  </div>
                  <span className={`text-xs font-semibold tracking-tight ${isSelected ? 'text-zinc-100' : 'text-zinc-400'}`}>
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <MarkerAttributes type={selectedType} value={attributes} onChange={setAttributes} contacts={contacts}/>
        {/* Field Remarks Input */}
        <div className="mt-3">
          <label htmlFor="marker-notes" className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-1.5">
            Notes and details
          </label>
          <AdaptiveNotes id="marker-notes" value={remarks} onChange={setRemarks} placeholder="Add practical details…"/>

          {/* Quick Preset Buttons for 1-Tap entry in the field */}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {Array.from(new Set([...selectedPresets,...quickPresets[selectedType]])).map((preset) => {
              const selected=selectedPresets.includes(preset);
              return <button key={preset} type="button" aria-pressed={selected}
                onClick={()=>setSelectedPresets(current=>selected?current.filter(v=>v!==preset):[...current,preset])}
                className={`min-h-[44px] text-xs px-2.5 rounded-lg border ${selected?'bg-sky-950 border-sky-400 text-sky-100':'bg-zinc-800 border-zinc-700 text-zinc-300'}`}>
                {selected?'✓ ':'+ '}{preset}
              </button>;
            })}
          </div>
          {selectedPresets.length>0&&<p className="mt-1 text-xs break-words text-zinc-300">{selectedPresets.join(', ')}</p>}
          {summary.length>2000&&<p role="alert" className="mt-1 text-sm text-amber-200">Notes and suggestions together must fit within 2,000 characters.</p>}
        </div>
        </div>

        {/* Action Buttons (Large Touch Targets) */}
        <div className="shrink-0 pt-2 border-t border-zinc-800 flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="w-1/3 min-h-[48px] bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-medium rounded-xl text-sm transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm} disabled={summary.length>2000}
            className="flex-1 min-h-[48px] bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-sm transition-colors shadow-lg shadow-sky-900/30 flex items-center justify-center gap-2"
          >
            <span>Save local marker</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const quickPresets: Record<MarkerType, string[]> = {
    HAZARD: ['Road washed out', 'Downed power line', 'Bridge collapsed', 'Unstable mudslide'],
    VICTIM: ['Stranded civilian', 'Hypothermic hiker', 'Trapped under rubble', 'Medical urgency'],
    STAGING_AREA: ['Volunteer check-in', 'Equipment collection', 'Meeting area', 'Vehicle access'],
    MEDICAL: ['Triage Tent', 'Field Hospital', 'Casualty Collection Point', 'Ambulance Staging'],
    WATER: ['Potable Water Tank', 'Purification Unit', 'Spring Source', 'Distribution Point'],
    SUPPLY: ['Food supplies', 'Equipment', 'Tools', 'Lighting'],
    RALLY: ['Meeting point', 'Check-in location', 'Rest area', 'Assembly area'],
    INFORMATION:['Information board','Access instructions','Local guidance'],TURNAROUND:['Planned turnaround','Previous turnaround'],REFERENCE:['Checkpoint','Reference location'],
  };
