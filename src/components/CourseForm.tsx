"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CATEGORIES, LEVELS } from "@/lib/course/options";

export function CourseForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const form = new FormData(e.currentTarget);
    const body = { ...Object.fromEntries(form), includeVideo: form.get("includeVideo") === "on" };
    try {
      const res = await fetch("/api/courses", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not create the course.");
      router.push(`/course/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the course.");
      setBusy(false);
    }
  }

  const field = "mt-1 w-full rounded border border-line bg-white px-3 py-2";
  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-lg border border-line bg-white p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Category
          <select name="category" className={field} defaultValue="Programming">
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="block text-sm font-medium">
          Level
          <select name="level" className={field} defaultValue="Beginner">
            {LEVELS.map((l) => <option key={l}>{l}</option>)}
          </select>
        </label>
      </div>
      <label className="block text-sm font-medium">
        Topic
        <input name="topic" required minLength={2} maxLength={80} placeholder="e.g. Python for data analysis" className={field} />
      </label>
      <label className="block text-sm font-medium">
        What do you want to be able to do? <span className="font-normal text-muted">(optional)</span>
        <textarea name="description" maxLength={400} rows={2} className={field} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Chapters
          <input name="chapters" type="number" min={1} max={10} defaultValue={5} className={field} />
        </label>
        <label className="block text-sm font-medium">
          Total hours
          <input name="hours" type="number" min={0.5} max={20} step={0.5} defaultValue={2} className={field} />
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input name="includeVideo" type="checkbox" /> Suggest one video per chapter (loads only when you tap it)
      </label>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button disabled={busy} className="rounded bg-brand px-4 py-2 font-medium text-white hover:bg-brand-dark disabled:opacity-60">
        {busy ? "Generating outline…" : "Generate course"}
      </button>
    </form>
  );
}
