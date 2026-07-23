import { z } from "zod";

import { DomainInputError } from "./errors";
import type { Evidence, Redaction, SourceSentence } from "./model";

const NotesInputSchema = z
  .string()
  .trim()
  .min(40, "Meeting notes must contain at least 40 characters.")
  .max(100_000, "Meeting notes cannot exceed 100,000 characters.");

const redactionRules: Array<{
  type: Redaction["type"];
  replacement: Redaction["replacement"];
  pattern: RegExp;
}> = [
  {
    type: "secret",
    replacement: "[REDACTED_SECRET]",
    pattern: /\b(?:api[_ -]?key|access[_ -]?token|secret)\s*[:=]\s*\S+/gi,
  },
  {
    type: "secret",
    replacement: "[REDACTED_SECRET]",
    pattern: /\b(?:authorization\s*:\s*)?bearer\s+[A-Za-z0-9._~+/-]{8,}/gi,
  },
  {
    type: "secret",
    replacement: "[REDACTED_SECRET]",
    pattern: /\b(?:sk|ghp|github_pat|xox[baprs])[-_A-Za-z0-9]{8,}\b/g,
  },
  {
    type: "email",
    replacement: "[REDACTED_EMAIL]",
    pattern: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
  },
  {
    type: "phone",
    replacement: "[REDACTED_PHONE]",
    pattern: /(?:\+\d{1,3}\s*)?(?:\(\d{2,4}\)|\d{2,4})[\s.-]\d{3}[\s.-]\d{4}\b/g,
  },
];

export function stableId(namespace: string, value: string): string {
  let hash = 2_166_136_261;
  const input = `${namespace}:${value}`;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }
  return `${namespace}_${(hash >>> 0).toString(36)}`;
}

export function redactSensitiveText(input: string): {
  text: string;
  redactions: Redaction[];
  count: number;
} {
  let text = input;
  const redactions: Redaction[] = [];

  for (const rule of redactionRules) {
    text = text.replace(rule.pattern, () => {
      const id = stableId("redaction", `${rule.type}:${redactions.length}`);
      redactions.push({
        id,
        type: rule.type,
        replacement: rule.replacement,
      });
      return rule.replacement;
    });
  }

  return { text, redactions, count: redactions.length };
}

function cleanLine(line: string): string {
  return line
    .replace(/^\s{0,3}#{1,6}\s+/, "")
    .replace(/^\s*(?:[-*+]|\d+[.)])\s+/, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function prepareNotes(input: string): {
  redactedText: string;
  redactions: Redaction[];
  sentences: SourceSentence[];
  format: "markdown" | "text";
} {
  let validated: string;
  try {
    validated = NotesInputSchema.parse(input);
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new DomainInputError(error.issues[0]?.message ?? "Meeting notes are invalid.");
    }
    throw error;
  }

  const { text, redactions } = redactSensitiveText(validated);
  const format: "markdown" | "text" = /(^|\n)\s*(?:#{1,6}\s|[-*+]\s|\d+[.)]\s)/.test(text)
    ? "markdown"
    : "text";
  const sentences: SourceSentence[] = [];

  text.split(/\r?\n/).forEach((rawLine, lineIndex) => {
    const line = cleanLine(rawLine);
    if (!line) return;

    const parts = line.split(/(?<=[.!?])\s+(?=[A-Z[])/).filter(Boolean);
    for (const [partIndex, part] of parts.entries()) {
      const normalized = part.trim();
      if (!normalized) continue;
      sentences.push({
        id: stableId("sentence", `${lineIndex + 1}:${partIndex}:${normalized}`),
        line: lineIndex + 1,
        text: normalized,
      });
    }
  });

  if (sentences.length === 0) {
    throw new DomainInputError("Meeting notes do not contain readable sentences.");
  }

  return {
    redactedText: text,
    redactions,
    sentences,
    format,
  };
}

export function evidenceFor(sentence: SourceSentence): Evidence {
  return {
    sentenceId: sentence.id,
    line: sentence.line,
    excerpt: sentence.text,
  };
}

export function titleCase(value: string): string {
  const trimmed = value.trim().replace(/[.!?]+$/, "");
  if (!trimmed) return trimmed;
  return `${trimmed.charAt(0).toUpperCase()}${trimmed.slice(1)}`;
}

export function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "artifact";
}
