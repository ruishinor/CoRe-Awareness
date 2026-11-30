import React from 'react';
import { OperationalSector } from '../types/cop';
import { Shield, Users, CheckCircle2, AlertCircle, Compass, X } from 'lucide-react';

interface SectorDetailsModalProps {
  sector: OperationalSector;
  demo:boolean;
  onDelete:(id:string)=>void;
  onClose: () => void;
  onUpdateStatus: (sectorId: string, newStatus: 'cleared' | 'in_progress' | 'unsearched') => void;
  onRouteToSector: (sector: OperationalSector) => void;
}

export const SectorDetailsModal: React.FC<SectorDetailsModalProps> = ({
  sector,
  demo,
  onDelete,
  onClose,
  onUpdateStatus,
  onRouteToSector,
}) => {
  const getStatusBadge = (status: OperationalSector['status']) => {
    switch (status) {
      case 'cleared':
        return (
          <span className="flex items-center gap-1 text-emerald-400 bg-emerald-950/80 border border-emerald-700 px-2 py-0.5 rounded text-xs font-mono font-bold">
            <CheckCircle2 className="w-3.5 h-3.5" /> CHECKED
          </span>
        );
      case 'in_progress':
        return (
          <span className="flex items-center gap-1 text-amber-400 bg-amber-950/80 border border-amber-700 px-2 py-0.5 rounded text-xs font-mono font-bold">
            <AlertCircle className="w-3.5 h-3.5" /> IN PROGRESS
          </span>
        );
      case 'unsearched':
        return (
          <span className="flex items-center gap-1 text-red-400 bg-red-950/80 border border-red-700 px-2 py-0.5 rounded text-xs font-mono font-bold">
            <AlertCircle className="w-3.5 h-3.5" /> NOT CHECKED
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div 
        className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl p-5 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sky-400">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-zinc-100">{sector.name}</h3>
              <p className="text-xs text-zinc-400">Sector boundary</p>
            </div>
          </div>
          <button 
            onClick={onClose} aria-label="Close sector details"
            className="w-8 h-8 rounded-full bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center text-zinc-300 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status & Assignment */}
        <div className="mt-4 bg-zinc-950 p-3.5 rounded-xl border border-zinc-800 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-400 uppercase font-mono">Operational Status</span>
            {getStatusBadge(sector.status)}
          </div>

          <div className="flex items-center justify-between text-xs border-t border-zinc-800/80 pt-2">
            <span className="text-zinc-400 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-zinc-500" /> Assigned team
            </span>
            <span className="font-mono text-zinc-200 font-semibold">{sector.assignedTeam}</span>
          </div>

          <div className="flex items-center justify-between text-xs border-t border-zinc-800/80 pt-2">
            <span className="text-zinc-400">Estimated horizontal area</span>
            <span className="font-mono text-zinc-200 font-semibold">{sector.areaKm2 === null ? 'Unknown' : (sector.areaKm2 < 0.001 ? `${Math.round(sector.areaKm2 * 1e6)} m²` : `${sector.areaKm2.toFixed(3)} km²`)}</span>
          </div>
        </div>

        <p className="mt-1 text-[10px] text-zinc-500">Spherical estimate from boundary coordinates; not terrain surface area.</p>

        {/* Operational Notes */}
        <div className="mt-3 bg-zinc-950 p-3 rounded-xl border border-zinc-800">
          <div className="text-[10px] uppercase font-mono text-zinc-500 mb-1">Field notes</div>
          <p className="text-xs text-zinc-300 leading-relaxed font-sans">{sector.notes}</p>
        </div>

        <p className="text-xs text-zinc-400 mt-2">{sector.observation?sector.observation.source+' · '+sector.observation.creator+' · modified '+new Date(sector.observation.modifiedAt).toISOString()+' · unverified':'Simulated example'}</p>
        {!demo&&<button className="text-red-300 underline text-xs self-start mt-2" onClick={()=>onDelete(sector.id)}>Delete sector</button>}
        {/* Status Update Quick Toggles */}
        <div className="mt-4">
          <label className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider block mb-2">
            {demo?'Fictional sector — read only':'Update sector status (local only)'}
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              disabled={demo} aria-pressed={sector.status==='cleared'} onClick={() => onUpdateStatus(sector.id, 'cleared')}
              className={`py-2 px-1 text-center rounded-xl text-xs font-bold transition-all border ${
                sector.status === 'cleared'
                  ? 'bg-emerald-600 text-white border-emerald-400'
                  : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border-zinc-700'
              }`}
            >
              Checked
            </button>
            <button
              disabled={demo} aria-pressed={sector.status==='in_progress'} onClick={() => onUpdateStatus(sector.id, 'in_progress')}
              className={`py-2 px-1 text-center rounded-xl text-xs font-bold transition-all border ${
                sector.status === 'in_progress'
                  ? 'bg-amber-600 text-zinc-950 border-amber-400'
                  : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border-zinc-700'
              }`}
            >
              In progress
            </button>
            <button
              disabled={demo} aria-pressed={sector.status==='unsearched'} onClick={() => onUpdateStatus(sector.id, 'unsearched')}
              className={`py-2 px-1 text-center rounded-xl text-xs font-bold transition-all border ${
                sector.status === 'unsearched'
                  ? 'bg-red-600 text-white border-red-400'
                  : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border-zinc-700'
              }`}
            >
              Not checked
            </button>
          </div>
        </div>

        <p className="mt-3 text-[10px] text-zinc-500">Vertex average may fall outside a concave sector; this is not a navigation target.</p>

        {/* Navigation Action */}
        <div className="mt-5 pt-3 border-t border-zinc-800 flex items-center gap-2">
          <button
            onClick={() => {
              onRouteToSector(sector);
              onClose();
            }}
            className="flex-1 min-h-[44px] bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 shadow-md"
          >
            <Compass className="w-4 h-4" />
            <span>Measure direct line to sector vertex average</span>
          </button>
          <button
            onClick={onClose}
            className="min-h-[44px] px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs font-semibold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
