"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { LIMITS, MODELS, SITE } from "@/config/site";
import { computeEconomics, formatTokens, formatUsd, type WorkInputs } from "@/lib/economics";
import type { Estimate } from "@/lib/estimate";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

const EXAMPLES = [
  "We get about 300 customer emails a week and two people spend most of their day answering them.",
  "Our accountant types data from supplier invoices into our system by hand.",
  "We want monthly sales reports written automatically from our Excel data.",
  "We deliver furniture and need help carrying it up stairs.",
];

interface Turn {
  id: number;
  problem: string;
  status: "loading" | "done" | "error";
  estimate?: Estimate;
  notice?: string;
  cached?: boolean;
  error?: string;
  inputs: WorkInputs;
}

declare global {
  interface Window {
    twTurnstileDone?: (token: string) => void;
    turnstile?: { reset: (el?: string | HTMLElement) => void };
  }
}

export function Estimator() {
  const [problem, setProblem] = useState("");
  const [inputs, setInputs] = useState<WorkInputs>({ tasksPerMonth: 1000, minutesPerTask: 5, hourlyCostUsd: 35 });
  const [turns, setTurns] = useState<Turn[]>([]);
  const [token, setToken] = useState<string>("");
  const nextId = useRef(1);
  const endRef = useRef<HTMLDivElement>(null);

  // Turnstile calls this global function when the visitor passes the bot check.
  useEffect(() => {
    window.twTurnstileDone = (t) => setToken(t);
    return () => {
      delete window.twTurnstileDone;
    };
  }, []);

  const busy = turns.some((t) => t.status === "loading");
  const needsToken = Boolean(TURNSTILE_SITE_KEY) && !token;
  const canSubmit = problem.trim().length >= 10 && !busy && !needsToken;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    const id = nextId.current++;
    const text = problem.trim();
    setTurns((t) => [...t, { id, problem: text, status: "loading", inputs: { ...inputs } }]);
    setProblem("");
    requestAnimationFrame(() => endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));

    try {
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ problem: text, turnstileToken: token }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      setTurns((t) =>
        t.map((x) => (x.id === id ? { ...x, status: "done", estimate: data.estimate, notice: data.notice, cached: data.cached } : x)),
      );
    } catch (err) {
      setTurns((t) => t.map((x) => (x.id === id ? { ...x, status: "error", error: (err as Error).message } : x)));
    } finally {
      // A Turnstile token can only be used once — get a fresh one for the next question.
      if (TURNSTILE_SITE_KEY) {
        setToken("");
        window.turnstile?.reset();
      }
    }
  }

  const updateTurnInputs = (id: number, patch: Partial<WorkInputs>) =>
    setTurns((t) => t.map((x) => (x.id === id ? { ...x, inputs: { ...x.inputs, ...patch } } : x)));

  return (
    <div className="rounded-2xl border border-line bg-card">
      {/* Conversation */}
      <div className="space-y-6 p-5 sm:p-6" aria-live="polite">
        <Bubble from="ai">
          Describe a task in your business that takes time today. I&apos;ll tell you if AI can help, roughly how many
          tokens it needs, what it would cost per month, and what you could save.
        </Bubble>

        {turns.map((t) => (
          <div key={t.id} className="space-y-3">
            <Bubble from="you">{t.problem}</Bubble>
            {t.status === "loading" && <Bubble from="ai"><span className="animate-pulse">Analyzing your task…</span></Bubble>}
            {t.status === "error" && (
              <Bubble from="ai">
                <span className="text-bad">{t.error}</span>
              </Bubble>
            )}
            {t.status === "done" && t.estimate && (
              <Result turn={t} onInputs={(patch) => updateTurnInputs(t.id, patch)} />
            )}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      {/* Input */}
      <form onSubmit={submit} className="border-t border-line p-5 sm:p-6">
        {turns.length === 0 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setProblem(ex)}
                className="rounded-full border border-line px-3 py-1 text-left text-xs text-ink-2 hover:border-accent hover:text-ink"
              >
                {ex.length > 60 ? ex.slice(0, 58) + "…" : ex}
              </button>
            ))}
          </div>
        )}

        <label htmlFor="problem" className="sr-only">Describe your task</label>
        <textarea
          id="problem"
          value={problem}
          onChange={(e) => setProblem(e.target.value.slice(0, LIMITS.maxProblemChars))}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          rows={3}
          placeholder="e.g. We spend hours every week answering the same customer questions by email…"
          className="w-full resize-y rounded-xl border border-line bg-paper p-3 text-base outline-none focus:border-accent"
        />

        <fieldset className="mt-3 grid gap-3 sm:grid-cols-3">
          <legend className="sr-only">Your numbers</legend>
          <NumberField label="Times per month" value={inputs.tasksPerMonth} onChange={(v) => setInputs({ ...inputs, tasksPerMonth: v })} />
          <NumberField label="Minutes each (by hand)" value={inputs.minutesPerTask} onChange={(v) => setInputs({ ...inputs, minutesPerTask: v })} />
          <NumberField label="Staff cost per hour (USD)" value={inputs.hourlyCostUsd} onChange={(v) => setInputs({ ...inputs, hourlyCostUsd: v })} />
        </fieldset>

        {TURNSTILE_SITE_KEY && (
          <>
            <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />
            <div className="cf-turnstile mt-3" data-sitekey={TURNSTILE_SITE_KEY} data-callback="twTurnstileDone" data-size="flexible" />
          </>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-ink-3">
            {problem.length}/{LIMITS.maxProblemChars} · Free · {LIMITS.perIpPerHour} estimates per hour · Don&apos;t include personal or secret data
          </p>
          <button
            type="submit"
            disabled={!canSubmit}
            className="h-11 rounded-xl bg-ink px-6 text-sm font-semibold text-paper transition disabled:opacity-40"
          >
            {busy ? "Analyzing…" : "Check my idea"}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ---------------- Pieces ---------------- */

function Bubble({ from, children }: { from: "ai" | "you"; children: React.ReactNode }) {
  const you = from === "you";
  return (
    <div className={`flex ${you ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed ${
          you ? "rounded-br-sm bg-ink text-paper" : "rounded-bl-sm bg-paper text-ink"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="block text-xs text-ink-2">
      {label}
      <input
        type="number"
        min={0}
        inputMode="decimal"
        value={Number.isFinite(value) ? value : ""}
        onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
        className="num mt-1 h-10 w-full rounded-lg border border-line bg-paper px-3 text-sm text-ink outline-none focus:border-accent"
      />
    </label>
  );
}

const VERDICT = {
  yes: { label: "Good fit for AI", icon: "✓", cls: "text-good" },
  partly: { label: "Partly — AI can help with parts of it", icon: "◐", cls: "text-warn" },
  no: { label: "Not a good fit for AI", icon: "✕", cls: "text-bad" },
};

function Result({ turn, onInputs }: { turn: Turn; onInputs: (p: Partial<WorkInputs>) => void }) {
  const e = turn.estimate!;
  const v = VERDICT[e.feasibility];
  const econ = computeEconomics(
    { model: e.model, inputTokensPerTask: e.inputTokensPerTask, outputTokensPerTask: e.outputTokensPerTask, automationShare: e.automationShare },
    turn.inputs,
  );
  const showMoney = !e.offTopic && e.feasibility !== "no";
  const contactHref = SITE.bookingUrl || `mailto:${SITE.contactEmail}?subject=${encodeURIComponent("AI project: " + turn.problem.slice(0, 60))}`;

  return (
    <div className="max-w-full rounded-2xl rounded-bl-sm border border-line bg-paper p-4 sm:p-5">
      <p className={`font-semibold ${v.cls}`}>
        <span aria-hidden className="mr-1.5">{v.icon}</span>
        {v.label}
      </p>
      <p className="mt-2 text-[15px] leading-relaxed">{e.summary}</p>

      {showMoney && (
        <>
          {e.approach.length > 0 && (
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-ink-2">
              {e.approach.map((s) => <li key={s}>{s}</li>)}
            </ol>
          )}

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Metric label="AI cost / month" value={formatUsd(econ.aiCostMonthlyUsd)} />
            <Metric label="Staff time saved" value={`${formatUsd(econ.laborSavedMonthlyUsd)}`} sub={`${Math.round(econ.hoursSavedMonthly)} h / month`} />
            <Metric label="Net saving / month" value={formatUsd(econ.netSavingMonthlyUsd)} strong />
            <Metric
              label="Return"
              value={econ.returnMultiple ? `${econ.returnMultiple >= 100 ? Math.round(econ.returnMultiple) : econ.returnMultiple.toFixed(1)}×` : "—"}
              sub="saved per $1 of AI"
            />
          </div>

          <details className="mt-3 text-sm">
            <summary className="cursor-pointer text-ink-2 hover:text-ink">How we got these numbers</summary>
            <div className="mt-2 space-y-1 text-ink-2">
              <p>
                Model: <strong className="text-ink">{MODELS[e.model].name}</strong> · per task ≈{" "}
                <span className="num">{formatTokens(e.inputTokensPerTask)}</span> tokens read +{" "}
                <span className="num">{formatTokens(e.outputTokensPerTask)}</span> tokens written ={" "}
                <span className="num">{formatUsd(econ.costPerTaskUsd)}</span>
              </p>
              <p>
                Monthly tokens: <span className="num">{formatTokens(econ.tokensMonthly)}</span> · Time AI removes after review:{" "}
                <span className="num">{Math.round(e.automationShare * 100)}%</span>
              </p>
              <p className="text-xs text-ink-3">
                Estimate only. Doesn&apos;t include one-time setup/building costs. Prices: Anthropic API list prices.
              </p>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              <NumberField label="Times per month" value={turn.inputs.tasksPerMonth} onChange={(x) => onInputs({ tasksPerMonth: x })} />
              <NumberField label="Minutes each" value={turn.inputs.minutesPerTask} onChange={(x) => onInputs({ minutesPerTask: x })} />
              <NumberField label="Cost per hour (USD)" value={turn.inputs.hourlyCostUsd} onChange={(x) => onInputs({ hourlyCostUsd: x })} />
            </div>
          </details>
        </>
      )}

      {e.risks.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm text-ink-2">
          {e.risks.map((r) => (
            <li key={r}>
              <span aria-hidden className="mr-1.5 text-warn">!</span>
              {r}
            </li>
          ))}
        </ul>
      )}

      {(turn.notice || turn.cached) && (
        <p className="mt-3 text-xs text-ink-3">{turn.notice ?? "Answered from cache — someone asked this before."}</p>
      )}

      {showMoney && (
        <a
          href={contactHref}
          target={SITE.bookingUrl ? "_blank" : undefined}
          rel="noopener noreferrer"
          className="mt-4 inline-flex h-10 items-center rounded-xl bg-accent px-4 text-sm font-semibold text-black"
        >
          Want help building this? Book a free call →
        </a>
      )}
    </div>
  );
}

function Metric({ label, value, sub, strong }: { label: string; value: string; sub?: string; strong?: boolean }) {
  return (
    <div className={`rounded-xl border p-3 ${strong ? "border-accent bg-accent-soft" : "border-line bg-card"}`}>
      <p className="text-xs text-ink-2">{label}</p>
      <p className="num mt-0.5 text-lg font-semibold">{value}</p>
      {sub && <p className="text-xs text-ink-3">{sub}</p>}
    </div>
  );
}
