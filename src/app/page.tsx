import Link from "next/link";
import { CourseForm } from "@/components/CourseForm";
import { Recommendations } from "@/components/Recommendations";
import { getStore, guestId, pipeline } from "@/lib/service";

export const dynamic = "force-dynamic";

export default async function Home() {
  const owner = await guestId(false);
  const courses = owner ? await (await getStore()).listByOwner(owner) : [];

  return (
    <div className="space-y-10">
      <section>
        <h1 className="text-3xl font-bold">Learn anything, one short chapter at a time.</h1>
        <p className="mt-2 max-w-prose text-muted">
          Describe what you want to learn and SmartNigeria writes a course outline. Each lesson is fetched only when you open it, and videos load only when you ask, so it works on slow and metered connections.
        </p>
        {pipeline.modelName === "offline-template" && (
          <p className="mt-3 rounded border border-amber-300 bg-amber-50 px-3 py-2 text-sm">Offline mode: no model key is configured, so courses are study-plan templates.</p>
        )}
      </section>

      <CourseForm />

      <section id="my-courses" aria-labelledby="mine-h">
        <h2 id="mine-h" className="text-xl font-semibold">My courses</h2>
        {courses.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No courses yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-white">
            {courses.map((c) => (
              <li key={c.id}>
                <Link href={`/course/${c.id}`} className="flex justify-between px-4 py-3 hover:bg-paper">
                  <span>{c.outline.title}</span>
                  <span className="text-sm text-muted">{c.category} · {c.level}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Recommendations />
    </div>
  );
}
