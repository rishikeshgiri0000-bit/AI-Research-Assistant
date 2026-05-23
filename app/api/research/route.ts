import { NextRequest, NextResponse } from "next/server";
import { sessions, sources } from "@/lib/db";
import { search } from "@/lib/search";
import { scrapeAll } from "@/lib/scraper";
import { rank } from "@/lib/ranker";
import { synthesise } from "@/lib/synthesiser";

const globalForReports = globalThis as unknown as { _reportPromises?: Map<string, Promise<string>> };
const reportPromises = globalForReports._reportPromises ?? new Map<string, Promise<string>>();
if (process.env.NODE_ENV !== "production") globalForReports._reportPromises = reportPromises;

export async function POST(req: NextRequest) {
  try {
    let body: any = {};
    try { body = await req.json(); } catch { body = {}; }

    // Mode A: stream for existing session
    if (body?.sessionId) {
      const session = sessions.findById(body.sessionId);
      if (!session) return NextResponse.json({ error: "Session not found" }, { status: 404 });
      if (session.status === "complete" && session.report) {
        const enc = new TextEncoder();
        return new Response(new ReadableStream({ start(c) { c.enqueue(enc.encode(session.report!)); c.close(); } }),
          { headers: { "Content-Type": "text/plain; charset=utf-8" } });
      }
      const inFlight = reportPromises.get(session.id);
      if (inFlight) {
        const text = await inFlight;
        return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
      }
      const ranked = sources.findBySession(session.id);
      const stream = await synthesise(session.query, ranked);
      const [clientStream, cacheStream] = stream.tee();
      const dec = new TextDecoder();
      const cachePromise = (async () => {
        let full = "";
        const reader = cacheStream.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          full += dec.decode(value, { stream: true });
        }
        sessions.update(session.id, { status: "complete", report: full });
        return full;
      })().catch((e) => {
        console.error(e);
        sessions.update(session.id, { status: "failed" });
        return "";
      }).finally(() => { reportPromises.delete(session.id); });
      reportPromises.set(session.id, cachePromise);
      return new Response(clientStream, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-cache" } });
    }

    // Mode B: new query
    const query: string = body?.query?.trim();
    if (!query) return NextResponse.json({ error: "query is required" }, { status: 400 });
    const session = sessions.create(query);
    const results = await search(query);
    if (!results.length) { sessions.update(session.id, { status: "failed" }); return NextResponse.json({ sessionId: session.id, warning: "No search results. Check TAVILY_API_KEY." }); }
    const scraped = await scrapeAll(results);
    const ranked = rank(query, scraped);
    sources.createMany(ranked.map(s => ({ url:s.url, title:s.title, snippet:s.snippet, content:s.content, relevance:s.relevance, sessionId:session.id })));
    sessions.update(session.id, { status: "processing" });
    return NextResponse.json({ sessionId: session.id });
  } catch(e) { console.error(e); return NextResponse.json({ error: "Internal server error" }, { status: 500 }); }
}
