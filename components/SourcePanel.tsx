"use client";
import { useState } from "react";
interface Source { id: string; url: string; title: string; snippet: string; relevance: number; }
export function SourcePanel({ sources }: { sources: Source[] }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="rounded-xl border border-forest-800 bg-forest-900 overflow-hidden">
      <button onClick={() => setOpen(v => !v)} className="w-full flex items-center justify-between px-4 py-3 text-forest-50 font-semibold text-sm hover:bg-forest-800 transition-colors">
        <span>Sources ({sources.length})</span>
        <span className="text-forest-400 text-xs">{open ? "▲" : "▼"}</span>
      </button>
      {open && (
        <div className="divide-y divide-forest-800">
          {sources.map((s, i) => (
            <div key={s.id} className="px-4 py-3 space-y-1">
              <div className="flex items-start gap-2">
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-forest-700 text-forest-50 text-xs font-bold flex-shrink-0 mt-0.5">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-forest-400 hover:text-forest-300 text-sm font-medium line-clamp-1 block">{s.title}</a>
                  <p className="text-forest-400 text-xs mt-0.5 line-clamp-2 opacity-80">{s.snippet}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="flex-1 h-1 bg-forest-800 rounded-full overflow-hidden">
                      <div className="h-full bg-forest-500 rounded-full" style={{ width: `${Math.round(s.relevance * 100)}%` }} />
                    </div>
                    <span className="text-forest-400 text-xs opacity-60">{Math.round(s.relevance * 100)}%</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
