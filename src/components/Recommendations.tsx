"use client";

import { useState } from "react";

type Rec = { courseId: string; title: string; level: string; reason: string };

export function Recommendations() {
  const [recs, setRecs] = useState<Rec[] | null>(null);
  const [interests, setInterests] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const q = new URLSearchParams(Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>);
    const res = await fetch(`/api/recommendation?${q}`);
    const data = await res.json();
    if (!res.ok) {
      setRecs(null);
      return setError(data.error);
    }
    setRecs(data.recommendations);
    setInterests(data.inferredInterests);
  }

  return (
    <section aria-labelledby="rec-h" className="rounded-lg border border-line bg-white p-5">
      <h2 id="rec-h" className="font-semibold">What should I learn next?</h2>
      <form onSubmit={onSubmit} className="mt-3 flex flex-wrap items-end gap-3 text-sm">
        <label>Latest grade (0 to 100)<input name="grade" type="number" min={0} max={100} required className="mt-1 block w-28 rounded border border-line px-2 py-1" /></label>
        <label>Interest <span className="text-muted">(optional)</span><input name="interest" maxLength={60} className="mt-1 block w-44 rounded border border-line px-2 py-1" /></label>
        <button className="rounded border border-brand px-3 py-1.5 text-brand hover:bg-brand hover:text-white">Recommend</button>
      </form>
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      {recs && (
        <div className="mt-4 text-sm">
          {interests.length > 0 && <p className="text-muted">Based on: {interests.join(", ")}</p>}
          <ul className="mt-2 space-y-2">
            {recs.map((r) => (
              <li key={r.courseId}><span className="font-medium">{r.title}</span> <span className="text-muted">({r.level})</span><br />{r.reason}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
