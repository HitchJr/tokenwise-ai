/**
 * Typical task types with realistic token sizes. Used in three places:
 *  - the "what costs more / less" table in the tokens section
 *  - the rule-based fallback estimator
 *  - as reference numbers inside the AI prompt, so its estimates stay grounded
 */
import type { ModelId } from "@/config/site";

export type CategoryId =
  | "classification"
  | "extraction"
  | "support"
  | "translation"
  | "writing"
  | "summarizing"
  | "analysis"
  | "coding-agents"
  | "not-suitable";

export interface Category {
  id: CategoryId;
  label: string;
  example: string;
  inputTokens: number;
  outputTokens: number;
  model: ModelId;
  automationShare: number;
  /** Words that suggest this category, for the fallback estimator. */
  keywords: string[];
}

export const CATEGORIES: Category[] = [
  {
    id: "classification",
    label: "Sorting & tagging",
    example: "Route incoming emails or tickets to the right team",
    inputTokens: 600,
    outputTokens: 30,
    model: "haiku",
    automationShare: 0.9,
    keywords: ["sort", "classify", "categor", "tag", "route", "triage", "prioriti", "label", "spam", "sentiment"],
  },
  {
    id: "extraction",
    label: "Data extraction",
    example: "Pull amounts and dates out of invoices or forms",
    inputTokens: 2500,
    outputTokens: 300,
    model: "haiku",
    automationShare: 0.8,
    keywords: ["invoice", "extract", "form", "receipt", "data entry", "pdf", "fill in", "parse", "scan", "order"],
  },
  {
    id: "support",
    label: "Customer support replies",
    example: "Draft answers to customer questions from your help docs",
    inputTokens: 3000,
    outputTokens: 350,
    model: "sonnet",
    automationShare: 0.6,
    keywords: ["customer", "support", "reply", "answer", "question", "chat", "ticket", "faq", "complaint", "email"],
  },
  {
    id: "translation",
    label: "Translation",
    example: "Translate product pages or manuals",
    inputTokens: 1500,
    outputTokens: 1800,
    model: "sonnet",
    automationShare: 0.75,
    keywords: ["translat", "language", "locali", "swedish", "english", "vietnamese", "german"],
  },
  {
    id: "writing",
    label: "Writing content",
    example: "Product descriptions, blog posts, sales emails",
    inputTokens: 1200,
    outputTokens: 1200,
    model: "sonnet",
    automationShare: 0.6,
    keywords: ["write", "writing", "blog", "description", "marketing", "post", "copy", "newsletter", "proposal", "content"],
  },
  {
    id: "summarizing",
    label: "Summarizing",
    example: "Turn a 30-page report or meeting transcript into key points",
    inputTokens: 15000,
    outputTokens: 600,
    model: "sonnet",
    automationShare: 0.75,
    keywords: ["summar", "meeting", "minutes", "transcript", "report", "notes", "review documents", "contract", "read"],
  },
  {
    id: "analysis",
    label: "Analysis & reports",
    example: "Analyze sales data and write a monthly report",
    inputTokens: 25000,
    outputTokens: 2500,
    model: "sonnet",
    automationShare: 0.5,
    keywords: ["analy", "insight", "forecast", "dashboard", "spreadsheet", "excel", "trend", "kpi", "research", "compare"],
  },
  {
    id: "coding-agents",
    label: "Coding & multi-step agents",
    example: "An agent that researches, uses tools and writes code",
    inputTokens: 150000,
    outputTokens: 12000,
    model: "opus",
    automationShare: 0.4,
    keywords: ["code", "program", "software", "app", "develop", "automate workflow", "agent", "integration", "script", "website"],
  },
];

/** Physical or safety-critical work that language AI can't do on its own. */
export const NOT_SUITABLE_KEYWORDS = [
  "deliver", "repair", "clean", "drive", "lift", "install", "construct", "cook", "plumb",
  "weld", "paint the", "surgery", "physical", "carry", "mow", "build a house",
];
