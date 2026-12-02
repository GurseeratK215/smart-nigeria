"use client";

import { useState } from "react";
import type { ChapterContent } from "@/lib/course/schema";

/** Loads a lesson only when the learner opens it, and a video only when they tap it. */
export function ChapterLesson({ courseId, idx }: { courseId: string; idx: number }) {
  const [state, setState] = useState<"idle" | "loading" | "error" | "ready">("idle");
  const [content, setContent] = useState<ChapterContent | null>(null);
  const [videoId, setVideoId] = useState<string | null>(null);
  const [showVideo, setShowVideo] = useState(false);

  async function load() {
    if (state === "loading" || state === "ready") return;
    setState("loading");
    const res = await fetch(`/api/courses/${courseId}/chapters/${idx}`);
    if (!res.ok) return setState("error");
    const data = await res.json();
    setContent(data.content);
    setVideoId(data.videoId);
    setState("ready");
  }

  return (
    <details onToggle={(e) => (e.currentTarget as HTMLDetailsElement).open && load()} className="group">
      <summary className="cursor-pointer text-sm text-brand">Open lesson</summary>
      <div className="mt-3 space-y-4">
        {state === "loading" && <p className="text-sm text-muted">Writing this lesson…</p>}
        {state === "error" && (
          <p className="text-sm text-red-700">
            This lesson could not load. <button className="underline" onClick={() => { setState("idle"); void load(); }}>Try again</button>
          </p>
        )}
        {content?.sections.map((s, i) => (
          <section key={i}>
            <h4 className="font-medium">{s.heading}</h4>
            <p className="mt-1 whitespace-pre-line leading-relaxed">{s.body}</p>
            {s.code && <pre className="mt-2 overflow-x-auto rounded bg-ink p-3 text-sm text-paper"><code>{s.code}</code></pre>}
          </section>
        ))}
        {videoId && !showVideo && (
          <button onClick={() => setShowVideo(true)} className="rounded border border-line px-3 py-1.5 text-sm">Load suggested video (uses data)</button>
        )}
        {videoId && showVideo && (
          <iframe className="aspect-video w-full rounded" src={`https://www.youtube-nocookie.com/embed/${videoId}`} title="Suggested video" allowFullScreen loading="lazy" />
        )}
      </div>
    </details>
  );
}
