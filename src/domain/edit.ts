import { ProjectSchema, type Project } from "./model";
import { slugify } from "./text";

type EditableEntity =
  | Project["roles"][number]
  | Project["objects"][number]
  | Project["actions"][number]
  | Project["constraints"][number]
  | Project["openQuestions"][number];

function replaceTerm(value: string, before: string, after: string): string {
  const escaped = before.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return value.replace(new RegExp(escaped, "gi"), after);
}

export function renameEntity(project: Project, entityId: string, newLabel: string): Project {
  const label = newLabel.trim();
  if (!label) {
    throw new Error("Entity labels cannot be empty.");
  }

  const updated = structuredClone(project);
  const entities: EditableEntity[] = [
    ...updated.roles,
    ...updated.objects,
    ...updated.actions,
    ...updated.constraints,
    ...updated.openQuestions,
  ];
  const entity = entities.find((item) => item.id === entityId);

  if (!entity) {
    throw new Error(`Entity ${entityId} was not found.`);
  }

  const previousLabel = entity.label;
  entity.label = label;

  for (const action of updated.actions) {
    if (!action.sourceEntityIds.includes(entityId) && action.id !== entityId) continue;
    action.label = replaceTerm(action.label, previousLabel, label);
    action.actor = replaceTerm(action.actor, previousLabel, label);
    action.target = replaceTerm(action.target, previousLabel, label);
    action.outcome = replaceTerm(action.outcome, previousLabel, label);
  }

  for (const page of updated.pages) {
    if (!page.sourceEntityIds.includes(entityId)) continue;
    page.label = replaceTerm(page.label, previousLabel, label);
    page.title = replaceTerm(page.title, previousLabel, label);
    page.description = replaceTerm(page.description, previousLabel, label);
    page.navigationLabel = replaceTerm(page.navigationLabel, previousLabel, label);
    page.route = `/${slugify(page.title)}`;
    if (page.form) {
      page.form.title = replaceTerm(page.form.title, previousLabel, label);
      page.form.submitLabel = replaceTerm(page.form.submitLabel, previousLabel, label);
    }
  }

  for (const issue of updated.issues) {
    if (!issue.sourceEntityIds.includes(entityId)) continue;
    issue.label = replaceTerm(issue.label, previousLabel, label);
    issue.title = replaceTerm(issue.title, previousLabel, label);
    issue.description = replaceTerm(issue.description, previousLabel, label);
    issue.acceptance.given = replaceTerm(issue.acceptance.given, previousLabel, label);
    issue.acceptance.when = replaceTerm(issue.acceptance.when, previousLabel, label);
    issue.acceptance.then = replaceTerm(issue.acceptance.then, previousLabel, label);
  }

  return ProjectSchema.parse(updated);
}

function requiredDraft(value: string, fieldName: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error(`${fieldName} cannot be empty.`);
  }
  return trimmed;
}

export function updatePageDraft(
  project: Project,
  pageId: string,
  patch: Partial<Pick<Project["pages"][number], "title" | "description" | "navigationLabel">>,
): Project {
  const updated = structuredClone(project);
  const page = updated.pages.find((candidate) => candidate.id === pageId);
  if (!page) throw new Error(`Page ${pageId} was not found.`);

  if (patch.title !== undefined) {
    page.title = requiredDraft(patch.title, "Page title");
    page.label = page.title;
    page.route = `/${slugify(page.title)}`;
  }
  if (patch.description !== undefined) {
    page.description = requiredDraft(patch.description, "Page description");
  }
  if (patch.navigationLabel !== undefined) {
    page.navigationLabel = requiredDraft(patch.navigationLabel, "Navigation label");
  }
  return ProjectSchema.parse(updated);
}

export function updateFormFieldDraft(
  project: Project,
  pageId: string,
  fieldId: string,
  label: string,
): Project {
  const updated = structuredClone(project);
  const page = updated.pages.find((candidate) => candidate.id === pageId);
  const field = page?.form?.fields.find((candidate) => candidate.id === fieldId);
  if (!page || !field) throw new Error(`Field ${fieldId} was not found on page ${pageId}.`);

  field.label = requiredDraft(label, "Field label");
  field.key = slugify(field.label).replace(/-/g, "_");
  return ProjectSchema.parse(updated);
}

export function updateIssueDraft(
  project: Project,
  issueId: string,
  patch: Partial<{
    title: string;
    description: string;
    given: string;
    when: string;
    then: string;
  }>,
): Project {
  const updated = structuredClone(project);
  const issue = updated.issues.find((candidate) => candidate.id === issueId);
  if (!issue) throw new Error(`Issue ${issueId} was not found.`);

  if (patch.title !== undefined) {
    issue.title = requiredDraft(patch.title, "Issue title");
    issue.label = issue.title;
  }
  if (patch.description !== undefined) {
    issue.description = requiredDraft(patch.description, "Issue description");
  }
  if (patch.given !== undefined) {
    issue.acceptance.given = requiredDraft(patch.given, "Given statement");
  }
  if (patch.when !== undefined) {
    issue.acceptance.when = requiredDraft(patch.when, "When statement");
  }
  if (patch.then !== undefined) {
    issue.acceptance.then = requiredDraft(patch.then, "Then statement");
  }
  return ProjectSchema.parse(updated);
}
