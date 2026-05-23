# AI Research Assistant

A Perplexity-style AI research tool built with Next.js 16 and Tailwind CSS. Type a query → the app searches multiple live sources, scrapes and ranks them, then streams a fully cited report. Follow-up questions are grounded in the same sources.
LOOM LINK:
https://www.loom.com/share/a64fae293b864736858fd1fc4184d025
---

## Architecture

```
User Query
    │
    ▼
POST /api/research  ──► 1. search.ts   → Tavily API + Wikipedia (parallel)
                         2. scraper.ts  → Cheerio extraction (5s timeout, 2000 char cap)
                         3. ranker.ts   → TF-IDF relevance score, top 6
                         4. synthesiser.ts → gemini-2.0-flash via streamText
                              │
                              ▼
                    Streaming response → ResearchPage
                              │
                    SQLite (better-sqlite3)
                    ResearchSession / Source / Message
```

### Pages
| Route | Purpose |
|---|---|
| `/` | Query input + example prompts |
| `/research/[id]` | Streaming report + source panel + follow-up chat |
| `/history` | All past sessions |

### API Routes
| Endpoint | Method | Purpose |
|---|---|---|
| `/api/research` | POST `{query}` | Create session, run pipeline, return `{sessionId}` |
| `/api/research` | POST `{sessionId}` | Stream synthesis for existing session |
| `/api/research/[id]` | GET | Fetch session + sources + messages |
| `/api/followup` | POST | Stream grounded follow-up answer |
| `/api/history` | GET | List all past sessions |

---

## Search Sources — Why Two?

**Tavily** (primary): A search API built for AI agents. Returns structured results with full page content, not just snippets. Better recall for factual queries.

**Wikipedia REST API** (secondary/fallback): Reliable, factual baseline. Always returns structured content. Used as a fallback when Tavily finds fewer than expected results, and as a grounding source for encyclopedic questions.

Both are queried in parallel via `Promise.all` and deduplicated by URL before scraping.

---

## Anti-Hallucination

Three layers prevent the model from inventing facts:

1. **Grounding prompt** — The system prompt explicitly lists all sources with their full content and instructs the model: *"Using ONLY the sources below"* and *"NEVER add facts not in the sources"*.

2. **Mandatory citations** — Every factual claim must end with `[N]` referencing a numbered source. The prompt enforces: *"Every factual claim MUST end with [N] citing the source number"*.

3. **Source-locked follow-ups** — Follow-up chat (`/api/followup`) reloads the original session's sources from the database and re-applies the same grounding constraint. No new searches are performed, so the model cannot wander outside the verified source set.

If sources do not cover a topic, the model is instructed to say so explicitly rather than extrapolate.

---

## Streaming Implementation

Streaming uses the **Vercel AI SDK** (`streamText`) with the Anthropic provider, piped through a native `ReadableStream`:

```typescript
// synthesiser.ts
const result = streamText({ model: anthropic("gemini-2.0-flash"), messages, maxTokens: 2000 });
return new ReadableStream({
  async start(ctrl) {
    for await (const chunk of (await result).textStream)
      ctrl.enqueue(encoder.encode(chunk));
    ctrl.close();
  },
});

// research/route.ts — pipe through TransformStream to capture full text for DB save
const tx = new TransformStream({
  transform(chunk, ctrl) { full += decoder.decode(chunk); ctrl.enqueue(chunk); },
  flush() { sessions.update(id, { status: "complete", report: full }); },
});
return new Response(stream.pipeThrough(tx), { headers: { "Content-Type": "text/plain" } });

// StreamingReport.tsx — client reads via fetch + ReadableStream
const reader = res.body.getReader();
while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  setReport(prev => prev + decoder.decode(value));
}
```

The stream is consumed once and saved to SQLite on flush. Subsequent visits return the cached report instantly without re-running the pipeline.

---

## Setup

### Prerequisites
- Node.js 18+
- Gemini API key ([aistudio.google.com](https://aistudio.google.com))
- Tavily API key ([tavily.com](https://tavily.com)) — free tier available

### Install & Run

```bash
# 1. Add your API keys
# Edit .env.local:
GEMINI_API_KEY=AIza...
TAVILY_API_KEY=tvly-...
DATABASE_URL="file:./dev.db"

# 2. Start development server
npm run dev
# → http://localhost:3000

# 3. Production build
npm run build && npm start
```

### Environment Variables

| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | Yes | Claude API key |
| `TAVILY_API_KEY` | Yes | Tavily search API key |
| `DATABASE_URL` | No | SQLite path (default: `file:./dev.db`) |

---

## Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16.2 (App Router, TypeScript) |
| UI | Tailwind CSS v4, custom forest theme |
| LLM | Google Gemini 2.0 Flash via Vercel AI SDK |
| Search | Tavily API + Wikipedia REST API |
| Scraping | Cheerio + native fetch |
| Database | SQLite via better-sqlite3 |
| Streaming | ReadableStream + TransformStream |
