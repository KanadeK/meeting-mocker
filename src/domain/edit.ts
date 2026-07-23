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
