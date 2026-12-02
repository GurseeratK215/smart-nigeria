import { describe, expect, it } from "vitest";
import { openDatabase } from "@/lib/db";
import { CourseStore } from "@/lib/db/store";
import { CourseRequestSchema } from "@/lib/course/schema";

const request = CourseRequestSchema.parse({ category: "Science", topic: "Solar power", level: "Beginner", chapters: 1, hours: 1 });
const outline = { title: "Solar", description: "d", chapters: [{ title: "c", summary: "s", minutes: 60 }] };

describe("CourseStore (embedded Postgres)", () => {
  it("dedupes a learner's identical requests and stores chapters once", async () => {
    const store = await CourseStore.open(await openDatabase({ url: "", dataDir: "memory" }));
    const a = await store.saveCourse({ ownerId: "u1", requestKey: "k", request, outline, model: "m" });
    const b = await store.saveCourse({ ownerId: "u1", requestKey: "k", request, outline, model: "m" });
    const other = await store.saveCourse({ ownerId: "u2", requestKey: "k", request, outline, model: "m" });
    expect(b.id).toBe(a.id);
    expect(other.id).not.toBe(a.id);
    expect(await store.listByOwner("u1")).toHaveLength(1);

    const first = await store.saveChapter(a.id, 0, { sections: [{ heading: "h", body: "first" }] }, null);
    const second = await store.saveChapter(a.id, 0, { sections: [{ heading: "h", body: "second" }] }, null);
    expect(second.content.sections[0].body).toBe(first.content.sections[0].body);
  });
});
