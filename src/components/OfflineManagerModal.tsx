import React, { useState } from 'react';
import { 
  Download, 
  HardDrive, 
  FolderArchive, 
  Trash2, 
  CheckCircle, 
  X, 
  AlertTriangle,
  Upload,
  FileCheck
} from 'lucide-react';

interface OfflineManagerModalProps {
  onClose: () => void;
  onImportCustomGeoJson: (fileName: string, geoJsonData: unknown) => void;
  onExportCop: () => void;
}

export const OfflineManagerModal: React.FC<OfflineManagerModalProps> = ({
  onClose,
  onImportCustomGeoJson,
  onExportCop,
}) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [cachedTileCount, setCachedTileCount] = useState(1420);
  const [cachedSizeMb, setCachedSizeMb] = useState(38.4);
  const [importedPackages, setImportedPackages] = useState<string[]>([
    'oslo_nordmarka_z11_z17.mbtiles (42 MB)',
    'search_sectors_ics_bounds.geojson (14 KB)',
  ]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleStartDownload = () => {
    setIsDownloading(true);
    setDownloadProgress(0);

    const interval = setInterval(() => {
      setDownloadProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsDownloading(false);
          setCachedTileCount((c) => c + 850);
          setCachedSizeMb((s) => +(s + 21.2).toFixed(1));
          setStatusMessage('Viewport tiles cached successfully for offline field operations.');
          return 100;
        }
        return prev + 15;
      });
    }, 200);
  };

  const handleClearCache = () => {
    setCachedTileCount(0);
    setCachedSizeMb(0);
    setStatusMessage('Offline cache storage cleared.');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.name.endsWith('.geojson') || file.name.endsWith('.json')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target?.result as string);
          onImportCustomGeoJson(file.name, parsed);
          setImportedPackages((prev) => [...prev, `${file.name} (${(file.size / 1024).toFixed(1)} KB)`]);
          setStatusMessage(`Loaded operational boundaries from ${file.name}`);
        } catch (err) {
          setStatusMessage('Failed to parse GeoJSON file format.');
        }
      };
      reader.readAsText(file);
    } else {
      // Simulate MBTiles / SQLite package mounting
      setImportedPackages((prev) => [...prev, `${file.name} (${(file.size / (1024 * 1024)).toFixed(1)} MB)`]);
      setStatusMessage(`Mounted offline archive: ${file.name} in Scoped Storage.`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div 
        className="w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl p-5 flex flex-col max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <HardDrive className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-zinc-100">Offline Maps & Storage Manager</h3>
              <p className="text-xs text-zinc-400">OSMDroid CacheManager & OfflineTileProvider</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center text-zinc-300 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Alert if any */}
        {statusMessage && (
          <div className="mt-3 bg-emerald-950/60 border border-emerald-700 text-emerald-300 px-3 py-2 rounded-xl text-xs flex items-center gap-2">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Current Cache Status */}
        <div className="mt-4 bg-zinc-950 p-4 rounded-xl border border-zinc-800">
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
            <span className="font-semibold uppercase tracking-wider">Local Scoped Tile Storage</span>
            <span className="font-mono text-zinc-300">{cachedSizeMb} MB used</span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-center my-3">
            <div className="bg-zinc-900/80 p-2.5 rounded-lg border border-zinc-800">
              <div className="text-[10px] text-zinc-400 uppercase font-mono">Cached Tiles</div>
              <div className="text-base font-bold text-sky-400 font-mono mt-0.5">{cachedTileCount}</div>
            </div>
            <div className="bg-zinc-900/80 p-2.5 rounded-lg border border-zinc-800">
              <div className="text-[10px] text-zinc-400 uppercase font-mono">Target Range</div>
              <div className="text-base font-bold text-emerald-400 font-mono mt-0.5">Zoom 12 - 17</div>
            </div>
          </div>

          {/* Progress bar if downloading */}
          {isDownloading ? (
            <div className="space-y-1.5 mt-3">
              <div className="flex justify-between text-xs font-mono text-amber-400">
                <span>Downloading operational viewport...</span>
                <span>{downloadProgress}%</span>
              </div>
              <div className="w-full h-2.5 bg-zinc-800 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-amber-500 transition-all duration-200"
                  style={{ width: `${downloadProgress}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 mt-3">
              <button
                onClick={handleStartDownload}
                className="flex-1 bg-amber-600 hover:bg-amber-500 text-zinc-950 font-bold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors shadow-md shadow-amber-950/40"
              >
                <Download className="w-4 h-4" />
                <span>Cache Current Operational Area</span>
              </button>

              <button
                onClick={handleClearCache}
                title="Purge cached tiles"
                className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-red-400 p-2.5 rounded-xl transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Import Offline Map Packages (.mbtiles, .sqlite, .geojson) */}
        <div className="mt-4 bg-zinc-950 p-4 rounded-xl border border-zinc-800">
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
            <span className="font-semibold uppercase tracking-wider">Mounted Offline Packages</span>
            <span className="text-[10px] text-zinc-500">MBTiles / GeoJSON</span>
          </div>

          <div className="space-y-2 mb-3">
            {importedPackages.map((pkg, idx) => (
              <div 
                key={idx}
                className="flex items-center justify-between bg-zinc-900/90 border border-zinc-800 px-3 py-2 rounded-lg text-xs font-mono text-zinc-300"
              >
                <div className="flex items-center gap-2 truncate">
                  <FolderArchive className="w-4 h-4 text-sky-400 shrink-0" />
                  <span className="truncate">{pkg}</span>
                </div>
                <FileCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0 ml-2" />
              </div>
            ))}
          </div>

          {/* Upload Button */}
          <label className="flex items-center justify-center gap-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 border-dashed rounded-xl py-3 px-4 text-xs font-medium text-zinc-300 cursor-pointer transition-colors">
            <Upload className="w-4 h-4 text-sky-400" />
            <span>Select .mbtiles or .geojson file from device</span>
            <input 
              type="file" 
              accept=".mbtiles,.sqlite,.gpkg,.geojson,.json" 
              onChange={handleFileUpload} 
              className="hidden" 
            />
          </label>
        </div>

        {/* Common Operating Picture Export */}
        <div className="mt-4 flex items-center justify-between gap-3 pt-3 border-t border-zinc-800">
          <button
            onClick={onExportCop}
            className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs transition-colors shadow-md flex items-center justify-center gap-1.5"
          >
            <span>Export Operational COP (GeoJSON)</span>
          </button>
          <button
            onClick={onClose}
            className="py-2.5 px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-semibold rounded-xl text-xs transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
