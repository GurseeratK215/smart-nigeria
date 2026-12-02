import { index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import type { ChapterContent, CourseOutline, CourseRequest } from "../course/schema";

export const courses = pgTable(
  "courses",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id").notNull(),
    requestKey: text("request_key").notNull(),
    category: text("category").notNull(),
    topic: text("topic").notNull(),
    level: text("level").notNull(),
    request: jsonb("request").$type<CourseRequest>().notNull(),
    outline: jsonb("outline").$type<CourseOutline>().notNull(),
    model: text("model").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("courses_owner_request").on(t.ownerId, t.requestKey), index("courses_owner").on(t.ownerId)],
);

export const chapters = pgTable(
  "chapters",
  {
    courseId: text("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    idx: integer("idx").notNull(),
    content: jsonb("content").$type<ChapterContent>().notNull(),
    videoId: text("video_id"),
  },
  (t) => [primaryKey({ columns: [t.courseId, t.idx] })],
);

/** Idempotent DDL so the app runs without a separate migration step. Kept in sync with the tables above. */
export const DDL = [
  `CREATE TABLE IF NOT EXISTS courses (
    id text PRIMARY KEY,
    owner_id text NOT NULL,
    request_key text NOT NULL,
    category text NOT NULL,
    topic text NOT NULL,
    level text NOT NULL,
    request jsonb NOT NULL,
    outline jsonb NOT NULL,
    model text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS courses_owner_request ON courses (owner_id, request_key)`,
  `CREATE INDEX IF NOT EXISTS courses_owner ON courses (owner_id)`,
  `CREATE TABLE IF NOT EXISTS chapters (
    course_id text NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    idx integer NOT NULL,
    content jsonb NOT NULL,
    video_id text,
    PRIMARY KEY (course_id, idx)
  )`,
];
