import { NextResponse } from "next/server";
import { CourseRequestSchema } from "@/lib/course/schema";
import { GenerationError } from "@/lib/course/pipeline";
import { createLimiter, getStore, guestId, pipeline, requestKey } from "@/lib/service";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = CourseRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) }, { status: 400 });
  }
  const owner = (await guestId(true))!;
  const store = await getStore();
  const key = requestKey(parsed.data);

  // The same learner asking for the same course gets their existing course back without a model call.
  const existing = await store.findByRequest(owner, key);
  if (existing) return NextResponse.json({ id: existing.id, reused: true });

  const wait = createLimiter.take(owner);
  if (wait > 0) {
    return NextResponse.json({ error: `Too many courses at once. Try again in ${wait} seconds.` }, { status: 429, headers: { "Retry-After": String(wait) } });
  }

  try {
    const outline = await pipeline.outline(parsed.data);
    const row = await store.saveCourse({ ownerId: owner, requestKey: key, request: parsed.data, outline, model: pipeline.modelName });
    return NextResponse.json({ id: row.id, reused: false }, { status: 201 });
  } catch (e) {
    const status = e instanceof GenerationError ? 502 : 500;
    console.error("course generation failed", e);
    return NextResponse.json({ error: status === 502 ? "The course generator returned an unusable answer. Please try again." : "Something went wrong." }, { status });
  }
}

export async function GET() {
  const owner = await guestId(false);
  if (!owner) return NextResponse.json({ courses: [] });
  const store = await getStore();
  const rows = await store.listByOwner(owner);
  return NextResponse.json({ courses: rows.map((r) => ({ id: r.id, title: r.outline.title, level: r.level, category: r.category, createdAt: r.createdAt })) });
}
