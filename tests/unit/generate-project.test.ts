import { describe, expect, it } from "vitest";

import { generateProject } from "@/domain";

const refundNotes = `# Refund workflow

Roles: Customer, Support agent, Finance reviewer.

- Customer submits a refund request with order number, refund reason, and evidence attachment.
- Support agent must review the refund request within 2 business days.
- Finance reviewer approves refund requests over $500.
- Constraint: Refunds can only be requested within 30 days of delivery.
- Open question: Should customers be able to edit a submitted refund request?
`;

describe("generateProject", () => {
  it("extracts traceable roles, actions, pages, form fields, issues, and open questions", () => {
    const project = generateProject(refundNotes, {
      now: () => "2026-07-23T00:00:00.000Z",
    });

    expect(project.roles.map((role) => role.label)).toEqual(
      expect.arrayContaining(["Customer", "Support agent", "Finance reviewer"]),
    );
    expect(project.actions.length).toBeGreaterThanOrEqual(3);
    expect(project.pages.some((page) => page.route === "/refund-request")).toBe(true);

    const refundPage = project.pages.find((page) => page.route === "/refund-request");
    expect(refundPage?.form?.fields.map((field) => field.label)).toEqual(
      expect.arrayContaining(["Order number", "Refund reason", "Evidence attachment"]),
    );
    expect(refundPage?.form?.fields.map((field) => field.label)).not.toContain("N order number");
    expect(project.actions.map((action) => action.verb)).toContain("approve");

    expect(project.issues.length).toBeGreaterThanOrEqual(3);
    expect(project.openQuestions).toHaveLength(1);
    expect(project.openQuestions[0]?.status).toBe("open");

    const generated = [
      ...project.roles,
      ...project.objects,
      ...project.actions,
      ...project.constraints,
      ...project.pages,
      ...project.issues,
      ...project.openQuestions,
    ];
    expect(generated.every((item) => item.evidence.length > 0 || item.inferred)).toBe(true);
  });

  it("keeps open questions out of confirmed acceptance criteria", () => {
    const project = generateProject(refundNotes);
    const serializedAcceptance = JSON.stringify(project.issues.map((issue) => issue.acceptance));

    expect(serializedAcceptance).not.toContain(
      "Should customers be able to edit a submitted refund request",
    );
    expect(project.openQuestions[0]?.confirmed).toBe(false);
  });

  it("is deterministic when the same clock and input are supplied", () => {
    const options = { now: () => "2026-07-23T12:34:56.000Z" };

    expect(generateProject(refundNotes, options)).toEqual(generateProject(refundNotes, options));
  });
});
