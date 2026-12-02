import type { CourseOutline, CourseRequest } from "./schema";

export function outlinePrompt(req: CourseRequest): string {
  return [
    "You design short, practical courses for secondary and university students in Nigeria.",
    "Many learners use low-cost phones on slow or metered connections, so keep language plain and examples local where it helps.",
    `Category: ${req.category}`,
    `Topic: ${req.topic}`,
    req.description ? `Learner goal: ${req.description}` : "",
    `Level: ${req.level}`,
    `Total time: ${req.hours} hours across exactly ${req.chapters} chapters.`,
    'Return JSON: {"title": string, "description": string, "chapters": [{"title": string, "summary": string, "minutes": integer}]}.',
    "Chapter minutes must add up to the total time.",
  ]
    .filter(Boolean)
    .join("\n");
}

export function chapterPrompt(course: CourseOutline, index: number, level: string): string {
  const ch = course.chapters[index];
  return [
    `Write the lesson for chapter ${index + 1} of the course "${course.title}" (${level}).`,
    `Chapter: ${ch.title}. Scope: ${ch.summary}`,
    "Use 3 to 5 sections. Each section explains one idea in under 180 words.",
    "Include a short code example only when the topic is programming.",
    'Return JSON: {"sections": [{"heading": string, "body": string, "code"?: string}]}.',
  ].join("\n");
}
