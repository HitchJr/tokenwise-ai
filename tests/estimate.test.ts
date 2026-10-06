import { describe, expect, it } from "vitest";
import { analyzeWithRules, sanitizeEstimate } from "@/lib/estimate";
import { cacheKey } from "@/lib/guard";
import { tokenize } from "@/lib/tokenize";

describe("analyzeWithRules (free fallback)", () => {
  it("recognizes invoice data entry as extraction", () => {
    const e = analyzeWithRules("Our accountant types data from supplier invoices into our system by hand.");
    expect(e.category).toBe("extraction");
    expect(e.feasibility).toBe("yes");
    expect(e.source).toBe("rules");
  });
  it("is honest about physical work", () => {
    const e = analyzeWithRules("We deliver furniture and need help carrying it up stairs.");
    expect(e.feasibility).toBe("no");
  });
  it("says 'partly' when it can't tell", () => {
    expect(analyzeWithRules("hmm something about our stuff").feasibility).toBe("partly");
  });
});

describe("sanitizeEstimate (never trust AI output blindly)", () => {
  it("clamps wild numbers and rejects unknown values", () => {
    const e = sanitizeEstimate(
      {
        feasibility: "definitely",
        category: "magic",
        model: "gpt-9",
        inputTokensPerTask: 1e12,
        outputTokensPerTask: -5,
        automationShare: 3,
        summary: "  Lots   of   spaces  ",
        approach: ["a", "b", "c", "d", "e", "f"],
        risks: "not a list",
      },
      "We answer customer support emails",
    );
    expect(["yes", "partly", "no"]).toContain(e.feasibility);
    expect(e.category).toBe("support");
    expect(["haiku", "sonnet", "opus"]).toContain(e.model);
    expect(e.inputTokensPerTask).toBe(1_000_000);
    expect(e.outputTokensPerTask).toBe(1);
    expect(e.automationShare).toBe(1);
    expect(e.summary).toBe("Lots of spaces");
    expect(e.approach).toHaveLength(4);
    expect(e.risks).toEqual([]);
  });
});

describe("cacheKey", () => {
  it("treats the same question with different spacing/case as identical", () => {
    expect(cacheKey("Sort our  EMAILS!")).toBe(cacheKey("sort our emails"));
    expect(cacheKey("sort our emails")).not.toBe(cacheKey("sort our invoices"));
  });
});

describe("tokenize (teaching tokenizer)", () => {
  it("keeps short words whole and splits long ones", () => {
    expect(tokenize("Hi team")).toEqual(["Hi", " team"]);
    expect(tokenize("internationalization").length).toBeGreaterThan(3);
  });
  it("loses no characters", () => {
    const s = "Please summarize the attached invoice, thanks!";
    expect(tokenize(s).join("")).toBe(s);
  });
});

import { findRedisConfig } from "@/lib/guard";

describe("findRedisConfig", () => {
  it("finds Vercel integration settings with a custom prefix, ignoring the read-only token", () => {
    expect(
      findRedisConfig({
        wise_storage_KV_REST_API_READ_ONLY_TOKEN: "ro",
        wise_storage_KV_REST_API_TOKEN: "rw",
        wise_storage_KV_REST_API_URL: "https://x.upstash.io",
        wise_storage_REDIS_URL: "rediss://...",
      }),
    ).toEqual({ url: "https://x.upstash.io", token: "rw" });
  });
  it("prefers the standard Upstash names and returns null when nothing is set", () => {
    expect(findRedisConfig({ UPSTASH_REDIS_REST_URL: "https://a", UPSTASH_REDIS_REST_TOKEN: "t", KV_REST_API_URL: "https://b", KV_REST_API_TOKEN: "u" }))
      .toEqual({ url: "https://a", token: "t" });
    expect(findRedisConfig({})).toBeNull();
  });
});
