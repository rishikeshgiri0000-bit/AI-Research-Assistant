"use client";
import { useState, useRef, useEffect } from "react";

interface Msg { role: "user" | "assistant"; content: string; }
interface Props { sessionId: string; initialMessages?: Msg[]; }

export function FollowupChat({ sessionId, initialMessages = [] }: Props) {
  const [msgs, setMsgs] = useState<Msg[]>(initialMessages);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    setMsgs(p => [...p, { role: "user", content: text }]);
    setLoading(true);
    try {
      const res = await fetch("/api/followup", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, message: text }),
      });
      if (!res.ok) {
        setMsgs(p => [...p, { role: "assistant", content: "Sorry, something went wrong." }]);
        return;
      }
      if (!res.body) {
        const textOut = await res.text();
        setMsgs(p => [...p, { role: "assistant", content: textOut || "Sorry, something went wrong." }]);
        return;
      }
      setMsgs(p => [...p, { role: "assistant", content: "" }]);
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = dec.decode(value, { stream: true });
        setMsgs(p => {
          const c = [...p];
          const last = c[c.length - 1];
          c[c.length - 1] = { role: "assistant", content: (last?.content ?? "") + chunk };
          return c;
        });
      }
    } catch(e) {
      console.error(e);
      setMsgs(p => [...p, { role: "assistant", content: "Sorry, something went wrong." }]);
    } finally { setLoading(false); }
  }

  return (
    <div className="rounded-xl border border-forest-800 bg-forest-900 overflow-hidden">
      <div className="px-4 py-3 border-b border-forest-800">
        <h3 className="text-forest-50 font-semibold text-sm">Ask a follow-up</h3>
      </div>
      {msgs.length > 0 && (
        <div className="max-h-80 overflow-y-auto p-4 space-y-3">
          {msgs.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[80%] rounded-lg px-3 py-2 text-sm leading-relaxed ${m.role === "user" ? "bg-forest-700 text-forest-50" : "bg-forest-800 text-forest-100"}`}>
                {m.content || <span className="inline-block w-2 h-3 bg-forest-400 animate-pulse" />}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      )}
      <div className="p-3 border-t border-forest-800 flex gap-2">
        <textarea value={input} onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }}}
          placeholder="Ask about this topic…" rows={2} disabled={loading}
          className="flex-1 resize-none rounded-lg bg-forest-800 border border-forest-700 text-forest-50 placeholder-forest-400 text-sm px-3 py-2 outline-none focus:border-forest-500 transition-colors disabled:opacity-50" />
        <button onClick={send} disabled={loading || !input.trim()}
          className="px-4 py-2 rounded-lg bg-forest-700 hover:bg-forest-600 text-forest-50 text-sm font-medium disabled:opacity-40 transition-colors self-end">
          {loading ? "…" : "Send"}
        </button>
      </div>
    </div>
  );
}
