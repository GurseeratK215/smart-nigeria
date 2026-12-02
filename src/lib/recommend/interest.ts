/** Keyword vocabulary for inferring interests from course titles. */
export const INTEREST_KEYWORDS: Record<string, string[]> = {
  programming: ["python", "java", "javascript", "code", "coding", "programming", "software", "c++", "typescript", "algorithm"],
  python: ["python"],
  web: ["web", "html", "css", "javascript", "website", "frontend", "react"],
  data: ["data", "analytics", "analysis", "statistics", "spreadsheet", "excel", "sql", "dataset"],
  ai: ["ai", "artificial intelligence", "machine learning", "ml", "neural", "deep learning", "llm", "nlp"],
  robotics: ["robot", "robotics", "arduino", "drone"],
  electronics: ["electronics", "circuit", "sensor", "microcontroller", "arduino", "solar"],
  systems: ["operating system", "network", "linux", "cloud", "computer architecture", "systems"],
  math: ["math", "algebra", "calculus", "geometry", "probability", "statistics", "linear algebra"],
  science: ["physics", "chemistry", "biology", "science", "energy"],
  agriculture: ["farm", "farming", "agriculture", "crop", "soil", "livestock"],
  business: ["business", "marketing", "finance", "entrepreneur", "accounting", "sales"],
  health: ["health", "medicine", "nutrition", "epidemiology", "nursing"],
};

function matches(text: string, keyword: string): boolean {
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9+])${escaped}($|[^a-z0-9+])`).test(text);
}

/** Returns interests ranked by how many titles mention them (ties broken alphabetically). */
export function extractInterests(titles: string[]): string[] {
  const counts = new Map<string, number>();
  for (const raw of titles) {
    const text = raw.toLowerCase();
    for (const [interest, words] of Object.entries(INTEREST_KEYWORDS)) {
      if (words.some((w) => matches(text, w))) counts.set(interest, (counts.get(interest) ?? 0) + 1);
    }
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([k]) => k);
}

/** Maps a free-text interest such as "Machine Learning" onto the vocabulary. */
export function normalizeInterest(interest: string): string[] {
  const text = interest.trim().toLowerCase();
  if (!text) return [];
  if (text in INTEREST_KEYWORDS) return [text];
  return extractInterests([text]);
}
