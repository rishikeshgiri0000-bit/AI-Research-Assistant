export interface SearchResult { url: string; title: string; snippet: string; }

async function searchTavily(query: string): Promise<SearchResult[]> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey || apiKey === "your_key_here") return [];
  try {
    const res = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ api_key: apiKey, query, max_results: 8, search_depth: "basic" }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.results || []).map((r: { url: string; title: string; content: string }) => ({
      url: r.url, title: r.title || r.url, snippet: r.content || "",
    }));
  } catch { return []; }
}

async function searchWikipedia(query: string): Promise<SearchResult[]> {
  try {
    const res = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=4&format=json&origin=*`,
      { signal: AbortSignal.timeout(8000) }
    );
    if (!res.ok) return [];
    const data = await res.json();
    return (data.query?.search || []).map((r: { title: string; snippet: string }) => ({
      url: `https://en.wikipedia.org/wiki/${encodeURIComponent(r.title.replace(/ /g, "_"))}`,
      title: r.title,
      snippet: r.snippet.replace(/<[^>]+>/g, ""),
    }));
  } catch { return []; }
}

export async function search(query: string): Promise<SearchResult[]> {
  const [tavily, wiki] = await Promise.all([searchTavily(query), searchWikipedia(query)]);
  const seen = new Set<string>();
  return [...tavily, ...wiki].filter((r) => {
    const k = r.url.replace(/\/$/, "").toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k); return true;
  });
}
