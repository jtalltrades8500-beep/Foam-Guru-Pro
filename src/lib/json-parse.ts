// Tolerant JSON extraction for model output that may be fenced or prefixed.
export function parseJsonLoose<T = unknown>(text: string): T | null {
  if (!text) return null;
  const cleaned = text.replace(/```json/gi, "```").trim();
  const candidates: string[] = [];
  const fence = cleaned.match(/```([\s\S]*?)```/);
  if (fence) candidates.push(fence[1]);
  candidates.push(cleaned);
  const first = cleaned.search(/[[{]/);
  const lastBrace = Math.max(cleaned.lastIndexOf("}"), cleaned.lastIndexOf("]"));
  if (first >= 0 && lastBrace > first) candidates.push(cleaned.slice(first, lastBrace + 1));
  for (const c of candidates) {
    try {
      return JSON.parse(c.trim()) as T;
    } catch {
      /* try next */
    }
  }
  return null;
}
