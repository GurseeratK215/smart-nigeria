import { NextResponse } from "next/server";
import { GenerationError } from "@/lib/course/pipeline";
import { findVideoId } from "@/lib/youtube";
import { getStore, pipeline } from "@/lib/service";

export const runtime = "nodejs";

/** Returns one chapter's lesson, generating and storing it on first request. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string; idx: string }> }) {
  const { id, idx: rawIdx } = await ctx.params;
  const idx = Number(rawIdx);
  const store = await getStore();
  const course = await store.getCourse(id);
  if (!course || !Number.isInteger(idx) || idx < 0 || idx >= course.outline.chapters.length) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const saved = await store.getChapter(id, idx);
  if (saved) return NextResponse.json({ content: saved.content, videoId: saved.videoId }, { headers: { "Cache-Control": "private, max-age=86400" } });

  try {
    const content = await pipeline.chapter(course.requestKey, course.outline, idx, course.level);
    const videoId = course.request.includeVideo ? await findVideoId(`${course.topic} ${course.outline.chapters[idx].title}`) : null;
    const row = await store.saveChapter(id, idx, content, videoId);
    return NextResponse.json({ content: row.content, videoId: row.videoId });
  } catch (e) {
    console.error("chapter generation failed", e);
    const status = e instanceof GenerationError ? 502 : 500;
    return NextResponse.json({ error: "This lesson could not be generated. Please try again." }, { status });
  }
}
