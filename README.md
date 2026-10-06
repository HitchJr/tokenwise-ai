# TokenWise AI

**A plain-English guide to AI for companies, with a free estimator that tells a business whether AI can solve its problem, how many tokens it needs, what it costs per month and what it could save.**

![TokenWise AI hero section](docs/screenshot-hero.png)

## What it does

- **Explains AI simply:** how language models work, what they're good at, and where to be careful.
- **Shows the business value:** six common use cases, where the savings come from, and five ways to keep costs low.
- **Teaches tokens:** a live token counter that splits your text into colored tokens and prices it on three models, plus a table of which tasks use many or few tokens.
- **Free estimator chat:** describe a task, enter volume, time and staff cost, and get a verdict, an approach, tokens per task, recommended model, monthly AI cost, net saving and return.
- **Consulting leads:** every positive estimate ends with "Book a free call".

![Estimator result](docs/screenshot-estimator.png)

## How the estimator works

```
Visitor's task ──▶ /api/estimate
                     1. input check (10–1,000 chars)        free
                     2. rate limit per visitor (5/h, 15/day) free
                     3. bot check (Cloudflare Turnstile)     free
                     4. cache (same question → same answer)  free
                     5. daily site-wide AI budget            free ── used up? ─▶ rule-based estimate
                     6. Claude Haiku 4.5 → structured JSON   ~$0.004
                                │
                     validate & clamp every field
                                │
Browser ◀── estimate ── cost math runs in economics.ts (not in the AI)
```

**Key design decision:** the AI only judges *feasibility*, *token sizes* and *how much time it saves*. All prices and totals are calculated in normal code (`src/lib/economics.ts`) from a price table. AI is bad at arithmetic, and this way the numbers are always consistent, testable and instantly updated when you change the inputs.

If the AI is missing, slow, over budget or returns something strange, the site falls back to a keyword-based estimator, so visitors always get an answer.

## Abuse protection

The worst-case monthly AI bill is controlled by settings in `src/config/site.ts`:

| Protection | Default |
|---|---|
| Max question length | 1,000 characters |
| Max AI answer length | 900 tokens |
| Per visitor | 5 per hour, 15 per day |
| Whole site | 200 AI calls per day, then the free estimator takes over |
| Cache | Identical questions reuse the answer for 7 days |
| Bot check | Cloudflare Turnstile (when keys are set) |
| Off-topic requests | Model is instructed to refuse anything that isn't a business task |
| Hard cap | Spending limit set in the Anthropic Console |

At roughly $0.003–0.004 per analysis (about 1,500 tokens read and 400 written), 200 a day is at most about **$20–25/month**, and the Console spending limit caps it regardless.

## Tech stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Anthropic SDK (Claude Haiku 4.5, forced tool use for structured output) · Upstash Redis (rate limits, budget, cache) · Cloudflare Turnstile · Vitest

## Project structure

```
src/
  config/site.ts          ← brand, contact, model prices, limits (edit here)
  app/page.tsx            ← all page sections
  app/api/estimate/       ← the protected estimator endpoint
  components/Estimator.tsx, TokenCounter.tsx
  lib/economics.ts        ← cost & savings math (pure, tested)
  lib/ai.ts               ← Claude call with JSON schema
  lib/estimate.ts         ← fallback rules + output validation
  lib/guard.ts            ← rate limits, budget, cache, bot check
  lib/categories.ts       ← typical token sizes per task type
  lib/tokenize.ts         ← teaching tokenizer for the live demo
tests/                    ← unit tests
```

## Run locally

```bash
npm install
cp .env.example .env.local   # optional: add your keys
npm run dev                  # http://localhost:3000
```

Without any keys it runs fully in demo mode. Other commands: `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`.

## Deploy

See **[docs/DEPLOY.md](docs/DEPLOY.md)** for the step-by-step guide: GitHub, Vercel, environment variables, Upstash, Turnstile, custom domain.

## Updating prices

Model prices live in `MODELS` in `src/config/site.ts`, taken from Anthropic's [pricing page](https://platform.claude.com/docs/en/about-claude/pricing) (October 2026). Change them there and every number on the site updates.

---

Built by **Dante Persson** · [LinkedIn](https://www.linkedin.com/in/dante-persson) · Code MIT licensed
