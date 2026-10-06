/**
 * POST /api/estimate  { problem: string, turnstileToken?: string }
 *
 * Order of checks matters: the cheapest checks run first, and nothing reaches
 * the paid AI unless it passed every one of them.
 *   1. valid input + length cap        (free)
 *   2. per-visitor rate limit          (free)
 *   3. bot check                       (free)
 *   4. cache                           (free — same question answered before)
 *   5. site-wide daily AI budget       (free — otherwise use rules)
 *   6. Claude                          (paid, a fraction of a cent)
 */
import { headers } from "next/headers";
import { LIMITS } from "@/config/site";
import { aiAvailable, analyzeWithAI } from "@/lib/ai";
import { analyzeWithRules, type Estimate } from "@/lib/estimate";
import { checkRateLimit, getCached, setCached, takeAiBudget, verifyHuman } from "@/lib/guard";

export interface EstimateResponse {
  estimate: Estimate;
  cached: boolean;
  /** Why the free rule-based estimate was used, if it was. */
  notice?: string;
}

async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { problem?: unknown; turnstileToken?: unknown } | null;
  const problem = typeof body?.problem === "string" ? body.problem.trim() : "";

  if (problem.length < 10) {
    return Response.json({ error: "Please describe the task in a sentence or two." }, { status: 400 });
  }
  if (problem.length > LIMITS.maxProblemChars) {
    return Response.json(
      { error: `Please keep it under ${LIMITS.maxProblemChars} characters.` },
      { status: 400 },
    );
  }

  const ip = await clientIp();
  const limit = await checkRateLimit(ip);
  if (!limit.ok) {
    return Response.json(
      { error: `You've reached the limit for free estimates. Try again in about ${limit.retryAfterMin} minutes.` },
      { status: 429 },
    );
  }

  const token = typeof body?.turnstileToken === "string" ? body.turnstileToken : undefined;
  if (!(await verifyHuman(token, ip))) {
    return Response.json({ error: "Bot check failed. Please reload the page and try again." }, { status: 403 });
  }

  const cached = await getCached(problem);
  if (cached) return Response.json({ estimate: cached, cached: true } satisfies EstimateResponse);

  if (!aiAvailable()) {
    return Response.json({
      estimate: analyzeWithRules(problem),
      cached: false,
      notice: "Demo mode: quick rule-based estimate (AI analysis isn't switched on yet).",
    } satisfies EstimateResponse);
  }

  if (!(await takeAiBudget())) {
    return Response.json({
      estimate: analyzeWithRules(problem),
      cached: false,
      notice: "Today's AI analyses are used up, so this is a quick rule-based estimate. Try again tomorrow for a full analysis.",
    } satisfies EstimateResponse);
  }

  try {
    const estimate = await analyzeWithAI(problem);
    if (!estimate.offTopic) await setCached(problem, estimate);
    return Response.json({ estimate, cached: false } satisfies EstimateResponse);
  } catch (err) {
    console.error("AI estimate failed:", err);
    return Response.json({
      estimate: analyzeWithRules(problem),
      cached: false,
      notice: "The AI didn't respond in time, so this is a quick rule-based estimate.",
    } satisfies EstimateResponse);
  }
}
