/**
 * Everything you are likely to want to change lives here: brand, contact, prices, limits.
 * No other file needs editing for day-to-day updates.
 */

export const SITE = {
  name: "TokenWise AI",
  tagline: "Know what AI can do for your business — and what it really costs.",
  /** Where "Book a call" goes. Paste your Calendly / Cal.com link here. */
  bookingUrl: process.env.NEXT_PUBLIC_BOOKING_URL ?? "",
  /** Shown as the fallback contact. Set it in .env.local so it isn't hard-coded in the repo. */
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "hello@tokenwiseai.com",
  author: "Dante Persson",
  linkedin: "https://www.linkedin.com/in/dante-persson",
};

export type ModelId = "haiku" | "sonnet" | "opus";

/**
 * Anthropic API list prices in USD per million tokens.
 * Source: platform.claude.com/docs/en/about-claude/pricing (checked Oct 2026).
 * Update these when prices change — every calculation on the site reads from here.
 */
export const MODELS: Record<ModelId, { name: string; input: number; output: number; bestFor: string }> = {
  haiku: {
    name: "Claude Haiku 4.5",
    input: 1,
    output: 5,
    bestFor: "High-volume, simple tasks: sorting, tagging, short replies, data extraction",
  },
  sonnet: {
    name: "Claude Sonnet 5.5",
    input: 2,
    output: 10,
    bestFor: "Most business work: writing, summarizing, analysis, customer support",
  },
  opus: {
    name: "Claude Opus 5.5",
    input: 4,
    output: 20,
    bestFor: "Hard reasoning: complex analysis, coding, multi-step agents",
  },
};

/** The model the estimator itself runs on — cheap and fast is plenty for this job. */
export const ESTIMATOR_MODEL = "claude-haiku-4-5-20251001";

/** Abuse protection. These numbers decide your worst-case monthly API bill. */
export const LIMITS = {
  maxProblemChars: 1000,
  maxOutputTokens: 900,
  perIpPerHour: 5,
  perIpPerDay: 15,
  /** After this many AI calls in a day (whole site), the free rule-based estimator takes over. */
  globalAiCallsPerDay: 200,
  cacheDays: 7,
};
