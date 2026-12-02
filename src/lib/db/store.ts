import { and, desc, eq, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { randomUUID } from "node:crypto";
import type { ChapterContent, CourseOutline, CourseRequest } from "../course/schema";
import { chapters, courses, DDL } from "./schema";

type Db = PgDatabase<PgQueryResultHKT>;

export type CourseRow = typeof courses.$inferSelect;

export class CourseStore {
  private constructor(private db: Db) {}

  static async open(db: Db): Promise<CourseStore> {
    for (const stmt of DDL) await db.execute(sql.raw(stmt));
    return new CourseStore(db);
  }

  /** Inserts a course, or returns the owner's existing course for the same request. */
  async saveCourse(input: { ownerId: string; requestKey: string; request: CourseRequest; outline: CourseOutline; model: string }): Promise<CourseRow> {
    const [row] = await this.db
      .insert(courses)
      .values({
        id: randomUUID(),
        ownerId: input.ownerId,
        requestKey: input.requestKey,
        category: input.request.category,
        topic: input.request.topic,
        level: input.request.level,
        request: input.request,
        outline: input.outline,
        model: input.model,
      })
      .onConflictDoNothing({ target: [courses.ownerId, courses.requestKey] })
      .returning();
    if (row) return row;
    const existing = await this.findByRequest(input.ownerId, input.requestKey);
    if (!existing) throw new Error("Course insert conflicted but no existing row was found");
    return existing;
  }

  async findByRequest(ownerId: string, requestKey: string): Promise<CourseRow | undefined> {
    const [row] = await this.db
      .select()
      .from(courses)
      .where(and(eq(courses.ownerId, ownerId), eq(courses.requestKey, requestKey)))
      .limit(1);
    return row;
  }

  async getCourse(id: string): Promise<CourseRow | undefined> {
    const [row] = await this.db.select().from(courses).where(eq(courses.id, id)).limit(1);
    return row;
  }

  async listByOwner(ownerId: string, limit = 50): Promise<CourseRow[]> {
    return this.db.select().from(courses).where(eq(courses.ownerId, ownerId)).orderBy(desc(courses.createdAt)).limit(limit);
  }

  async getChapter(courseId: string, idx: number) {
    const [row] = await this.db
      .select()
      .from(chapters)
      .where(and(eq(chapters.courseId, courseId), eq(chapters.idx, idx)))
      .limit(1);
    return row;
  }

  async saveChapter(courseId: string, idx: number, content: ChapterContent, videoId: string | null) {
    await this.db.insert(chapters).values({ courseId, idx, content, videoId }).onConflictDoNothing();
    return (await this.getChapter(courseId, idx))!;
  }
}
