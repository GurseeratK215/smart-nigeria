import { createHash } from "node:crypto";
import { SingleFlight, TtlLru } from "../cache";
import type { CourseModel } from "./llm";
import {
  canonicalRequest,
  ChapterContentSchema,
  CourseOutlineSchema,
  type ChapterContent,
  type CourseOutline,
  type CourseRequest,
} from "./schema";
import type { ZodType } from "zod";

export class GenerationError extends Error {}

/** Models sometimes wrap JSON in a markdown fence even in JSON mode. */
export function parseModelJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  return JSON.parse((fenced ? fenced[1] : text).trim());
}

async function generateValid<T>(attempt: () => Promise<string>, schema: ZodType<T>, check: (v: T) => string | null, tries: number): Promise<T> {
  let last = "";
  for (let i = 0; i < tries; i++) {
    try {
      const parsed = schema.safeParse(parseModelJson(await attempt()));
      if (!parsed.success) {
        last = parsed.error.issues.map((x) => `${x.path.join(".")}: ${x.message}`).join("; ");
        continue;
      }
      const problem = check(parsed.data);
      if (!problem) return parsed.data;
      last = problem;
    } catch (e) {
      last = e instanceof Error ? e.message : String(e);
    }
  }
  throw new GenerationError(`Model output was invalid after ${tries} attempts: ${last}`);
}

export function requestKey(req: CourseRequest): string {
  return createHash("sha256").update(canonicalRequest(req)).digest("hex").slice(0, 32);
}

export interface PipelineStats {
  modelCalls: number;
  cacheHits: number;
  coalesced: number;
}

/**
 * Generates course outlines and chapter lessons.
 * Identical requests are served from cache, and concurrent identical requests share one model call.
 */
export class CoursePipeline {
  private outlines: TtlLru<CourseOutline>;
  private chapters: TtlLru<ChapterContent>;
  private flight = new SingleFlight<unknown>();
  private tries: number;
  readonly stats: PipelineStats = { modelCalls: 0, cacheHits: 0, coalesced: 0 };

  constructor(private model: CourseModel, opts: { capacity?: number; ttlMs?: number; tries?: number } = {}) {
    const cap = opts.capacity ?? 500;
    const ttl = opts.ttlMs ?? 24 * 3600_000;
    this.outlines = new TtlLru(cap, ttl);
    this.chapters = new TtlLru(cap * 4, ttl);
    this.tries = opts.tries ?? 2;
  }

  get modelName() {
    return this.model.name;
  }

  private async cached<V>(cache: TtlLru<V>, key: string, make: () => Promise<V>): Promise<V> {
    const hit = cache.get(key);
    if (hit) {
      this.stats.cacheHits++;
      return hit;
    }
    if (this.flight.has(key)) this.stats.coalesced++;
    const value = (await this.flight.do(key, async () => {
      const v = await make();
      cache.set(key, v);
      return v;
    })) as V;
    return value;
  }

  outline(req: CourseRequest): Promise<CourseOutline> {
    return this.cached(this.outlines, "o:" + requestKey(req), () =>
      generateValid(
        () => {
          this.stats.modelCalls++;
          return this.model.outline(req);
        },
        CourseOutlineSchema,
        (o) => (o.chapters.length === req.chapters ? null : `expected ${req.chapters} chapters, got ${o.chapters.length}`),
        this.tries,
      ),
    );
  }

  chapter(courseKey: string, course: CourseOutline, index: number, level: string): Promise<ChapterContent> {
    if (index < 0 || index >= course.chapters.length) throw new GenerationError("Chapter out of range");
    return this.cached(this.chapters, `c:${courseKey}:${index}`, () =>
      generateValid(
        () => {
          this.stats.modelCalls++;
          return this.model.chapter(course, index, level);
        },
        ChapterContentSchema,
        () => null,
        this.tries,
      ),
    );
  }
}
