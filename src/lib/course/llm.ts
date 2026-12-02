import { GoogleGenAI } from "@google/genai";
import { outlinePrompt, chapterPrompt } from "./prompt";
import type { ChapterContent, CourseOutline, CourseRequest } from "./schema";

/** A text model that returns raw JSON text. Validation happens in the pipeline, not here. */
export interface CourseModel {
  readonly name: string;
  outline(req: CourseRequest): Promise<string>;
  chapter(course: CourseOutline, index: number, level: string): Promise<string>;
}

export class GeminiModel implements CourseModel {
  readonly name: string;
  private ai: GoogleGenAI;

  constructor(apiKey: string, model = "gemini-2.5-flash") {
    this.ai = new GoogleGenAI({ apiKey });
    this.name = model;
  }

  private async json(prompt: string): Promise<string> {
    const res = await this.ai.models.generateContent({
      model: this.name,
      contents: prompt,
      config: { responseMimeType: "application/json", temperature: 0.7 },
    });
    const text = res.text;
    if (!text) throw new Error("Model returned an empty response");
    return text;
  }

  outline(req: CourseRequest) {
    return this.json(outlinePrompt(req));
  }

  chapter(course: CourseOutline, index: number, level: string) {
    return this.json(chapterPrompt(course, index, level));
  }
}

/**
 * Deterministic model for offline use, tests, and demos without an API key.
 * It produces a structured study plan, not real lesson content, and labels itself as such.
 */
export class OfflineModel implements CourseModel {
  readonly name = "offline-template";

  async outline(req: CourseRequest): Promise<string> {
    const total = Math.round(req.hours * 60);
    const base = Math.floor(total / req.chapters);
    const stages = ["Foundations of", "Core ideas in", "Working with", "Practice:", "Applying", "Projects in", "Going deeper into", "Patterns in", "Review of", "Next steps in"];
    const outline: CourseOutline = {
      title: `${req.topic} (${req.level})`,
      description: `A ${req.chapters}-chapter ${req.level.toLowerCase()} course on ${req.topic}. Offline template: connect a model for full lessons.`,
      chapters: Array.from({ length: req.chapters }, (_, i) => ({
        title: `${stages[i % stages.length]} ${req.topic}`,
        summary: `Chapter ${i + 1} of ${req.chapters} in ${req.category}.`,
        minutes: i === req.chapters - 1 ? total - base * (req.chapters - 1) : base,
      })),
    };
    return JSON.stringify(outline);
  }

  async chapter(course: CourseOutline, index: number): Promise<string> {
    const ch = course.chapters[index];
    const content: ChapterContent = {
      sections: [
        { heading: "What this chapter covers", body: ch.summary },
        { heading: "Study plan", body: `Spend about ${ch.minutes} minutes. Read, then write down three questions you still have.` },
        { heading: "Note", body: "This lesson was produced by the offline template generator. Set GEMINI_API_KEY for generated lessons." },
      ],
    };
    return JSON.stringify(content);
  }
}

export function modelFromEnv(): CourseModel {
  const key = process.env.GEMINI_API_KEY;
  return key ? new GeminiModel(key, process.env.GEMINI_MODEL || undefined) : new OfflineModel();
}
