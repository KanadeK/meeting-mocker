import { DomainInputError } from "./errors";
import {
  ProjectSchema,
  type Action,
  type Constraint,
  type Evidence,
  type FormField,
  type Issue,
  type ObjectEntity,
  type OpenQuestion,
  type Page,
  type Project,
  type Role,
  type SourceSentence,
} from "./model";
import { evidenceFor, prepareNotes, slugify, stableId, titleCase } from "./text";

export interface GenerateProjectOptions {
  now?: () => string;
}

const actionPattern =
  /^([A-Z][A-Za-z -]{1,40}?)\s+(?:(must|can|should|will|needs?\s+to)\s+)?(submits?|creates?|reviews?|approves?|rejects?|edits?|registers?|requests?|selects?|uploads?|assigns?|notifies?|checks?|confirms?|cancels?|views?|manages?|records?|sends?|receives?)\s+(.+?)[.!?]?$/i;

const submittingVerbs = new Set(["submit", "create", "register", "request", "upload", "record"]);

function singularize(value: string): string {
  return value
    .replace(/\brequests\b/i, "request")
    .replace(/\bforms\b/i, "form")
    .replace(/\brecords\b/i, "record")
    .replace(/\bregistrations\b/i, "registration");
}

function normalizeVerb(value: string): string {
  const lower = value.toLowerCase();
  if (lower.endsWith("ies")) return `${lower.slice(0, -3)}y`;
  return lower.endsWith("s") ? lower.slice(0, -1) : lower;
}

function parseTarget(remainder: string): string {
  const withoutArticle = remainder.replace(/^(?:an|a|the)\s+/i, "");
  const target = withoutArticle
    .split(/\s+(?:with|within|over|under|when|if|for|using|before|after)\s+/i)[0]
    ?.replace(/^(?:submitted|new|existing)\s+/i, "")
    .trim();
  return titleCase(singularize(target || "workflow item"));
}

function listParts(value: string): string[] {
  return value
    .replace(/\band\b/gi, ",")
    .split(",")
    .map((item) =>
      item
        .trim()
        .replace(/^(?:an|a|the)\s+/i, "")
        .replace(/[.!?]+$/, ""),
    )
    .filter((item) => item.length > 1);
}

function fieldsFromSentence(sentence: string): string[] {
  const withMatch = sentence.match(/\bwith\s+(.+?)(?:[.!?]|$)/i);
  if (!withMatch?.[1]) return [];
  return listParts(withMatch[1]).map(titleCase);
}

function fieldType(label: string): FormField["inputType"] {
  const lower = label.toLowerCase();
  if (lower.includes("attachment") || lower.includes("evidence") || lower.includes("file")) {
    return "file";
  }
  if (lower.includes("email")) return "email";
  if (lower.includes("date") || lower.includes("day")) return "date";
  if (lower.includes("amount") || lower.includes("price") || lower.includes("quantity")) {
    return "number";
  }
  if (lower.includes("reason") || lower.includes("description") || lower.includes("details")) {
    return "textarea";
  }
  return "text";
}

function uniqueEvidence(items: Evidence[]): Evidence[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.sentenceId)) return false;
    seen.add(item.sentenceId);
    return true;
  });
}

function extractRoles(sentences: SourceSentence[]): Role[] {
  const roleMap = new Map<string, Role>();

  const addRole = (label: string, evidence: Evidence, responsibility?: string) => {
    const normalized = titleCase(label);
    const key = normalized.toLowerCase();
    const existing = roleMap.get(key);
    if (existing) {
      existing.evidence = uniqueEvidence([...existing.evidence, evidence]);
      if (responsibility && !existing.responsibilities.includes(responsibility)) {
        existing.responsibilities.push(responsibility);
      }
      return;
    }
    roleMap.set(key, {
      id: stableId("role", key),
      kind: "role",
      label: normalized,
      responsibilities: responsibility ? [responsibility] : [],
      evidence: [evidence],
      inferred: false,
    });
  };

  for (const sentence of sentences) {
    const declared = sentence.text.match(/^(?:roles?|actors?|participants?)\s*:\s*(.+)$/i);
    if (declared?.[1]) {
      for (const role of listParts(declared[1])) {
        addRole(role, evidenceFor(sentence));
      }
      continue;
    }

    const action = sentence.text.match(actionPattern);
    if (action?.[1]) {
      addRole(action[1], evidenceFor(sentence), sentence.text);
    }
  }

  return [...roleMap.values()];
}

function extractConstraints(sentences: SourceSentence[]): Constraint[] {
  return sentences.flatMap((sentence) => {
    const match = sentence.text.match(/^(?:constraint|rule|limit)\s*:\s*(.+)$/i);
    if (!match?.[1]) return [];
    const label = titleCase(match[1]);
    return [
      {
        id: stableId("constraint", label.toLowerCase()),
        kind: "constraint" as const,
        label,
        scope: parseTarget(label),
        evidence: [evidenceFor(sentence)],
        inferred: false,
      },
    ];
  });
}

function extractQuestions(sentences: SourceSentence[]): OpenQuestion[] {
  return sentences.flatMap((sentence) => {
    const match = sentence.text.match(/^(?:open question|unresolved|question)\s*:\s*(.+)$/i);
    if (!match?.[1]) return [];
    const label = titleCase(match[1]);
    return [
      {
        id: stableId("question", label.toLowerCase()),
        kind: "question" as const,
        label,
        status: "open" as const,
        confirmed: false as const,
        evidence: [evidenceFor(sentence)],
        inferred: false,
      },
    ];
  });
}

function extractActions(sentences: SourceSentence[], roles: Role[]): Action[] {
  const roleByLabel = new Map(roles.map((role) => [role.label.toLowerCase(), role]));

  return sentences.flatMap((sentence) => {
    if (
      /^(?:roles?|actors?|participants?|constraint|rule|limit|open question|unresolved|question)\s*:/i.test(
        sentence.text,
      )
    ) {
      return [];
    }
    const match = sentence.text.match(actionPattern);
    if (!match?.[1] || !match[3] || !match[4]) return [];

    const actor = titleCase(match[1]);
    const verb = normalizeVerb(match[3]);
    const target = parseTarget(match[4]);
    const role = roleByLabel.get(actor.toLowerCase());
    const label = `${actor} ${verb} ${target}`;

    return [
      {
        id: stableId("action", `${sentence.id}:${label}`),
        kind: "action" as const,
        label,
        actor,
        verb,
        target,
        outcome: `${target} reflects the ${verb} action.`,
        sourceEntityIds: role ? [role.id] : [],
        evidence: [evidenceFor(sentence)],
        inferred: false,
      },
    ];
  });
}

function extractObjects(actions: Action[], sentences: SourceSentence[]): ObjectEntity[] {
  const objectMap = new Map<string, ObjectEntity>();
  const sentenceById = new Map(sentences.map((sentence) => [sentence.id, sentence]));

  for (const action of actions) {
    const key = action.target.toLowerCase();
    const evidence = action.evidence;
    const sentence = sentenceById.get(evidence[0]?.sentenceId ?? "");
    const fields = sentence ? fieldsFromSentence(sentence.text) : [];
    const existing = objectMap.get(key);
    if (existing) {
      existing.evidence = uniqueEvidence([...existing.evidence, ...evidence]);
      existing.fields = [...new Set([...existing.fields, ...fields])];
      continue;
    }
    objectMap.set(key, {
      id: stableId("object", key),
      kind: "object",
      label: action.target,
      fields,
      evidence,
      inferred: false,
    });
  }

  for (const sentence of sentences) {
    const requires = sentence.text.match(/\brequires?\b\s+(?:(?:an|a|the)\s+)?(.+?)[.!?]?$/i);
    if (!requires?.[1]) continue;
    const requiredFields = listParts(requires[1]).map(titleCase);
    for (const object of objectMap.values()) {
      if (!sentence.text.toLowerCase().includes(object.label.toLowerCase())) continue;
      object.fields = [...new Set([...object.fields, ...requiredFields])];
      object.evidence = uniqueEvidence([...object.evidence, evidenceFor(sentence)]);
    }
  }

  return [...objectMap.values()];
}

function buildPages(objects: ObjectEntity[], actions: Action[], allEvidence: Evidence[]): Page[] {
  const overview: Page = {
    id: stableId("page", "overview"),
    kind: "page",
    label: "Workflow overview",
    title: "Workflow overview",
    route: "/overview",
    description: "Review extracted roles, objects, actions, constraints, and unresolved questions.",
    navigationLabel: "Overview",
    pageType: "overview",
    sourceEntityIds: [],
    evidence: uniqueEvidence(allEvidence),
    inferred: true,
  };

  const objectPages = objects.map((object): Page => {
    const objectActions = actions.filter(
      (action) => action.target.toLowerCase() === object.label.toLowerCase(),
    );
    const isForm = objectActions.some((action) => submittingVerbs.has(action.verb));
    const rawFields = object.fields.length > 0 ? object.fields : ["Summary"];
    const fields = rawFields.map((label): FormField => ({
      id: stableId("field", `${object.id}:${label.toLowerCase()}`),
      key: slugify(label).replace(/-/g, "_"),
      label,
      inputType: fieldType(label),
      required: object.fields.length > 0,
      evidence: object.fields.length > 0 ? object.evidence : [],
      inferred: object.fields.length === 0,
    }));

    return {
      id: stableId("page", object.id),
      kind: "page",
      label: object.label,
      title: object.label,
      route: `/${slugify(object.label)}`,
      description: `Create and review ${object.label.toLowerCase()} records.`,
      navigationLabel: object.label,
      pageType: isForm ? "form" : "review",
      form: isForm
        ? {
            id: stableId("form", object.id),
            title: `New ${object.label.toLowerCase()}`,
            submitLabel: `Save ${object.label.toLowerCase()}`,
            fields,
          }
        : undefined,
      sourceEntityIds: [object.id, ...objectActions.map((action) => action.id)],
      evidence: object.evidence,
      inferred: false,
    };
  });

  return [overview, ...objectPages];
}

function expectedOutcome(action: Action): string {
  const target = action.target;
  switch (action.verb) {
    case "submit":
    case "create":
    case "register":
    case "request":
    case "record":
      return `${target} is recorded and available for review.`;
    case "review":
      return `${target} is marked as reviewed with the review result.`;
    case "approve":
      return `${target} is marked as approved.`;
    case "reject":
      return `${target} is marked as rejected with a reason.`;
    case "edit":
      return `${target} shows the saved changes.`;
    default:
      return `${target} reflects the completed action.`;
  }
}

function buildIssues(
  actions: Action[],
  roles: Role[],
  objects: ObjectEntity[],
  constraints: Constraint[],
): Issue[] {
  return actions.map((action): Issue => {
    const role = roles.find((candidate) => candidate.label === action.actor);
    const object = objects.find((candidate) => candidate.label === action.target);
    const relatedConstraints = constraints.filter((constraint) =>
      constraint.label.toLowerCase().includes(action.target.toLowerCase().split(" ")[0] ?? ""),
    );
    const evidence = uniqueEvidence([
      ...action.evidence,
      ...relatedConstraints.flatMap((constraint) => constraint.evidence),
    ]);
    const constraintText =
      relatedConstraints.length > 0
        ? ` Rules: ${relatedConstraints.map((constraint) => constraint.label).join(" ")}`
        : "";

    return {
      id: stableId("issue", action.id),
      kind: "issue",
      label: action.label,
      title: `${action.actor}: ${titleCase(action.verb)} ${action.target}`,
      description: `${action.evidence[0]?.excerpt ?? action.label}${constraintText}`,
      priority: relatedConstraints.length > 0 ? "high" : "medium",
      acceptance: {
        given: `${action.actor} can access an existing ${action.target.toLowerCase()} workflow.`,
        when: `${action.actor} chooses to ${action.verb} the ${action.target.toLowerCase()}.`,
        then: expectedOutcome(action),
      },
      sourceEntityIds: [
        action.id,
        ...(role ? [role.id] : []),
        ...(object ? [object.id] : []),
        ...relatedConstraints.map((constraint) => constraint.id),
      ],
      evidence,
      inferred: false,
    };
  });
}

function inferTitle(sentences: SourceSentence[]): string {
  const first = sentences[0]?.text.replace(/^(?:title|meeting)\s*:\s*/i, "").trim();
  return titleCase(first || "Meeting-derived product");
}

export function generateProject(input: string, options: GenerateProjectOptions = {}): Project {
  const prepared = prepareNotes(input);
  const roles = extractRoles(prepared.sentences);
  const constraints = extractConstraints(prepared.sentences);
  const openQuestions = extractQuestions(prepared.sentences);
  const actions = extractActions(prepared.sentences, roles);

  if (actions.length === 0) {
    throw new DomainInputError(
      "No actionable requirement was found. Add an actor and an explicit action.",
    );
  }

  const objects = extractObjects(actions, prepared.sentences);
  for (const action of actions) {
    const object = objects.find((candidate) => candidate.label === action.target);
    if (object && !action.sourceEntityIds.includes(object.id)) {
      action.sourceEntityIds.push(object.id);
    }
  }

  const allEvidence = prepared.sentences.map(evidenceFor);
  const pages = buildPages(objects, actions, allEvidence);
  const issues = buildIssues(actions, roles, objects, constraints);
  const createdAt = options.now?.() ?? new Date().toISOString();
  const title = inferTitle(prepared.sentences);

  return ProjectSchema.parse({
    schemaVersion: "1.0",
    productVersion: "0.1.0",
    id: stableId("project", `${title}:${prepared.redactedText}`),
    title,
    createdAt,
    source: {
      format: prepared.format,
      redactedText: prepared.redactedText,
      sentences: prepared.sentences,
    },
    redactions: prepared.redactions,
    roles,
    objects,
    actions,
    constraints,
    openQuestions,
    pages,
    issues,
  });
}
