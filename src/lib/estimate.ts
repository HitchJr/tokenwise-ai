/**
 * Produces an Estimate for a business problem — either from Claude (analyzeWithAI)
 * or from simple keyword rules (analyzeWithRules) when AI is unavailable or the
 * daily budget is used up. Both return exactly the same shape.
 */
import type { ModelId } from "@/config/site";
import { CATEGORIES, NOT_SUITABLE_KEYWORDS, type CategoryId } from "./categories";

export type Feasibility = "yes" | "partly" | "no";

export interface Estimate {
  feasibility: Feasibility;
  category: CategoryId;
  summary: string;
  approach: string[];
  model: ModelId;
  inputTokensPerTask: number;
  outputTokensPerTask: number;
  automationShare: number;
  risks: string[];
  /** Where the estimate came from, shown to the visitor for honesty. */
  source: "ai" | "rules";
  offTopic?: boolean;
}

const MODEL_IDS: ModelId[] = ["haiku", "sonnet", "opus"];
const CATEGORY_IDS = [...CATEGORIES.map((c) => c.id), "not-suitable"] as CategoryId[];

/* ---------------- Rule-based fallback ---------------- */

export function analyzeWithRules(problem: string): Estimate {
  const text = problem.toLowerCase();

  if (NOT_SUITABLE_KEYWORDS.some((k) => text.includes(k))) {
    return {
      feasibility: "no",
      category: "not-suitable",
      summary:
        "This sounds like physical or hands-on work. Language AI can't do it directly, but it can often help with the planning, scheduling and paperwork around it.",
      approach: [
        "Look at the admin around the job: booking, quotes, reports, invoices",
        "Use AI to draft those documents and answer routine customer questions",
      ],
      model: "haiku",
      inputTokensPerTask: 1000,
      outputTokensPerTask: 300,
      automationShare: 0.1,
      risks: ["The core physical work still needs people"],
      source: "rules",
    };
  }

  // Score each category by how many of its keywords appear.
  const scored = CATEGORIES.map((c) => ({
    c,
    score: c.keywords.filter((k) => text.includes(k)).length,
  })).sort((a, b) => b.score - a.score);
  const best = scored[0].score > 0 ? scored[0].c : CATEGORIES.find((c) => c.id === "support")!;

  return {
    feasibility: scored[0].score > 0 ? "yes" : "partly",
    category: best.id,
    summary: `This looks like a "${best.label.toLowerCase()}" task — a common and proven use of AI. Typical example: ${best.example.toLowerCase()}.`,
    approach: [
      "Start with a small pilot on real examples from your business",
      "Let AI produce a draft and have a person review it at first",
      "Measure time saved, then automate more as quality is proven",
    ],
    model: best.model,
    inputTokensPerTask: best.inputTokens,
    outputTokensPerTask: best.outputTokens,
    automationShare: best.automationShare,
    risks: ["Quick keyword-based estimate — describe the task in more detail for a sharper result"],
    source: "rules",
  };
}

/* ---------------- Validation of AI output ---------------- */

const clampInt = (v: unknown, min: number, max: number, fallback: number) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? Math.round(Math.min(max, Math.max(min, n))) : fallback;
};

const cleanText = (v: unknown, maxLen: number) =>
  typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, maxLen) : "";

const cleanList = (v: unknown, maxItems: number, maxLen: number) =>
  Array.isArray(v) ? v.map((x) => cleanText(x, maxLen)).filter(Boolean).slice(0, maxItems) : [];

/**
 * Never trust AI output blindly: check every field, clamp numbers to sane ranges,
 * and fall back to defaults. A strange answer must never break the page or the math.
 */
export function sanitizeEstimate(raw: Record<string, unknown>, problem: string): Estimate {
  const fallback = analyzeWithRules(problem);
  const feasibility = (["yes", "partly", "no"] as const).includes(raw.feasibility as Feasibility)
    ? (raw.feasibility as Feasibility)
    : fallback.feasibility;
  const category = CATEGORY_IDS.includes(raw.category as CategoryId)
    ? (raw.category as CategoryId)
    : fallback.category;
  const model = MODEL_IDS.includes(raw.model as ModelId) ? (raw.model as ModelId) : fallback.model;
  const shareRaw = typeof raw.automationShare === "number" ? raw.automationShare : fallback.automationShare;

  return {
    feasibility,
    category,
    summary: cleanText(raw.summary, 600) || fallback.summary,
    approach: cleanList(raw.approach, 4, 200).length ? cleanList(raw.approach, 4, 200) : fallback.approach,
    model,
    inputTokensPerTask: clampInt(raw.inputTokensPerTask, 10, 1_000_000, fallback.inputTokensPerTask),
    outputTokensPerTask: clampInt(raw.outputTokensPerTask, 1, 200_000, fallback.outputTokensPerTask),
    automationShare: Math.min(1, Math.max(0, shareRaw)),
    risks: cleanList(raw.risks, 3, 200),
    source: "ai",
    offTopic: raw.offTopic === true,
  };
}
