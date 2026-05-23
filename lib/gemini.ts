const globalForGemini = globalThis as unknown as {
  _geminiModel?: string;
  _geminiModelPromise?: Promise<string>;
};

function preferredModels() {
  const envModel = process.env.GEMINI_MODEL;
  return [
    envModel,
    "gemini-1.5-flash-002",
    "gemini-1.5-flash-001",
    "gemini-1.5-flash",
    "gemini-1.5-flash-latest",
    "gemini-1.0-pro",
    "gemini-pro",
  ].filter(Boolean) as string[];
}

type ModelInfo = { name: string; methods: string[] };

async function fetchAvailableModels(): Promise<ModelInfo[]> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return [];
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
  if (!res.ok) return [];
  const data = await res.json();
  const models: ModelInfo[] = Array.isArray(data.models)
    ? data.models
        .map((m: { name?: string; supportedGenerationMethods?: string[] }) => ({
          name: (m.name || "").replace(/^models\//, ""),
          methods: Array.isArray(m.supportedGenerationMethods) ? m.supportedGenerationMethods : [],
        }))
        .filter((m: ModelInfo) => Boolean(m.name))
    : [];
  return models;
}

export async function getGeminiModelId(): Promise<string> {
  if (globalForGemini._geminiModel) return globalForGemini._geminiModel;
  if (globalForGemini._geminiModelPromise) return globalForGemini._geminiModelPromise;

  const prefs = preferredModels();
  const fallback = prefs[0] || "gemini-1.0-pro";

  globalForGemini._geminiModelPromise = (async () => {
    try {
      if (process.env.GEMINI_MODEL) return fallback;
      const available = await fetchAvailableModels();
      const supported = available.filter((m) => m.methods.includes("generateContent")).map((m) => m.name);
      const matched = prefs.find((m) => supported.includes(m));
      return matched || supported[0] || fallback;
    } catch {
      return fallback;
    }
  })();

  const selected = await globalForGemini._geminiModelPromise;
  globalForGemini._geminiModel = selected;
  return selected;
}
