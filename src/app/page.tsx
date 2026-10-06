import { MODELS, SITE, type ModelId } from "@/config/site";
import { Estimator } from "@/components/Estimator";
import { TokenCounter } from "@/components/TokenCounter";
import { CATEGORIES } from "@/lib/categories";
import { computeEconomics, costPerTask, formatTokens, formatUsd } from "@/lib/economics";

/* The hero example is calculated with the same math as the estimator, so it's honest. */
const HERO_EXAMPLE = (() => {
  const c = CATEGORIES.find((x) => x.id === "extraction")!;
  const econ = computeEconomics(
    { model: c.model, inputTokensPerTask: c.inputTokens, outputTokensPerTask: c.outputTokens, automationShare: c.automationShare },
    { tasksPerMonth: 2000, minutesPerTask: 5, hourlyCostUsd: 35 },
  );
  return econ;
})();

const contactHref = SITE.bookingUrl || `mailto:${SITE.contactEmail}?subject=${encodeURIComponent("AI for my business")}`;

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <HowItWorks />
        <BusinessValue />
        <Savings />
        <Tokens />
        <section id="estimator" className="border-t border-line py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <SectionHead
              kicker="Free estimator"
              title="Can AI solve your problem?"
              lead="Describe a task, add your numbers, and get an honest verdict with tokens, monthly cost and potential savings."
            />
            <Estimator />
          </div>
        </section>
        <Contact />
      </main>
      <Footer />
    </>
  );
}

/* ---------------- Layout pieces ---------------- */

function Nav() {
  const links = [
    ["#how", "How AI works"],
    ["#value", "Business value"],
    ["#tokens", "Tokens"],
    ["#contact", "Contact"],
  ];
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper/85 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <a href="#" className="flex items-center gap-2 font-semibold tracking-tight">
          <Logo />
          {SITE.name}
        </a>
        <div className="hidden items-center gap-6 text-sm text-ink-2 md:flex">
          {links.map(([href, label]) => (
            <a key={href} href={href} className="hover:text-ink">{label}</a>
          ))}
        </div>
        <a href="#estimator" className="rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-paper">
          Check your idea
        </a>
      </nav>
    </header>
  );
}

function Logo() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden>
      <circle cx="13" cy="13" r="12" fill="var(--accent)" />
      <circle cx="13" cy="13" r="8" fill="none" stroke="var(--ink)" strokeWidth="1.6" strokeDasharray="2.5 2.5" />
      <path d="M9 13.5l2.6 2.5L17 10.5" fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SectionHead({ kicker, title, lead }: { kicker: string; title: string; lead?: string }) {
  return (
    <div className="mb-10 max-w-2xl">
      <p className="font-mono text-xs tracking-widest text-accent-ink uppercase">{kicker}</p>
      <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h2>
      {lead && <p className="mt-3 text-lg leading-relaxed text-ink-2">{lead}</p>}
    </div>
  );
}

/* ---------------- Hero ---------------- */

function Hero() {
  const e = HERO_EXAMPLE;
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-[1.2fr_1fr]">
      <div>
        <p className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-xs text-ink-2">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" /> AI explained for business owners
        </p>
        <h1 className="mt-5 text-4xl leading-[1.08] font-semibold tracking-tight sm:text-6xl">
          Know what AI can do for your business — <span className="text-accent-ink">and what it really costs.</span>
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-2">
          No hype, no jargon. Learn how AI works, where it saves money, and how pricing by &quot;tokens&quot; works.
          Then describe your own task and get a free, honest estimate in seconds.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="#estimator" className="rounded-xl bg-ink px-5 py-3 font-semibold text-paper">Estimate my savings</a>
          <a href="#how" className="rounded-xl border border-line bg-card px-5 py-3 font-semibold">How AI works</a>
        </div>
      </div>

      <figure className="rounded-2xl border border-line bg-card p-6 shadow-[0_1px_0_var(--line),0_20px_40px_-24px_rgba(0,0,0,0.25)]">
        <figcaption className="font-mono text-xs tracking-widest text-ink-3 uppercase">Example</figcaption>
        <p className="mt-2 text-lg font-semibold">Reading 2,000 supplier invoices a month</p>
        <p className="text-sm text-ink-2">5 minutes each by hand · staff cost $35/hour</p>
        <dl className="mt-5 space-y-3">
          <Row label="AI cost per invoice" value={formatUsd(e.costPerTaskUsd)} />
          <Row label="AI cost per month" value={formatUsd(e.aiCostMonthlyUsd)} />
          <Row label="Staff hours freed up" value={`${Math.round(e.hoursSavedMonthly)} h`} />
          <div className="border-t border-line pt-3">
            <Row label="Net saving per month" value={formatUsd(e.netSavingMonthlyUsd)} big />
          </div>
        </dl>
        <p className="mt-4 text-xs text-ink-3">Calculated with Claude Haiku 4.5 list prices. Excludes setup cost.</p>
      </figure>
    </section>
  );
}

function Row({ label, value, big }: { label: string; value: string; big?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-sm text-ink-2">{label}</dt>
      <dd className={`num font-semibold ${big ? "text-2xl text-accent-ink" : ""}`}>{value}</dd>
    </div>
  );
}

/* ---------------- How AI works ---------------- */

function HowItWorks() {
  const steps = [
    {
      title: "Your words become tokens",
      text: "Text is cut into small pieces called tokens — a word, part of a word, or a punctuation mark. This is the unit AI reads, writes and charges for.",
    },
    {
      title: "It predicts, one token at a time",
      text: "A large language model has learned patterns from enormous amounts of text. It writes by predicting the most fitting next token, again and again, very fast.",
    },
    {
      title: "It only knows what it's given",
      text: "Besides its training, the AI only sees what you put in its \"context window\": your instructions, documents and conversation. Good input gives good output.",
    },
    {
      title: "Connected to your tools",
      text: "On its own it writes text. Connected to email, spreadsheets or your systems, it can read, sort, draft and update — with a person approving what matters.",
    },
  ];
  return (
    <section id="how" className="border-t border-line py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHead
          kicker="How it works"
          title="AI in four plain-English steps"
          lead="Modern AI assistants like Claude or ChatGPT are large language models. Here's what actually happens when you use one."
        />
        <ol className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} className="rounded-2xl border border-line bg-card p-5">
              <span className="font-mono text-sm text-accent-ink">0{i + 1}</span>
              <h3 className="mt-2 font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">{s.text}</p>
            </li>
          ))}
        </ol>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <List
            title="AI is great at"
            mark="✓"
            markCls="text-good"
            items={[
              "Reading and summarizing long documents",
              "Writing first drafts: emails, descriptions, reports",
              "Sorting, tagging and extracting data from text",
              "Answering questions from your own documentation",
              "Translating and adjusting tone",
            ]}
          />
          <List
            title="Be careful with"
            mark="!"
            markCls="text-warn"
            items={[
              "Exact facts it wasn't given — it can confidently be wrong",
              "Legal, medical or financial decisions without human review",
              "Physical work — it can only plan and document it",
              "Sensitive personal data — check privacy rules (GDPR) first",
              "Tasks where a mistake is very costly and hard to spot",
            ]}
          />
        </div>
      </div>
    </section>
  );
}

function List({ title, items, mark, markCls }: { title: string; items: string[]; mark: string; markCls: string }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-5">
      <h3 className="font-semibold">{title}</h3>
      <ul className="mt-3 space-y-2 text-sm text-ink-2">
        {items.map((it) => (
          <li key={it} className="flex gap-2">
            <span aria-hidden className={`font-bold ${markCls}`}>{mark}</span>
            {it}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------------- Business value ---------------- */

function BusinessValue() {
  const cases = [
    ["Customer service", "Draft replies to common questions in seconds, 24/7, so your team handles only the tricky ones."],
    ["Admin & finance", "Pull data from invoices, receipts and forms straight into your systems — no more typing."],
    ["Sales & marketing", "Personalized emails, product descriptions and social posts in your brand's voice."],
    ["Reports & analysis", "Turn spreadsheets and meeting notes into clear summaries and monthly reports."],
    ["Internal knowledge", "Let staff ask questions about policies, manuals and past projects in plain language."],
    ["Operations", "Sort incoming requests, spot problems early, and plan schedules faster."],
  ];
  return (
    <section id="value" className="border-t border-line py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHead
          kicker="Business value"
          title="What AI can bring to your business"
          lead="The biggest wins are rarely flashy. They're the repetitive, text-heavy tasks that quietly eat hours every week."
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cases.map(([t, d]) => (
            <article key={t} className="rounded-2xl border border-line bg-card p-5">
              <h3 className="font-semibold">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">{d}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- Saving money ---------------- */

function Savings() {
  const tips = [
    ["Pick the smallest model that works", "Simple tasks don't need the most powerful model. The cheapest model can cost a quarter of the top one."],
    ["Keep instructions short", "Every word you send is paid for — on every single request. Trim long, repeated instructions."],
    ["Reuse what doesn't change", "Prompt caching makes repeated input (like your FAQ) up to 90% cheaper to re-read."],
    ["Batch work that can wait", "Overnight batch processing costs 50% less than instant answers."],
    ["Keep a human in the loop", "Start with AI drafts that people approve. Automate fully once the quality is proven."],
  ];
  return (
    <section className="border-t border-line py-20">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-2">
        <div>
          <SectionHead
            kicker="Saving money"
            title="Where the savings come from"
            lead="AI usually costs cents per task. The savings come from the staff time it frees up."
          />
          <div className="rounded-2xl border border-line bg-card p-5 font-mono text-sm leading-7">
            <p className="text-ink-3">{"// the simple formula"}</p>
            <p>
              <span className="text-accent-ink">saving</span> = tasks × minutes × share automated × hourly cost
            </p>
            <p>
              <span className="text-accent-ink">AI cost</span> = tasks × tokens × price per token
            </p>
            <p className="mt-2 border-t border-line pt-2">
              <span className="font-semibold">net</span> = saving − AI cost − setup
            </p>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-ink-2">
            The &quot;share automated&quot; is the honest part: people still check the work, especially at first. A
            realistic range is 30–80% of the time saved, not 100%.
          </p>
        </div>
        <div>
          <h3 className="mb-4 font-semibold lg:mt-[106px]">Five ways to keep AI costs low</h3>
          <ol className="space-y-3">
            {tips.map(([t, d], i) => (
              <li key={t} className="flex gap-4 rounded-2xl border border-line bg-card p-4">
                <span className="num font-mono text-accent-ink">{i + 1}</span>
                <div>
                  <p className="font-semibold">{t}</p>
                  <p className="mt-1 text-sm text-ink-2">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Tokens ---------------- */

function Tokens() {
  const rows = [...CATEGORIES].sort(
    (a, b) => a.inputTokens + a.outputTokens - (b.inputTokens + b.outputTokens),
  );
  const maxTotal = Math.max(...rows.map((r) => r.inputTokens + r.outputTokens));

  return (
    <section id="tokens" className="border-t border-line py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHead
          kicker="Tokens"
          title="Tokens: the currency of AI"
          lead="AI providers don't charge per question or per month — they charge per token. Understand tokens and you understand the bill."
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.2fr] [&>*]:min-w-0">
          <div className="space-y-4">
            <Fact title="What is a token?">
              A small piece of text. In English, one token is about 4 characters or ¾ of a word, so{" "}
              <strong>1,000 tokens ≈ 750 words</strong> — about one and a half pages. Swedish, Vietnamese and other
              languages often need more tokens for the same text.
            </Fact>
            <Fact title="Reading vs writing">
              You pay for tokens the AI <strong>reads</strong> (input: your instructions and documents) and tokens it{" "}
              <strong>writes</strong> (output). Writing costs <strong>5× more</strong> than reading.
            </Fact>
            <Fact title="Prices per million tokens">
              <table className="mt-2 w-full text-left text-sm">
                <thead className="text-ink-3">
                  <tr><th className="py-1 font-medium">Model</th><th className="py-1 font-medium">Read</th><th className="py-1 font-medium">Write</th></tr>
                </thead>
                <tbody>
                  {(Object.keys(MODELS) as ModelId[]).map((id) => (
                    <tr key={id} className="border-t border-line">
                      <td className="py-1.5">{MODELS[id].name}</td>
                      <td className="num py-1.5">${MODELS[id].input}</td>
                      <td className="num py-1.5">${MODELS[id].output}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Fact>
          </div>
          <TokenCounter />
        </div>

        <h3 className="mt-14 text-xl font-semibold">What uses many tokens — and what uses few</h3>
        <p className="mt-2 max-w-2xl text-ink-2">
          Typical size of one task. The bar shows tokens per task; the last column is the cost of doing it 1,000 times
          on a suitable model.
        </p>
        <div className="mt-6 overflow-x-auto rounded-2xl border border-line bg-card">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-ink-3">
              <tr className="border-b border-line">
                <th className="px-4 py-3 font-medium">Task type</th>
                <th className="px-4 py-3 font-medium">Tokens per task (read + write)</th>
                <th className="px-4 py-3 font-medium">Model</th>
                <th className="px-4 py-3 text-right font-medium">1,000 tasks</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => {
                const total = c.inputTokens + c.outputTokens;
                const cost = costPerTask({ model: c.model, inputTokensPerTask: c.inputTokens, outputTokensPerTask: c.outputTokens, automationShare: 1 }) * 1000;
                return (
                  <tr key={c.id} className="border-b border-line last:border-0">
                    <td className="px-4 py-3">
                      <p className="font-medium">{c.label}</p>
                      <p className="text-xs text-ink-3">{c.example}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-2 w-40 rounded-full bg-[var(--line)]" aria-hidden>
                          {/* square-root scale so small tasks are still visible next to huge ones */}
                          <div className="h-2 rounded-full bg-accent" style={{ width: `${Math.max(3, Math.sqrt(total / maxTotal) * 100)}%` }} />
                        </div>
                        <span className="num whitespace-nowrap text-ink-2">
                          {formatTokens(c.inputTokens)} + {formatTokens(c.outputTokens)}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-ink-2">{MODELS[c.model].name.replace("Claude ", "")}</td>
                    <td className="num px-4 py-3 text-right font-medium">{formatUsd(cost)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <List
            title="Uses more tokens"
            mark="▲"
            markCls="text-warn"
            items={[
              "Long documents the AI must read (contracts, reports)",
              "Long answers — output costs 5× more than input",
              "Agents that work in many steps and re-read everything each step",
              "Long chat histories, which are sent again with every message",
              "Images, PDFs with pictures, and non-English text",
            ]}
          />
          <List
            title="Uses fewer tokens"
            mark="▼"
            markCls="text-good"
            items={[
              "Short yes/no or category answers",
              "Extracting a few fields from a document",
              "Short, focused instructions",
              "Starting a fresh conversation for each new task",
              "Cached instructions that are reused across requests",
            ]}
          />
        </div>
      </div>
    </section>
  );
}

function Fact({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-5">
      <h3 className="font-semibold">{title}</h3>
      <div className="mt-2 text-sm leading-relaxed text-ink-2">{children}</div>
    </div>
  );
}

/* ---------------- Contact & footer ---------------- */

function Contact() {
  return (
    <section id="contact" className="border-t border-line py-20">
      <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Found something worth automating?</h2>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-ink-2">
          Book a free 30-minute call. We&apos;ll look at your task together, check the numbers, and sketch a simple,
          low-risk pilot — no obligation.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a
            href={contactHref}
            target={SITE.bookingUrl ? "_blank" : undefined}
            rel="noopener noreferrer"
            className="rounded-xl bg-accent px-6 py-3 font-semibold text-black"
          >
            Book a free call
          </a>
          <a href="#estimator" className="rounded-xl border border-line bg-card px-6 py-3 font-semibold">
            Try the estimator first
          </a>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-line py-10 text-sm text-ink-3">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
        <p>
          © {new Date().getFullYear()} {SITE.name} · Built by{" "}
          <a href={SITE.linkedin} className="underline hover:text-ink" target="_blank" rel="noopener noreferrer">
            {SITE.author}
          </a>
        </p>
        <p>Prices: Anthropic API list prices, Oct 2026. Estimates are guidance, not quotes.</p>
      </div>
    </footer>
  );
}
