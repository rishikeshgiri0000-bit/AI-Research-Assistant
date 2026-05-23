import * as cheerio from "cheerio";
import type { SearchResult } from "./search";

export interface ScrapedSource extends SearchResult { content: string; }

export async function scrape(source: SearchResult): Promise<ScrapedSource> {
  try {
    const res = await fetch(source.url, {
      signal: AbortSignal.timeout(5000),
      headers: { "User-Agent": "Mozilla/5.0 (compatible; ResearchBot/1.0)" },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const $ = cheerio.load(await res.text());
    $("nav,footer,header,script,style,noscript,aside,.ad,.ads,.sidebar,.menu,.cookie,.banner").remove();
    const target = $("article,main,[role='main']").first();
    const content = (target.length ? target : $("body")).text()
      .replace(/\s+/g, " ").trim().slice(0, 800);
    return { ...source, content: content || source.snippet };
  } catch {
    return { ...source, content: source.snippet };
  }
}

export async function scrapeAll(sources: SearchResult[]): Promise<ScrapedSource[]> {
  const results = await Promise.allSettled(sources.map(scrape));
  return results
    .filter((r): r is PromiseFulfilledResult<ScrapedSource> => r.status === "fulfilled")
    .map((r) => r.value);
}
