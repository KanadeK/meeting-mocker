import { describe, expect, it } from "vitest";

import {
  generateProject,
  renameEntity,
  renderPrototypeHtml,
  updateFormFieldDraft,
  updateIssueDraft,
  updatePageDraft,
} from "@/domain";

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

describe("draft edits", () => {
  it("updates page metadata, route, and navigation without changing source evidence", () => {
    const project = generateProject(notes);
    const page = project.pages[1]!;
    const sourceBefore = structuredClone(project.source);
    const updated = updatePageDraft(project, page.id, {
      title: "Return intake",
      description: "Collect and review a return case.",
      navigationLabel: "Returns",
    });

    expect(updated.pages[1]).toMatchObject({
      title: "Return intake",
      label: "Return intake",
      route: "/return-intake",
      description: "Collect and review a return case.",
      navigationLabel: "Returns",
    });
    expect(updated.source).toEqual(sourceBefore);
    expect(project.pages[1]).toEqual(page);
  });

  it("updates form keys and every editable ticket field", () => {
    const project = generateProject(notes);
    const page = project.pages.find((candidate) => candidate.form)!;
    const field = page.form!.fields[0]!;
    const issue = project.issues[0]!;

    const withField = updateFormFieldDraft(project, page.id, field.id, "Purchase reference");
    const updated = updateIssueDraft(withField, issue.id, {
      title: "Review a return",
      description: "Inspect the submitted return case.",
      given: "A return case exists.",
      when: "The support agent reviews it.",
      then: "The decision is recorded.",
    });

    expect(
      updated.pages.find((candidate) => candidate.id === page.id)?.form?.fields[0],
    ).toMatchObject({
      label: "Purchase reference",
      key: "purchase_reference",
    });
    expect(updated.issues[0]).toMatchObject({
      title: "Review a return",
      label: "Review a return",
      description: "Inspect the submitted return case.",
      acceptance: {
        given: "A return case exists.",
        when: "The support agent reviews it.",
        then: "The decision is recorded.",
      },
    });
  });

  it("rejects empty values and unknown draft targets", () => {
    const project = generateProject(notes);
    const page = project.pages.find((candidate) => candidate.form)!;
    const issue = project.issues[0]!;

    expect(() => updatePageDraft(project, page.id, { title: " " })).toThrow(
      "Page title cannot be empty",
    );
    expect(() => updatePageDraft(project, "page_missing", { title: "Other" })).toThrow(
      "Page page_missing was not found",
    );
    expect(() => updateFormFieldDraft(project, page.id, "field_missing", "Other")).toThrow(
      "Field field_missing was not found",
    );
    expect(() => updateIssueDraft(project, issue.id, { then: "" })).toThrow(
      "Then statement cannot be empty",
    );
    expect(() => updateIssueDraft(project, "issue_missing", { title: "Other" })).toThrow(
      "Issue issue_missing was not found",
    );
  });
});
