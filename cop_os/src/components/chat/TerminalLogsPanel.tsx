import { useEffect, useRef, useState } from 'react';

export interface TerminalLogEntry {
  id: string;
  timestamp: string;
  event: string;
  data: any;
}

export function TerminalLogsPanel({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [logs, setLogs] = useState<TerminalLogEntry[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleLog = (e: Event) => {
      const customEvent = e as CustomEvent<{ event: string; data: any; timestamp: string }>;
      setLogs((prev) => {
        const newLogs = [
          ...prev,
          {
            id: Math.random().toString(36).substring(7),
            timestamp: customEvent.detail.timestamp,
            event: customEvent.detail.event,
            data: customEvent.detail.data,
          },
        ];
        return newLogs.slice(-200); // keep last 200 logs
      });
    };

    window.addEventListener('terminal_log', handleLog);
    return () => window.removeEventListener('terminal_log', handleLog);
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/20 backdrop-blur-sm z-40 transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />
      {/* Drawer */}
      <div
        className={`fixed right-0 top-0 bottom-0 w-[450px] bg-[#111827] text-[#10b981] border-l border-[#374151] shadow-2xl z-50 transform transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        } flex flex-col font-mono text-[11px] leading-relaxed`}
      >
        <div className="flex-shrink-0 flex items-center justify-between px-4 py-3 border-b border-[#374151] bg-[#1f2937]">
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-[#10b981]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <h2 className="text-[#f3f4f6] font-semibold text-xs tracking-wider uppercase">Runtime Terminal Logs</h2>
          </div>
          <button
            onClick={onClose}
            className="text-[#9ca3af] hover:text-white transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3" ref={scrollRef}>
          {logs.length === 0 ? (
            <div className="text-[#6b7280] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#374151] animate-pulse" />
              Awaiting subsystem activity...
            </div>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="break-words">
                <span className="text-[#6b7280]">[{new Date(log.timestamp).toLocaleTimeString()}]</span>{' '}
                <span className="text-[#3b82f6] font-semibold">{log.event}</span>{' '}
                {log.data && (
                  <span className="text-[#d1d5db]">
                    {typeof log.data === 'object' ? (
                      (() => {
                        try {
                          return JSON.stringify(log.data);
                        } catch (e) {
                          return '[Unserializable Object]';
                        }
                      })()
                    ) : (
                      String(log.data)
                    )}
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}
