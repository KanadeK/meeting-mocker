import { describe, expect, it } from "vitest";

import { generateProject, renameEntity, renderPrototypeHtml } from "@/domain";

const notes = `# Refund workflow
Roles: Customer, Support agent.
Customer submits a refund request with order number and refund reason.
Support agent reviews the refund request.
Constraint: Refund requests require an order number.
`;

describe("renameEntity", () => {
  it("synchronizes object edits across the mock and acceptance criteria", () => {
    const project = generateProject(notes);
    const object = project.objects.find((candidate) => candidate.label === "Refund request");
    expect(object).toBeDefined();

    const updated = renameEntity(project, object!.id, "Return case");
    const dependentText = JSON.stringify({
      pages: updated.pages.map((page) => ({
        title: page.title,
        description: page.description,
        navigationLabel: page.navigationLabel,
        form: page.form
          ? {
              title: page.form.title,
              submitLabel: page.form.submitLabel,
              fields: page.form.fields.map((field) => field.label),
            }
          : undefined,
      })),
      issues: updated.issues.map((issue) => ({
        title: issue.title,
        description: issue.description,
        acceptance: issue.acceptance,
      })),
      html: renderPrototypeHtml(updated),
    });

    expect(updated.objects.find((candidate) => candidate.id === object!.id)?.label).toBe(
      "Return case",
    );
    expect(dependentText).toContain("Return case");
    expect(dependentText).not.toContain("Refund request");
    expect(updated.source.redactedText).toContain("refund request");
  });

  it("rejects empty labels without mutating the project", () => {
    const project = generateProject(notes);
    const before = structuredClone(project);

    expect(() => renameEntity(project, project.objects[0]!.id, " ")).toThrow(
      "Entity labels cannot be empty",
    );
    expect(project).toEqual(before);
  });

  it("rejects an unknown entity id", () => {
    const project = generateProject(notes);
    expect(() => renameEntity(project, "object_missing", "Other")).toThrow(
      "Entity object_missing was not found",
    );
  });
});
