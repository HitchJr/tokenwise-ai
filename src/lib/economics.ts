/**
 * The money math. Pure functions only — no network, no randomness — so they are
 * easy to test and run identically on the server and in the browser.
 *
 * Important design choice: the AI never does arithmetic. It only estimates the
 * token sizes and how much of the work can be automated. All prices and totals
 * are calculated here, so the numbers are always consistent and correct.
 */
import { MODELS, type ModelId } from "@/config/site";

export interface WorkInputs {
  tasksPerMonth: number;
  minutesPerTask: number;
  hourlyCostUsd: number;
}

export interface TokenProfile {
  model: ModelId;
  inputTokensPerTask: number;
  outputTokensPerTask: number;
  /** 0–1: share of the manual work time AI removes, after human review. */
  automationShare: number;
}

export interface Economics {
  costPerTaskUsd: number;
  aiCostMonthlyUsd: number;
  hoursSavedMonthly: number;
  laborSavedMonthlyUsd: number;
  netSavingMonthlyUsd: number;
  /** Savings divided by AI cost, e.g. 40 means every $1 on AI saves $40. */
  returnMultiple: number | null;
  tokensMonthly: number;
}

/** Rough rule for English: 1 token ≈ 4 characters ≈ 0.75 words. */
export function estimateTokens(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const byChars = trimmed.length / 4;
  const byWords = trimmed.split(/\s+/).length / 0.75;
  return Math.max(1, Math.round((byChars + byWords) / 2));
}

export function costPerTask(p: TokenProfile): number {
  const m = MODELS[p.model];
  return (p.inputTokensPerTask * m.input + p.outputTokensPerTask * m.output) / 1_000_000;
}

const clamp = (n: number, min: number, max: number) =>
  Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;

export function computeEconomics(p: TokenProfile, w: WorkInputs): Economics {
  const tasks = clamp(w.tasksPerMonth, 0, 10_000_000);
  const minutes = clamp(w.minutesPerTask, 0, 24 * 60);
  const hourly = clamp(w.hourlyCostUsd, 0, 10_000);
  const share = clamp(p.automationShare, 0, 1);

  const perTask = costPerTask(p);
  const aiCost = perTask * tasks;
  const hoursSaved = (tasks * minutes * share) / 60;
  const laborSaved = hoursSaved * hourly;

  return {
    costPerTaskUsd: perTask,
    aiCostMonthlyUsd: aiCost,
    hoursSavedMonthly: hoursSaved,
    laborSavedMonthlyUsd: laborSaved,
    netSavingMonthlyUsd: laborSaved - aiCost,
    returnMultiple: aiCost > 0 ? laborSaved / aiCost : null,
    tokensMonthly: (p.inputTokensPerTask + p.outputTokensPerTask) * tasks,
  };
}

/** Money formatting that stays readable for both $0.0004 and $120,000. */
export function formatUsd(value: number): string {
  const abs = Math.abs(value);
  const digits = abs === 0 ? 0 : abs < 0.01 ? 4 : abs < 1 ? 3 : abs < 100 ? 2 : 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function formatTokens(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 10_000) return `${Math.round(n / 1000)}k`;
  return new Intl.NumberFormat("en-US").format(Math.round(n));
}
