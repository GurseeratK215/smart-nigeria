import { NextResponse } from "next/server";
import { z } from "zod";
import { getRecommendations } from "@/grpc/client";
import { getStore, guestId } from "@/lib/service";

export const runtime = "nodejs";

const Query = z.object({
  grade: z.coerce.number().min(0).max(100),
  interest: z.string().max(60).default(""),
});

/** Asks the gRPC RecommendationService for next courses, using the learner's own course history. */
export async function GET(req: Request) {
  const params = Object.fromEntries(new URL(req.url).searchParams);
  const parsed = Query.safeParse(params);
  if (!parsed.success) return NextResponse.json({ error: "grade must be a number from 0 to 100" }, { status: 400 });

  const owner = (await guestId(true))!;
  const store = await getStore();
  const history = (await store.listByOwner(owner)).map((c) => c.outline.title);

  try {
    const res = await getRecommendations({ studentId: owner, grade: parsed.data.grade, interest: parsed.data.interest, completedCourses: history, limit: 3 });
    return NextResponse.json(res);
  } catch (e) {
    console.error("recommendation service unavailable", e);
    return NextResponse.json({ error: "The recommendation service is not reachable. Start it with npm run recommender." }, { status: 503 });
  }
}
