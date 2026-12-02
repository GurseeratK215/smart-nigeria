import "server-only";
import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import { CoursePipeline, requestKey } from "./course/pipeline";
import { modelFromEnv } from "./course/llm";
import { RateLimiter } from "./ratelimit";
import { getStore } from "./db";

const g = globalThis as unknown as { __snPipeline?: CoursePipeline; __snLimiter?: RateLimiter };

export const pipeline = (g.__snPipeline ??= new CoursePipeline(modelFromEnv()));
/** 5 course generations per learner burst, refilling one every 30 seconds. */
export const createLimiter = (g.__snLimiter ??= new RateLimiter(5, 1 / 30));

export const GUEST_COOKIE = "sn_guest";

/** Guest identity: a random id in an httpOnly cookie. No personal data is collected. */
export async function guestId(create: boolean): Promise<string | null> {
  const jar = await cookies();
  const existing = jar.get(GUEST_COOKIE)?.value;
  if (existing && /^[0-9a-f-]{36}$/.test(existing)) return existing;
  if (!create) return null;
  const id = randomUUID();
  jar.set(GUEST_COOKIE, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 365, path: "/" });
  return id;
}

export { getStore, requestKey };
