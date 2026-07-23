import { describe, expect, it } from "vitest";

import {
  generateProject,
  renameEntity,
  renderNavigationMermaid,
  renderPrototypeHtml,
  renderTicketsMarkdown,
} from "@/domain";

const notes = `# Access review
Roles: Team manager, Employee.
Employee submits an access request with system name and business reason.
Team manager reviews the access request.
Team manager views the audit record.
`;

describe("artifact renderers", () => {
  it("renders source-linked tickets and navigation from the current model", () => {
    const project = generateProject(notes);
    const tickets = renderTicketsMarkdown(project);
    const navigation = renderNavigationMermaid(project);

    expect(tickets).toContain("**Given**");
    expect(tickets).toContain("Source sentences:");
    expect(navigation).toContain("flowchart LR");
    expect(navigation).toContain("-->");
  });

  it("escapes edited labels in the standalone prototype", () => {
    const project = generateProject(notes);
    const object = project.objects.find((candidate) => candidate.label === "Access request");
    const updated = renameEntity(project, object!.id, "<script>alert('x')</script>");
    const html = renderPrototypeHtml(updated);

    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("<script>alert");
  });

  it("renders review pages for non-submission actions without inventing a form", () => {
    const project = generateProject(
      `# Audit view
Roles: Team manager.
Team manager views the audit record.
`,
    );
    const page = project.pages.find((candidate) => candidate.label === "Audit record");

    expect(page?.pageType).toBe("review");
    expect(page?.form).toBeUndefined();
    expect(project.issues[0]?.acceptance.then).toContain("completed action");
  });
});
