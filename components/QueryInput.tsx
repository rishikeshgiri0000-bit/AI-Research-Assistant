"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function QueryInput() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault();
    const q = query.trim();
    if (!q || loading) return;
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/research", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: q }) });
      const data = await res.json();
      if (!res.ok || !data.sessionId) throw new Error(data.error || "Research failed");
      router.push(`/research/${data.sessionId}`);
    } catch(e) { setError(e instanceof Error ? e.message : "Something went wrong"); setLoading(false); }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-3">
      <div className="relative">
        <textarea value={query} onChange={e => setQuery(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSubmit(); }}}
          placeholder="Ask anything… e.g. What caused the 2008 financial crisis?" rows={3} disabled={loading}
          className="w-full rounded-2xl bg-forest-900 border border-forest-800 text-forest-50 placeholder-forest-400 text-base px-5 py-4 pr-14 outline-none focus:border-forest-500 transition-colors resize-none disabled:opacity-60" />
        <button type="submit" disabled={loading || !query.trim()}
          className="absolute right-3 bottom-3 p-2 rounded-xl bg-forest-700 hover:bg-forest-600 text-forest-50 disabled:opacity-40 transition-colors">
          {loading
            ? <span className="block w-5 h-5 border-2 border-forest-400 border-t-forest-50 rounded-full animate-spin" />
            : <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>}
        </button>
      </div>
      {error && <p className="text-red-400 text-sm text-center">{error}</p>}
      {loading && <p className="text-forest-400 text-sm text-center animate-pulse">Searching sources…</p>}
    </form>
  );
}
