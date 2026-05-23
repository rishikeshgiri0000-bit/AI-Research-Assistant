"use client";
import { useEffect, useRef, useState } from "react";
import { CitationBadge } from "./CitationBadge";

interface Source { id: string; url: string; title: string; snippet: string; relevance: number; }
interface Props { sessionId: string; initialReport?: string | null; sources: Source[]; }

function renderCitations(text: string, sources: Source[]) {
  return text.split(/(\[\d+\])/g).map((part, idx) => {
    const m = part.match(/^\[(\d+)\]$/);
    if (m) { const s = sources[+m[1] - 1]; if (s) return <CitationBadge key={idx} number={+m[1]} url={s.url} title={s.title} />; }
    return <span key={idx}>{part}</span>;
  });
}

function mdToNodes(text: string, sources: Source[]) {
  return text.split("\n").map((line, i) => {
    if (line.startsWith("## ")) return <h2 key={i} className="text-forest-400 text-xl font-bold mt-6 mb-2 first:mt-0">{renderCitations(line.slice(3), sources)}</h2>;
    if (line.startsWith("### ")) return <h3 key={i} className="text-forest-400 text-lg font-semibold mt-4 mb-1">{renderCitations(line.slice(4), sources)}</h3>;
    if (line.startsWith("- ") || line.startsWith("* ")) return <li key={i} className="ml-5 text-forest-100 mb-1 list-disc">{renderCitations(line.slice(2), sources)}</li>;
    if (!line.trim()) return <div key={i} className="mb-1" />;
    return <p key={i} className="text-forest-100 mb-2 leading-relaxed">{renderCitations(line, sources)}</p>;
  });
}

export function StreamingReport({ sessionId, initialReport, sources }: Props) {
  const [report, setReport] = useState(initialReport || "");
  const [streaming, setStreaming] = useState(!initialReport);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (initialReport || started.current) return;
    started.current = true;
    const ctrl = new AbortController();
    (async () => {
      try {
        const res = await fetch("/api/research", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }), signal: ctrl.signal, cache: "no-store",
        });
        if (!res.ok) { setError("Failed to generate report."); return; }
        if (!res.body) {
          const text = await res.text();
          setReport(text);
          if (!text.trim()) setError("No report generated yet.");
          return;
        }
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          setReport(p => p + dec.decode(value, { stream: true }));
        }
      } catch (e: unknown) {
        if (e instanceof Error && e.name !== "AbortError") {
          console.error(e);
          setError("Failed to generate report.");
        }
      }
      finally { setStreaming(false); }
    })();
    return () => ctrl.abort();
  }, [sessionId, initialReport]);

  if (!report && streaming) {
    return (
      <div className="space-y-3 animate-pulse">
        {Array.from({length: 8}, (_, i) => <div key={i} className="h-4 bg-forest-800 rounded" style={{width:`${55+(i*7)%40}%`}} />)}
        <p className="text-forest-400 text-sm mt-4">Synthesising from sources…</p>
      </div>
    );
  }
  if (!report && error) return <p className="text-forest-400 text-sm">{error}</p>;
  if (!report && !streaming) return <p className="text-forest-400 text-sm">No report generated yet.</p>;
  return (
    <div>
      {mdToNodes(report, sources)}
      {streaming && <span className="inline-block w-2 h-4 bg-forest-400 animate-pulse ml-0.5 align-middle" />}
    </div>
  );
}
