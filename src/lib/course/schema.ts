import { z } from "zod";

import { CATEGORIES, LEVELS } from "./options";

export { CATEGORIES, LEVELS };

export const CourseRequestSchema = z.object({
  category: z.enum(CATEGORIES),
  topic: z.string().trim().min(2).max(80),
  description: z.string().trim().max(400).default(""),
  level: z.enum(LEVELS),
  chapters: z.coerce.number().int().min(1).max(10),
  hours: z.coerce.number().min(0.5).max(20),
  includeVideo: z.coerce.boolean().default(false),
});
export type CourseRequest = z.infer<typeof CourseRequestSchema>;

export const ChapterOutlineSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  minutes: z.number().int().positive(),
});

export const CourseOutlineSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  chapters: z.array(ChapterOutlineSchema).min(1),
});
export type CourseOutline = z.infer<typeof CourseOutlineSchema>;

export const LessonSectionSchema = z.object({
  heading: z.string().min(1),
  body: z.string().min(1),
  code: z.string().optional(),
});

export const ChapterContentSchema = z.object({
  sections: z.array(LessonSectionSchema).min(1),
});
export type ChapterContent = z.infer<typeof ChapterContentSchema>;

/** Canonical form of a request, so equivalent requests share one cache entry. */
export function canonicalRequest(req: CourseRequest): string {
  return JSON.stringify([
    req.category,
    req.topic.trim().toLowerCase().replace(/\s+/g, " "),
    req.description.trim().toLowerCase().replace(/\s+/g, " "),
    req.level,
    req.chapters,
    req.hours,
  ]);
}
