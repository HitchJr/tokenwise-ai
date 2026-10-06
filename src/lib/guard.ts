/**
 * Abuse protection for the estimator: rate limits, a daily site-wide AI budget,
 * an answer cache and an optional bot check.
 *
 * Storage: if Upstash Redis env vars are set (recommended on Vercel), limits are
 * shared across all server instances. Otherwise an in-memory store is used —
 * fine for local development, but each serverless instance has its own memory,
 * so set up Upstash before going public.
 */
import { createHash } from "node:crypto";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { LIMITS } from "@/config/site";
import type { Estimate } from "./estimate";

/**
 * Find the Redis connection settings. They can arrive under different names:
 *  - UPSTASH_REDIS_REST_URL / _TOKEN       (created on upstash.com)
 *  - KV_REST_API_URL / _TOKEN              (Vercel storage integration)
 *  - <prefix>_KV_REST_API_URL / _TOKEN     (Vercel integration with a custom prefix,
 *                                           e.g. wise_storage_KV_REST_API_URL)
 * The read-only token is deliberately never used: rate limits need to write.
 */
export function findRedisConfig(env: Record<string, string | undefined>): { url: string; token: string } | null {
  if (env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN) {
    return { url: env.UPSTASH_REDIS_REST_URL, token: env.UPSTASH_REDIS_REST_TOKEN };
  }
  const urlKey = Object.keys(env).find((k) => k.endsWith("KV_REST_API_URL") && env[k]);
  if (!urlKey) return null;
  const token = env[urlKey.replace(/URL$/, "TOKEN")];
  return token ? { url: env[urlKey]!, token } : null;
}

const redisConfig = findRedisConfig(process.env);
const redis = redisConfig ? new Redis(redisConfig) : null;

/** For the status endpoint: which store is active, and does it answer? */
export async function storageStatus(): Promise<"redis" | "redis-error" | "memory"> {
  if (!redis) return "memory";
  try {
    await redis.ping();
    return "redis";
  } catch {
    return "redis-error";
  }
}

/* ---------------- In-memory fallback store ---------------- */

const memory = new Map<string, { value: unknown; expires: number }>();

function memGet<T>(key: string): T | undefined {
  const hit = memory.get(key);
  if (!hit) return undefined;
  if (hit.expires < Date.now()) {
    memory.delete(key);
    return undefined;
  }
  return hit.value as T;
}

function memIncr(key: string, ttlMs: number): number {
  const next = (memGet<number>(key) ?? 0) + 1;
  const existing = memory.get(key);
  memory.set(key, { value: next, expires: existing?.expires ?? Date.now() + ttlMs });
  return next;
}

/* ---------------- Per-visitor rate limits ---------------- */

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const hourly = redis
  ? new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(LIMITS.perIpPerHour, "1 h"), prefix: "tw:h" })
  : null;
const daily = redis
  ? new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(LIMITS.perIpPerDay, "1 d"), prefix: "tw:d" })
  : null;

export async function checkRateLimit(ip: string): Promise<{ ok: boolean; retryAfterMin?: number }> {
  if (hourly && daily) {
    const [h, d] = await Promise.all([hourly.limit(ip), daily.limit(ip)]);
    if (!h.success || !d.success) {
      const reset = Math.max(h.success ? 0 : h.reset, d.success ? 0 : d.reset);
      return { ok: false, retryAfterMin: Math.max(1, Math.ceil((reset - Date.now()) / 60000)) };
    }
    return { ok: true };
  }
  const h = memIncr(`h:${ip}`, HOUR);
  const d = memIncr(`d:${ip}`, DAY);
  if (h > LIMITS.perIpPerHour) return { ok: false, retryAfterMin: 60 };
  if (d > LIMITS.perIpPerDay) return { ok: false, retryAfterMin: 24 * 60 };
  return { ok: true };
}

/* ---------------- Site-wide daily AI budget ---------------- */

const today = () => new Date().toISOString().slice(0, 10);

/** Reserve one AI call from today's budget. Returns false when the budget is spent. */
export async function takeAiBudget(): Promise<boolean> {
  const key = `tw:budget:${today()}`;
  if (redis) {
    const used = await redis.incr(key);
    if (used === 1) await redis.expire(key, 2 * 24 * 60 * 60);
    return used <= LIMITS.globalAiCallsPerDay;
  }
  return memIncr(key, DAY) <= LIMITS.globalAiCallsPerDay;
}

/* ---------------- Answer cache ---------------- */

/** Same question (ignoring case, spacing and punctuation) → same cache key. */
export function cacheKey(problem: string): string {
  const normalized = problem.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  return "tw:cache:" + createHash("sha256").update(normalized).digest("hex").slice(0, 32);
}

export async function getCached(problem: string): Promise<Estimate | null> {
  const key = cacheKey(problem);
  if (redis) return (await redis.get<Estimate>(key)) ?? null;
  return memGet<Estimate>(key) ?? null;
}

export async function setCached(problem: string, estimate: Estimate): Promise<void> {
  const key = cacheKey(problem);
  const ttlSec = LIMITS.cacheDays * 24 * 60 * 60;
  if (redis) await redis.set(key, estimate, { ex: ttlSec });
  else memory.set(key, { value: estimate, expires: Date.now() + ttlSec * 1000 });
}

/* ---------------- Bot check (Cloudflare Turnstile) ---------------- */

export function botCheckEnabled(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY);
}

export async function verifyHuman(token: string | undefined, ip: string): Promise<boolean> {
  if (!botCheckEnabled()) return true; // not configured -> skip (local dev)
  if (!token) return false;
  const body = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY!, response: token, remoteip: ip });
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(5000),
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}
