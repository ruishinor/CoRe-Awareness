import React, { useState, useRef, useEffect } from 'react';
import { 
  Send, 
  X, 
  Radio, 
  AlertCircle,
  Clock
} from 'lucide-react';
import { ChatMessage } from '../types/cop';

interface BroadcastChatSheetProps {
  currentCallsign: string;
  messages: ChatMessage[];
  onClose: () => void;
  onSendMessage: (text: string, isEmergency: boolean) => boolean;
  demo:boolean;
}

export const BroadcastChatSheet: React.FC<BroadcastChatSheetProps> = ({
  currentCallsign,
  messages,
  onClose,
  onSendMessage,
  demo,
}) => {
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth' });
  }, [messages]);

  const PRE_CANNED_MESSAGES = [
    { text: 'Medical assistance needed', isEmergency: true },
    { text: 'Person needs help', isEmergency: true },
    { text: 'Arrived at location', isEmergency: false },
    { text: 'Need Water/Food', isEmergency: false },
    { text: 'Returning to meeting point', isEmergency: false },
    { text: 'Area checked', isEmergency: false },
    { text: 'Bridge Submerged', isEmergency: true },
    { text: 'Communications check', isEmergency: false },
  ];

  const handleSendCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    if(!demo&&onSendMessage(inputText.trim(), false))setInputText('');
  };

  const formatTime = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-xl bg-zinc-900 border-t sm:border border-zinc-800 rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col h-[75vh] max-h-[640px] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-zinc-950/80 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sky-400">
              <Radio className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-zinc-100">{demo?'Demo message log':'Local message log'}</h3>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800">
                  LOCAL ONLY
                </span>
              </div>
              <div className="text-[10px] font-mono text-zinc-400">
                {demo?'Fictional entries; read only.':'Entries are saved locally, never transmitted.'}
              </div>
            </div>
          </div>
          <button 
            onClick={onClose} aria-label="Close local message log"
            className="w-8 h-8 rounded-full bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center text-zinc-300 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Message Log Feed */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-zinc-950/40">
          {messages.length === 0 ? (
            <div className="text-center py-10 text-zinc-500 text-xs font-mono">
              No local entries yet.
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.callsign === currentCallsign;
              return (
                <div 
                  key={msg.id} 
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-1.5 mb-1 px-1 text-[11px] font-mono text-zinc-400">
                    <span className="font-bold text-zinc-300">{isMine ? msg.callsign + ' — not sent' : msg.callsign + (demo?' — simulated':' — local entry')}</span>
                    <span className="text-[10px] opacity-60 flex items-center gap-0.5">
                      <Clock className="w-2.5 h-2.5" />
                      {formatTime(msg.timestamp)}
                    </span>
                  </div>

                  <div 
                    className={`max-w-[85%] rounded-2xl p-3 text-sm shadow-md ${
                      msg.isEmergency
                        ? 'bg-red-950/80 border-2 border-red-600 text-red-100'
                        : isMine
                        ? 'bg-sky-600 text-white rounded-tr-sm'
                        : 'bg-zinc-800/90 border border-zinc-700 text-zinc-100 rounded-tl-sm'
                    }`}
                  >
                    {msg.isEmergency && (
                      <div className="flex items-center gap-1 text-[11px] font-bold text-red-300 uppercase tracking-wider mb-1">
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>LOCAL PRIORITY ENTRY</span>
                      </div>
                    )}
                    <p className="font-sans leading-relaxed text-[13px]">{msg.message}</p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Pre-canned Quick Messages (Minimum 48dp Touch Targets for Gloved Use) */}
        <div className="p-3 bg-zinc-950 border-t border-zinc-800">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
            Quick local entries
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
            {PRE_CANNED_MESSAGES.map((canned, idx) => (
              <button
                key={idx}
                type="button"
                disabled={demo} onClick={() => {if(!canned.isEmergency||window.confirm('Save this priority note locally? No one will be notified.'))onSendMessage(canned.text, canned.isEmergency);}}
                className={`min-h-[48px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all border flex items-center gap-1.5 shadow-sm active:scale-95 ${
                  canned.isEmergency
                    ? 'bg-red-950 hover:bg-red-900 border-red-700 text-red-200'
                    : 'bg-zinc-800 hover:bg-zinc-700 border-zinc-700 text-zinc-200'
                }`}
              >
                {canned.isEmergency && <AlertCircle className="w-3.5 h-3.5 text-red-400" />}
                <span>{canned.text}</span>
              </button>
            ))}
          </div>

          {/* Custom Message Input Bar */}
          <form onSubmit={handleSendCustom} className="mt-2.5 flex items-center gap-2">
            <input
              type="text" aria-label="Local message"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={demo} placeholder="Write a local entry..."
              className="flex-1 min-h-[48px] bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-sky-500"
            />
            <button
              type="submit"
              disabled={!inputText.trim()}
              className="min-h-[48px] min-w-[48px] bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white rounded-xl flex items-center justify-center transition-colors shadow-md"
              title="Add local entry" aria-label="Add local entry"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
