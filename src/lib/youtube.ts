/** Finds one supporting video for a chapter. Returns null when no key is configured or the search fails. */
export async function findVideoId(query: string, apiKey = process.env.YOUTUBE_API_KEY): Promise<string | null> {
  if (!apiKey) return null;
  const url = new URL("https://www.googleapis.com/youtube/v3/search");
  url.search = new URLSearchParams({ part: "id", q: query, maxResults: "1", type: "video", safeSearch: "strict", videoEmbeddable: "true", key: apiKey }).toString();
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    const data = (await res.json()) as { items?: { id?: { videoId?: string } }[] };
    return data.items?.[0]?.id?.videoId ?? null;
  } catch {
    return null;
  }
}
