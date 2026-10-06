import { describe, expect, it } from "vitest";
import { computeEconomics, costPerTask, estimateTokens, formatUsd } from "@/lib/economics";

describe("costPerTask", () => {
  it("prices input and output separately using the model's rates", () => {
    // Haiku: $1 per 1M input, $5 per 1M output
    expect(costPerTask({ model: "haiku", inputTokensPerTask: 1_000_000, outputTokensPerTask: 0, automationShare: 1 })).toBe(1);
    expect(costPerTask({ model: "haiku", inputTokensPerTask: 0, outputTokensPerTask: 1_000_000, automationShare: 1 })).toBe(5);
    expect(costPerTask({ model: "opus", inputTokensPerTask: 2000, outputTokensPerTask: 500, automationShare: 1 })).toBeCloseTo(0.018);
  });
});

describe("computeEconomics", () => {
  it("computes AI cost, time saved and net saving", () => {
    const e = computeEconomics(
      { model: "haiku", inputTokensPerTask: 2500, outputTokensPerTask: 300, automationShare: 0.8 },
      { tasksPerMonth: 2000, minutesPerTask: 5, hourlyCostUsd: 35 },
    );
    expect(e.costPerTaskUsd).toBeCloseTo(0.004);
    expect(e.aiCostMonthlyUsd).toBeCloseTo(8);
    expect(e.hoursSavedMonthly).toBeCloseTo(133.33, 1);
    expect(e.laborSavedMonthlyUsd).toBeCloseTo(4666.67, 1);
    expect(e.netSavingMonthlyUsd).toBeCloseTo(4658.67, 1);
    expect(e.tokensMonthly).toBe(5_600_000);
  });

  it("never produces nonsense from bad inputs", () => {
    const e = computeEconomics(
      { model: "sonnet", inputTokensPerTask: 1000, outputTokensPerTask: 100, automationShare: 7 },
      { tasksPerMonth: -50, minutesPerTask: Number.NaN, hourlyCostUsd: 40 },
    );
    expect(e.aiCostMonthlyUsd).toBe(0);
    expect(e.laborSavedMonthlyUsd).toBe(0);
    expect(e.returnMultiple).toBeNull();
  });
});

describe("helpers", () => {
  it("estimates roughly 4 characters per token", () => {
    expect(estimateTokens("")).toBe(0);
    const t = estimateTokens("The quick brown fox jumps over the lazy dog near the river bank.");
    expect(t).toBeGreaterThan(12);
    expect(t).toBeLessThan(20);
  });
  it("formats tiny and large amounts readably", () => {
    expect(formatUsd(0.0042)).toBe("$0.0042");
    expect(formatUsd(8)).toBe("$8.00");
    expect(formatUsd(4658.67)).toBe("$4,659");
  });
});
