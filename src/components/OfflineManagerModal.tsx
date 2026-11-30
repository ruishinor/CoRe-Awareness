import React, {useState} from 'react';
export function OfflineManagerModal({onClose,onImportCustomGeoJson,onExportCop}: {onClose: () => void; onImportCustomGeoJson: (name: string,data: unknown) => {sectors: number; markers: number; skippedDemoPeers: number}; onExportCop: () => void}) {
  const [status,setStatus] = useState('');
  async function importFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/\.(geojson|json)$/i.test(file.name) || file.size > 5*1024*1024) {setStatus('Only GeoJSON/JSON files up to 5 MB are supported.');return;}
    try {
      const result = onImportCustomGeoJson(file.name,JSON.parse(await file.text()));
      setStatus(`Added ${result.sectors} sector(s) and ${result.markers} marker(s) to this session. ${result.skippedDemoPeers ? `Ignored ${result.skippedDemoPeers} simulated peer point(s).` : ''}`);
    } catch (error) {
      setStatus('Import rejected; no map changes made. ' + (error instanceof SyntaxError ? 'Invalid JSON.' : error instanceof Error ? error.message : 'File read error.'));
    }
  }
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
    <section role="dialog" aria-label="Map files" className="w-full max-w-lg bg-zinc-900 border border-zinc-700 rounded-xl p-5 space-y-4">
      <h2 className="font-bold text-lg">Map files</h2>
      <p className="text-sm text-amber-300">Offline tile downloads, cache statistics and MBTiles mounting are not implemented. Basemaps require internet access.</p>
      <label className="block text-sm">Import local GeoJSON sectors or marker points (session only)<input className="block mt-2 w-full text-xs" type="file" accept=".geojson,.json" onChange={importFile}/></label>
      <p className="text-xs text-zinc-400">Supports local, single-ring polygons and classified marker points. Holes, MultiPolygons, custom CRS and other geometries are rejected. Invalid files are not partially imported.</p>
      {status && <p role="status" className="text-sm">{status}</p>}
      <div className="flex gap-2"><button className="bg-emerald-700 rounded p-2 text-sm" onClick={onExportCop}>Export demo snapshot (GeoJSON)</button><button className="bg-zinc-800 rounded p-2" onClick={onClose}>Close</button></div>
    </section>
  </div>;
}
