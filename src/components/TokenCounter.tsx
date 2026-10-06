"use client";

import { useMemo, useState } from "react";
import { MODELS, type ModelId } from "@/config/site";
import { formatUsd } from "@/lib/economics";
import { tokenize } from "@/lib/tokenize";

const SAMPLE =
  "Hi team, please summarize the attached invoice and flag anything unusual before Friday. Thanks!";

/** Type text, see it split into tokens, and see what it would cost per model. */
export function TokenCounter() {
  const [text, setText] = useState(SAMPLE);
  const tokens = useMemo(() => tokenize(text), [text]);
  const n = tokens.length;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <div className="rounded-2xl border border-line bg-card p-5 sm:p-6">
      <label htmlFor="token-input" className="text-sm font-medium text-ink-2">
        Type or paste any text
      </label>
      <textarea
        id="token-input"
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, 4000))}
        rows={3}
        className="mt-2 w-full resize-y rounded-xl border border-line bg-paper p-3 text-base outline-none focus:border-accent"
      />

      <div aria-hidden className="mt-4 min-h-12 rounded-xl border border-dashed border-line p-3 font-mono text-sm leading-7 whitespace-pre-wrap">
        {tokens.map((t, i) => (
          <span key={i} className="tok">{t}</span>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
        <p>
          <span className="num text-2xl font-semibold">{n}</span>{" "}
          <span className="text-ink-2">tokens (approx.)</span>
        </p>
        <p className="self-end text-ink-3">
          {words} words · {text.length} characters
        </p>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[420px] text-left text-sm">
          <thead className="text-ink-3">
            <tr className="border-b border-line">
              <th className="py-2 font-medium">Model</th>
              <th className="py-2 font-medium">If AI reads this</th>
              <th className="py-2 font-medium">If AI writes this</th>
              <th className="py-2 font-medium">Writing it 10,000×</th>
            </tr>
          </thead>
          <tbody>
            {(Object.keys(MODELS) as ModelId[]).map((id) => {
              const m = MODELS[id];
              return (
                <tr key={id} className="border-b border-line last:border-0">
                  <td className="py-2">{m.name}</td>
                  <td className="num py-2">{formatUsd((n * m.input) / 1e6)}</td>
                  <td className="num py-2">{formatUsd((n * m.output) / 1e6)}</td>
                  <td className="num py-2 font-medium">{formatUsd((n * m.output * 10_000) / 1e6)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-ink-3">
        This demo splits text the way models roughly do. Real counts vary a little by model.
      </p>
    </div>
  );
}
