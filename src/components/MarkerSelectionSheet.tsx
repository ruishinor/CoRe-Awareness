import React, { useState } from 'react';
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
    icon: <AlertTriangle className="w-7 h-7" />,
    isCritical: true,
    bgClass: 'bg-amber-950/50 hover:bg-amber-900/60',
    borderClass: 'border-amber-600',
    textClass: 'text-amber-400',
  },
  {
    type: 'VICTIM',
    label: 'Person needing help',
    icon: <User className="w-7 h-7" />,
    isCritical: true,
    bgClass: 'bg-red-950/60 hover:bg-red-900/70',
    borderClass: 'border-red-600',
    textClass: 'text-red-400',
  },
  {
    type: 'STAGING_AREA',
    label: 'Assembly area',
    icon: <Flag className="w-7 h-7" />,
    bgClass: 'bg-blue-950/50 hover:bg-blue-900/60',
    borderClass: 'border-blue-600',
    textClass: 'text-blue-400',
  },
  {
    type: 'MEDICAL',
    label: 'First aid',
    icon: <Cross className="w-7 h-7" />,
    bgClass: 'bg-emerald-950/50 hover:bg-emerald-900/60',
    borderClass: 'border-emerald-600',
    textClass: 'text-emerald-400',
  },
  {
    type: 'WATER',
    label: 'Water Point',
    icon: <Droplet className="w-7 h-7" />,
    bgClass: 'bg-cyan-950/50 hover:bg-cyan-900/60',
    borderClass: 'border-cyan-600',
    textClass: 'text-cyan-400',
  },
  {
    type: 'SUPPLY',
    label: 'Supplies',
    icon: <Package className="w-7 h-7" />,
    bgClass: 'bg-orange-950/50 hover:bg-orange-900/60',
    borderClass: 'border-orange-600',
    textClass: 'text-orange-400',
  },
  {
    type: 'RALLY',
    label: 'Meeting point',
    icon: <MapPin className="w-7 h-7" />,
    bgClass: 'bg-purple-950/50 hover:bg-purple-900/60',
    borderClass: 'border-purple-600',
    textClass: 'text-purple-400',
  },
];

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
    if(onDropMarker(selectedType, remarks.trim() || `${selectedType.replace('_', ' ')} waypoint`))onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-150">
      <div 
        className="w-full max-w-lg bg-zinc-900 border-t sm:border border-zinc-800 rounded-t-2xl sm:rounded-2xl shadow-2xl p-5 flex flex-col max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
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
            className="w-9 h-9 rounded-full bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center text-zinc-300 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3-Column Large Touch Target Grid (Minimum 48dp) */}
        <div className="mt-4">
          <p id="marker-category-label" className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-2">
            Choose a record category
          </p>
          <div role="group" aria-labelledby="marker-category-label" className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {MARKER_OPTIONS.map((opt) => {
              const isSelected = selectedType === opt.type;
              return (
                <button
                  key={opt.type}
                  type="button"
                  aria-pressed={isSelected} onClick={() => setSelectedType(opt.type)}
                  className={`min-h-[76px] p-2 rounded-xl border-2 flex flex-col items-center justify-center gap-1.5 transition-all text-center ${
                    isSelected
                      ? `${opt.bgClass} ${opt.borderClass} ring-2 ring-sky-400/50 scale-[1.02]`
                      : 'bg-zinc-950/70 border-zinc-800 hover:border-zinc-700 text-zinc-400'
                  }`}
                >
                  <div className={isSelected ? opt.textClass : 'text-zinc-400'}>
                    {opt.icon}
                  </div>
                  <span className={`text-[11px] font-bold tracking-tight ${isSelected ? 'text-zinc-100' : 'text-zinc-400'}`}>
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
        <div className="mt-4">
          <label htmlFor="marker-notes" className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-1.5">
            Notes and details
          </label>
          <input
            id="marker-notes" type="text"
            value={remarks}
            maxLength={2000}
            onChange={(e) => setRemarks(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleConfirm();
              }
            }}
            placeholder="e.g. 2 adults stranded, requires winch extraction..."
            className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-sky-500 font-sans"
          />

          {/* Quick Preset Buttons for 1-Tap entry in the field */}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {quickPresets[selectedType].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setRemarks(preset)}
                className="text-[11px] bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-2.5 py-1 rounded-lg border border-zinc-700 transition-colors"
              >
                + {preset}
              </button>
            ))}
          </div>
        </div>

        {/* Action Buttons (Large Touch Targets) */}
        <div className="mt-5 pt-3 border-t border-zinc-800 flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="w-1/3 min-h-[48px] bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-medium rounded-xl text-sm transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 min-h-[48px] bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-sm transition-colors shadow-lg shadow-sky-900/30 flex items-center justify-center gap-2"
          >
            <span>Save local marker</span>
          </button>
        </div>
      </div>
    </div>
  );
};
