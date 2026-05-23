import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { streamText } from "ai";
import type { RankedSource } from "./ranker";
import { getGeminiModelId } from "./gemini";

export async function synthesise(query: string, sources: RankedSource[]): Promise<ReadableStream<Uint8Array>> {
  const google = createGoogleGenerativeAI({ apiKey: process.env.GEMINI_API_KEY });
  const modelId = await getGeminiModelId();
  const MAX_SOURCES = 6;
  const MAX_CHARS = 600;
  const sourcesText = sources.slice(0, MAX_SOURCES).map((s, i) => {
    const raw = (s.content || s.snippet).replace(/\s+/g, " ").trim();
    const trimmed = raw.slice(0, MAX_CHARS);
    return `[${i + 1}] ${s.title} | ${s.url}\n${trimmed}`;
  }).join("\n\n");
  const prompt = `You are a research assistant. Using ONLY the sources below, write a structured report about: "${query}"

REQUIRED SECTIONS:
## Summary
## Key Findings
## Perspectives or Debate
## Limitations or Gaps

STRICT RULES:
- Every factual claim MUST end with [N] citing the source number
- NEVER add facts not in the sources
- NEVER invent or extrapolate citations
- If sources don't cover something, say so explicitly

SOURCES:
${sourcesText}`;

  const result = streamText({
    model: google(modelId),
    messages: [{ role: "user", content: prompt }],
    maxTokens: 900,
    maxRetries: 0,
  });
  const enc = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    async start(ctrl) {
      try {
        for await (const part of (await result).fullStream) {
          if (part.type === "text-delta") {
            ctrl.enqueue(enc.encode(part.textDelta));
          } else if (part.type === "error") {
            console.error(part.error);
            throw part.error;
          }
        }
        ctrl.close();
      } catch (e) {
        console.error(e);
        ctrl.error(e);
      }
    },
  });
}
