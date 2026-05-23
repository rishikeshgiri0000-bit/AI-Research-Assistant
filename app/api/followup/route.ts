import { NextRequest, NextResponse } from "next/server";
import { sessions, sources, messages } from "@/lib/db";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { streamText } from "ai";
import { getGeminiModelId } from "@/lib/gemini";

export async function POST(req: NextRequest) {
  try {
    const { sessionId, message } = await req.json();
    if (!sessionId || !message?.trim()) return NextResponse.json({ error: "sessionId and message required" }, { status: 400 });
    const session = sessions.findById(sessionId);
    if (!session) return NextResponse.json({ error: "Session not found" }, { status: 404 });
    messages.create({ role: "user", content: message, sessionId });
    const srcs = sources.findBySession(sessionId).slice(0, 6);
    const system = `You are a research assistant for "${session.query}". Use ONLY these sources:

${srcs.map((s,i)=>{
  const raw = (s.content || s.snippet).replace(/\s+/g, " ").trim();
  const trimmed = raw.slice(0, 400);
  return `[${i+1}] ${s.title} | ${s.url}\n${trimmed}`;
}).join("\n\n")}

RULES: Cite as [N]. If sources don't answer, say so.`;
    const history = messages.findBySession(sessionId).slice(-6);
    const google = createGoogleGenerativeAI({ apiKey: process.env.GEMINI_API_KEY });
    const modelId = await getGeminiModelId();
    const result = streamText({
      model: google(modelId),
      system,
      messages: history.map(m => ({ role: m.role as "user"|"assistant", content: m.content })),
      maxTokens: 400,
      maxRetries: 0,
    });
    const enc = new TextEncoder(); let full = "";
    return new Response(new ReadableStream<Uint8Array>({
      async start(ctrl) {
        try {
          for await (const part of (await result).fullStream) {
            if (part.type === "text-delta") {
              full += part.textDelta;
              ctrl.enqueue(enc.encode(part.textDelta));
            } else if (part.type === "error") {
              console.error(part.error);
              throw part.error;
            }
          }
          ctrl.close();
          messages.create({ role: "assistant", content: full, sessionId });
        } catch (e) {
          console.error(e);
          ctrl.error(e);
        }
      },
    }), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-cache" } });
  } catch(e) { console.error(e); return NextResponse.json({ error: "Internal server error" }, { status: 500 }); }
}
