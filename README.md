# SmartNigeria

An AI course generator built for learners on slow or metered connections, with a gRPC recommendation service that suggests what to learn next.

## What it does

- **Course generation.** A learner picks a category, topic, level, chapter count and time budget. Gemini returns a JSON outline, which is validated with Zod (shape and chapter count) and retried once if the model's output is unusable.
- **Lessons on demand.** Each chapter's lesson is generated and stored the first time someone opens it, so nobody downloads or pays for chapters they never read. Videos are optional and load only when tapped.
- **Fewer model calls.**
  - A canonical request key makes "Python" and "  python " the same request.
  - Repeated requests are answered from an LRU/TTL cache.
  - Identical requests that arrive at the same time share one model call.
  - The database refuses a learner's duplicate courses through a unique index.
- **Rate limiting.** A per-learner token bucket allows 5 generations in a burst, then 1 every 30 seconds.
- **Recommendations over gRPC.** `proto/recommendation.proto` defines `RecommendationService.GetRecommendations`.
  - The service infers interests from the learner's course history, picks a target level from their grade and history, and returns ranked courses, each with a reason.
  - The Next.js API calls it through `@grpc/grpc-js` with a 2-second deadline.
- **Guest mode.** A random id in an httpOnly cookie. No accounts and no personal data.
- **Offline mode.** With no `GEMINI_API_KEY`, a deterministic template model produces labeled study plans, so the app runs and tests pass with no keys.

## Architecture

```
browser ── Next.js (App Router, Node runtime)
            ├─ /api/courses               CoursePipeline ── Gemini (JSON mode) | OfflineModel
            ├─ /api/courses/:id/chapters/:n  (lazy lesson generation, stored once)
            ├─ /api/recommendation  ──gRPC──▶ RecommendationService (src/grpc/server.ts)
            └─ CourseStore (Drizzle ORM) ── Postgres (DATABASE_URL) | embedded PGlite (.data/pg)
```

## Run

```bash
npm install
cp .env.example .env.local      # optional: add GEMINI_API_KEY, YOUTUBE_API_KEY, DATABASE_URL
npm run recommender             # terminal 1: gRPC service on 127.0.0.1:50051
npm run dev                     # terminal 2: http://localhost:3000
```

## Checks

```bash
npm test          # vitest: cache, rate limiter, pipeline, recommender, embedded Postgres store, live gRPC round trip
npm run typecheck
npm run lint
npm run build
```

No secrets are committed. Keys are read only from environment variables on the server.
