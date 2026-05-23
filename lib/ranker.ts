import type { ScrapedSource } from "./scraper";
export interface RankedSource extends ScrapedSource { relevance: number; }

function tokenize(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((t) => t.length > 2);
}
function tfScore(queryTerms: string[], text: string) {
  const tokens = tokenize(text);
  const total = tokens.length || 1;
  return queryTerms.reduce((sum, t) => sum + tokens.filter((tok) => tok === t || tok.includes(t)).length / total, 0);
}

export function rank(query: string, srcs: ScrapedSource[], n = 6): RankedSource[] {
  const qt = tokenize(query);
  return srcs
    .map((s) => ({ ...s, relevance: Math.min(1, tfScore(qt, s.title) * 3 + tfScore(qt, s.snippet) * 1.5 + tfScore(qt, s.content)) }))
    .sort((a, b) => b.relevance - a.relevance)
    .slice(0, n);
}
