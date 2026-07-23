import { z } from "zod";

export const EvidenceSchema = z.object({
  sentenceId: z.string().min(1),
  line: z.number().int().positive(),
  excerpt: z.string().min(1),
});

export const RedactionSchema = z.object({
  id: z.string().min(1),
  type: z.enum(["secret", "email", "phone"]),
  replacement: z.enum(["[REDACTED_SECRET]", "[REDACTED_EMAIL]", "[REDACTED_PHONE]"]),
});

const BaseEntitySchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  evidence: z.array(EvidenceSchema),
  inferred: z.boolean(),
});

export const RoleSchema = BaseEntitySchema.extend({
  kind: z.literal("role"),
  responsibilities: z.array(z.string()),
});

export const ObjectEntitySchema = BaseEntitySchema.extend({
  kind: z.literal("object"),
  fields: z.array(z.string()),
});

export const ActionSchema = BaseEntitySchema.extend({
  kind: z.literal("action"),
  actor: z.string(),
  verb: z.string(),
  target: z.string(),
  outcome: z.string(),
  sourceEntityIds: z.array(z.string()),
});

export const ConstraintSchema = BaseEntitySchema.extend({
  kind: z.literal("constraint"),
  scope: z.string(),
});

export const OpenQuestionSchema = BaseEntitySchema.extend({
  kind: z.literal("question"),
  status: z.literal("open"),
  confirmed: z.literal(false),
});

export const FormFieldSchema = z.object({
  id: z.string().min(1),
  key: z.string().min(1),
  label: z.string().min(1),
  inputType: z.enum(["text", "email", "number", "date", "textarea", "file"]),
  required: z.boolean(),
  evidence: z.array(EvidenceSchema),
  inferred: z.boolean(),
});

export const FormSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  submitLabel: z.string().min(1),
  fields: z.array(FormFieldSchema).min(1),
});

export const PageSchema = BaseEntitySchema.extend({
  kind: z.literal("page"),
  title: z.string().min(1),
  route: z.string().startsWith("/"),
  description: z.string().min(1),
  navigationLabel: z.string().min(1),
  pageType: z.enum(["overview", "form", "review"]),
  form: FormSchema.optional(),
  sourceEntityIds: z.array(z.string()),
});

export const AcceptanceSchema = z.object({
  given: z.string().min(1),
  when: z.string().min(1),
  then: z.string().min(1),
});

export const IssueSchema = BaseEntitySchema.extend({
  kind: z.literal("issue"),
  title: z.string().min(1),
  description: z.string().min(1),
  priority: z.enum(["high", "medium", "low"]),
  acceptance: AcceptanceSchema,
  sourceEntityIds: z.array(z.string()),
});

export const SourceSentenceSchema = z.object({
  id: z.string().min(1),
  line: z.number().int().positive(),
  text: z.string().min(1),
});

export const ProjectSchema = z.object({
  schemaVersion: z.literal("1.0"),
  productVersion: z.literal("0.1.0"),
  id: z.string().min(1),
  title: z.string().min(1),
  createdAt: z.iso.datetime(),
  source: z.object({
    format: z.enum(["markdown", "text"]),
    redactedText: z.string().min(1),
    sentences: z.array(SourceSentenceSchema).min(1),
  }),
  redactions: z.array(RedactionSchema),
  roles: z.array(RoleSchema),
  objects: z.array(ObjectEntitySchema),
  actions: z.array(ActionSchema).min(1),
  constraints: z.array(ConstraintSchema),
  openQuestions: z.array(OpenQuestionSchema),
  pages: z.array(PageSchema).min(1),
  issues: z.array(IssueSchema).min(1),
});

export type Evidence = z.infer<typeof EvidenceSchema>;
export type Redaction = z.infer<typeof RedactionSchema>;
export type Role = z.infer<typeof RoleSchema>;
export type ObjectEntity = z.infer<typeof ObjectEntitySchema>;
export type Action = z.infer<typeof ActionSchema>;
export type Constraint = z.infer<typeof ConstraintSchema>;
export type OpenQuestion = z.infer<typeof OpenQuestionSchema>;
export type FormField = z.infer<typeof FormFieldSchema>;
export type Page = z.infer<typeof PageSchema>;
export type Issue = z.infer<typeof IssueSchema>;
export type SourceSentence = z.infer<typeof SourceSentenceSchema>;
export type Project = z.infer<typeof ProjectSchema>;
