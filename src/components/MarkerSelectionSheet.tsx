import React, { useState, useLayoutEffect, useRef, useId } from 'react';
import { 
  AlertTriangle, 
  User, 
  Flag, 
  Cross, 
  Droplet, 
  Package, 
  X,
  MapPin
} from 'lucide-react';
import { MarkerType } from '../types/cop';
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
    isCritical: true,
    bgClass: 'bg-amber-950/50 hover:bg-amber-900/60',
    borderClass: 'border-amber-600',
    textClass: 'text-amber-400',
  },
  {
    type: 'VICTIM',
    label: 'Person needing help',
    icon: <User className="w-5 h-5" />,
    isCritical: true,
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

interface MarkerSelectionSheetProps {
  coordinates: { lat: number; lng: number };
  onClose: () => void;
  onDropMarker: (type: MarkerType, remarks: string) => boolean;
}

export const MarkerSelectionSheet: React.FC<MarkerSelectionSheetProps> = ({
  coordinates,
  onClose,
  onDropMarker,
}) => {
  const [selectedType, setSelectedType] = useState<MarkerType>('HAZARD');
  const [remarks, setRemarks] = useState('');
  const [selectedPresets,setSelectedPresets]=useState<string[]>([]);
  const summary=[selectedPresets.join(', '),remarks.trim()].filter(Boolean).join('\n');

  const quickPresets: Record<MarkerType, string[]> = {
    HAZARD: ['Road washed out', 'Downed power line', 'Bridge collapsed', 'Unstable mudslide'],
    VICTIM: ['Stranded civilian', 'Hypothermic hiker', 'Trapped under rubble', 'Medical urgency'],
    STAGING_AREA: ['Volunteer check-in', 'Equipment collection', 'Meeting area', 'Vehicle access'],
    MEDICAL: ['Triage Tent', 'Field Hospital', 'Casualty Collection Point', 'Ambulance Staging'],
    WATER: ['Potable Water Tank', 'Purification Unit', 'Spring Source', 'Distribution Point'],
    SUPPLY: ['Food supplies', 'Equipment', 'Tools', 'Lighting'],
    RALLY: ['Meeting point', 'Check-in location', 'Rest area', 'Assembly area'],
  };

  const handleConfirm = () => {
    if(summary.length>2000)return;
    if(onDropMarker(selectedType, summary || `${selectedType.replace('_', ' ')} waypoint`))onClose();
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
                  {opt.isCritical && (
                    <span className="text-[9px] uppercase font-mono font-bold px-1.5 py-0.2 rounded bg-red-950 text-red-400 border border-red-800/80">
                      CRITICAL
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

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
