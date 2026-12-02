import { CATALOG, type CatalogCourse, type Level } from "./catalog";
import { extractInterests, normalizeInterest } from "./interest";

export interface RecommendInput {
  grade: number;
  completedCourses: string[];
  interest?: string;
  limit?: number;
}

export interface Recommendation {
  courseId: string;
  title: string;
  level: Level;
  reason: string;
  score: number;
}

const ORDER: Level[] = ["Beginner", "Intermediate", "Advanced"];

/** Grade bands: below 60 consolidate, 60 to 84 progress, 85 and above stretch. */
export function targetLevel(grade: number, history: number): Level {
  if (grade < 60) return "Beginner";
  if (grade < 85) return history >= 2 ? "Intermediate" : "Beginner";
  return history >= 2 ? "Advanced" : "Intermediate";
}

export function recommend(input: RecommendInput, catalog: CatalogCourse[] = CATALOG): { recommendations: Recommendation[]; interests: string[] } {
  if (!Number.isFinite(input.grade) || input.grade < 0 || input.grade > 100) throw new RangeError("grade must be between 0 and 100");
  const limit = Math.min(Math.max(input.limit || 3, 1), 10);
  const explicit = normalizeInterest(input.interest ?? "");
  const inferred = extractInterests(input.completedCourses);
  const interests = [...new Set([...explicit, ...inferred])];
  const weight = new Map(interests.map((k, i) => [k, explicit.includes(k) ? 3 : Math.max(2 - i * 0.25, 0.5)]));
  const done = new Set(input.completedCourses.map((t) => t.trim().toLowerCase()));
  const target = targetLevel(input.grade, input.completedCourses.length);

  const scored = catalog
    .filter((c) => !done.has(c.title.toLowerCase()))
    .map((c) => {
      const hits = c.tags.filter((t) => weight.has(t));
      const interestScore = hits.reduce((s, t) => s + weight.get(t)!, 0);
      const levelGap = Math.abs(ORDER.indexOf(c.level) - ORDER.indexOf(target));
      const score = interestScore + (levelGap === 0 ? 1.5 : levelGap === 1 ? 0.5 : -1);
      const reason = hits.length
        ? `Matches your interest in ${hits.join(" and ")}; ${c.level.toLowerCase()} level fits a grade of ${Math.round(input.grade)}.`
        : `A ${c.level.toLowerCase()} course that fits a grade of ${Math.round(input.grade)}.`;
      return { courseId: c.id, title: c.title, level: c.level, reason, score: Math.round(score * 100) / 100 };
    })
    .sort((a, b) => b.score - a.score || a.courseId.localeCompare(b.courseId));

  return { recommendations: scored.slice(0, limit), interests };
}
