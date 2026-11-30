import React, { useState } from 'react';
import JSZip from 'jszip';
import { 
  Code2, 
  Download, 
  Copy, 
  Check, 
  X, 
  FileCode, 
  FolderTree, 
  Search, 
  Smartphone,
  ExternalLink,
  Layers,
  Sparkles
} from 'lucide-react';
import { ANDROID_PROJECT_FILES, AndroidFile } from '../data/androidProjectFiles';

interface AndroidCodeModalProps {
  onClose: () => void;
}

export const AndroidCodeModal: React.FC<AndroidCodeModalProps> = ({ onClose }) => {
  const [selectedFile, setSelectedFile] = useState<AndroidFile>(ANDROID_PROJECT_FILES[1]); // Default to app/build.gradle.kts
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [isCopied, setIsCopied] = useState(false);
  const [isZipping, setIsZipping] = useState(false);

  const categories = [
    { id: 'all', label: 'All Files' },
    { id: 'build', label: 'Gradle & Build' },
    { id: 'manifest', label: 'Manifest & Perms' },
    { id: 'domain', label: 'Domain Models' },
    { id: 'data', label: 'Room & MQTT' },
    { id: 'service', label: 'Foreground Service' },
    { id: 'ui', label: 'Jetpack Compose' },
    { id: 'utils', label: 'GIS & Routing' },
    { id: 'docs', label: 'Docs & Guide' },
  ];

  const filteredFiles = ANDROID_PROJECT_FILES.filter((file) => {
    const matchesCat = activeCategory === 'all' || file.category === activeCategory;
    const matchesSearch = 
      file.path.toLowerCase().includes(searchQuery.toLowerCase()) ||
      file.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      file.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(selectedFile.code);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (e) {
      console.error('Failed to copy', e);
    }
  };

  const handleDownloadZip = async () => {
    try {
      setIsZipping(true);
      const zip = new JSZip();

      // Add all project files into their paths
      ANDROID_PROJECT_FILES.forEach((file) => {
        zip.file(file.path, file.code);
      });

      // Add gradle wrapper properties and root settings.gradle.kts
      zip.file('settings.gradle.kts', `rootProject.name = "CoreAwareness"\ninclude(":app")\n`);
      zip.file('gradle.properties', `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8\nandroid.useAndroidX=true\nandroid.enableJetifier=false\n`);

      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'Core-Awareness-Android-Scaffold.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to generate ZIP', err);
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-2 sm:p-4 animate-in fade-in duration-150">
      <div 
        className="w-full max-w-6xl h-[92vh] bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-zinc-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-zinc-900 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
              <Smartphone className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-zinc-100 font-sans">
                  Core Awareness Android source scaffold
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-950 text-blue-300 border border-blue-800 font-semibold">
                  Kotlin • Compose • OSMDroid
                </span>
              </div>
              <p className="text-xs text-zinc-400">
                Incomplete, unbuilt example — transport and automatic tracking disabled
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadZip}
              disabled={isZipping}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3.5 py-2 rounded-xl text-xs transition-colors shadow-md shadow-emerald-950/40 disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>{isZipping ? 'Bundling ZIP...' : 'Export Android Studio (.zip)'}</span>
            </button>

            <button
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center text-zinc-300 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Categories Bar */}
        <div className="flex items-center gap-1 px-4 py-2 bg-zinc-900/60 border-b border-zinc-800/80 overflow-x-auto scrollbar-none text-xs">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap ${
                activeCategory === cat.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Main Content Area: Sidebar + Code Viewer */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Sidebar: File Tree */}
          <div className="w-80 bg-zinc-950 border-r border-zinc-800 flex flex-col shrink-0">
            {/* Search Input */}
            <div className="p-3 border-b border-zinc-800">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-zinc-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter files..."
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* File List */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {filteredFiles.map((file) => {
                const isSelected = selectedFile.path === file.path;
                return (
                  <button
                    key={file.path}
                    onClick={() => setSelectedFile(file)}
                    className={`w-full text-left p-2.5 rounded-xl transition-all flex flex-col gap-0.5 border ${
                      isSelected
                        ? 'bg-blue-950/40 border-blue-600/80 text-blue-200'
                        : 'bg-zinc-900/40 border-transparent hover:bg-zinc-900 hover:border-zinc-800 text-zinc-400'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <FileCode className={`w-4 h-4 shrink-0 ${isSelected ? 'text-blue-400' : 'text-zinc-500'}`} />
                      <span className={`text-xs font-semibold truncate ${isSelected ? 'text-zinc-100' : 'text-zinc-300'}`}>
                        {file.name}
                      </span>
                    </div>
                    <span className="text-[10px] text-zinc-500 font-mono truncate pl-6">
                      {file.path}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Stats bottom */}
            <div className="p-3 border-t border-zinc-800 bg-zinc-950 text-[11px] font-mono text-zinc-500 flex justify-between">
              <span>{filteredFiles.length} files</span>
              <span>API 34 • Kotlin 1.9</span>
            </div>
          </div>

          {/* Right Area: Code Viewer */}
          <div className="flex-1 flex flex-col bg-zinc-900/40 overflow-hidden">
            {/* File Meta Header */}
            <div className="flex items-center justify-between px-5 py-3 bg-zinc-900/90 border-b border-zinc-800">
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-sky-400">{selectedFile.path}</span>
                  <span className="text-[10px] uppercase font-mono px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-400 border border-zinc-700">
                    {selectedFile.language}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">{selectedFile.description}</p>
              </div>

              <button
                onClick={handleCopyCode}
                className="flex items-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors border border-zinc-700"
              >
                {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{isCopied ? 'Copied!' : 'Copy Code'}</span>
              </button>
            </div>

            {/* Code Body */}
            <div className="flex-1 overflow-auto p-4 bg-zinc-950 font-mono text-xs leading-relaxed text-zinc-300 selection:bg-blue-600 selection:text-white">
              <pre className="whitespace-pre">
                <code>{selectedFile.code}</code>
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
