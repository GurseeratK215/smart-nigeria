import { describe, expect, it } from "vitest";
import { CoursePipeline, GenerationError, parseModelJson, requestKey } from "@/lib/course/pipeline";
import { OfflineModel, type CourseModel } from "@/lib/course/llm";
import { CourseRequestSchema, CourseOutlineSchema } from "@/lib/course/schema";

const req = CourseRequestSchema.parse({ category: "Programming", topic: "Python", level: "Beginner", chapters: 3, hours: 1 });

function scripted(outputs: string[]): CourseModel & { calls: number } {
  return {
    name: "scripted",
    calls: 0,
    async outline() {
      return outputs[Math.min(this.calls++, outputs.length - 1)];
    },
    async chapter() {
      return JSON.stringify({ sections: [{ heading: "h", body: "b" }] });
    },
  };
}

const good = JSON.stringify({ title: "T", description: "D", chapters: [1, 2, 3].map((i) => ({ title: `C${i}`, summary: "s", minutes: 20 })) });

describe("parseModelJson", () => {
  it("accepts fenced and bare JSON", () => {
    expect(parseModelJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(parseModelJson('{"a":1}')).toEqual({ a: 1 });
  });
});

describe("requestKey", () => {
  it("treats case and spacing differences as the same request", () => {
    expect(requestKey({ ...req, topic: "  PYTHON " })).toBe(requestKey(req));
    expect(requestKey({ ...req, level: "Advanced" })).not.toBe(requestKey(req));
  });
});

describe("CoursePipeline", () => {
  it("retries once when the model returns malformed output", async () => {
    const m = scripted(["not json", good]);
    const p = new CoursePipeline(m);
    expect((await p.outline(req)).chapters).toHaveLength(3);
    expect(m.calls).toBe(2);
  });

  it("rejects a wrong chapter count after retries", async () => {
    const two = JSON.stringify({ title: "T", description: "D", chapters: [{ title: "a", summary: "s", minutes: 5 }] });
    const p = new CoursePipeline(scripted([two]));
    await expect(p.outline(req)).rejects.toBeInstanceOf(GenerationError);
  });

  it("serves repeats from cache and coalesces concurrent duplicates", async () => {
    const m = scripted([good]);
    const p = new CoursePipeline(m);
    await Promise.all([p.outline(req), p.outline(req), p.outline({ ...req, topic: "python" })]);
    await p.outline(req);
    expect(m.calls).toBe(1);
    expect(p.stats.coalesced).toBe(2);
    expect(p.stats.cacheHits).toBe(1);
  });

  it("offline model produces valid outlines whose minutes add up", async () => {
    const p = new CoursePipeline(new OfflineModel());
    const o = CourseOutlineSchema.parse(await p.outline({ ...req, chapters: 7, hours: 2.5 }));
    expect(o.chapters.reduce((s, c) => s + c.minutes, 0)).toBe(150);
    const ch = await p.chapter("k", o, 6, "Beginner");
    expect(ch.sections.length).toBeGreaterThan(0);
  });
});
