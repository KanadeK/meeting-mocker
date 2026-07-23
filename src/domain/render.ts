import type { Project } from "./model";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function renderPrototypeHtml(project: Project): string {
  const navigation = project.pages
    .map((page) => `<a href="#${escapeHtml(page.id)}">${escapeHtml(page.navigationLabel)}</a>`)
    .join("");
  const pages = project.pages
    .map((page) => {
      const form = page.form
        ? `<form>${page.form.fields
            .map(
              (field) =>
                `<label>${escapeHtml(field.label)}<input type="${escapeHtml(field.inputType)}" name="${escapeHtml(field.key)}"${field.required ? " required" : ""}></label>`,
            )
            .join("")}<button type="button">${escapeHtml(page.form.submitLabel)}</button></form>`
        : "";
      return `<section id="${escapeHtml(page.id)}"><h2>${escapeHtml(page.title)}</h2><p>${escapeHtml(page.description)}</p>${form}</section>`;
    })
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(project.title)}</title>
<style>
body{margin:0;font-family:system-ui,sans-serif;color:#202624;background:#f5f3ee}
header,main{max-width:72rem;margin:auto;padding:1.5rem}
nav{display:flex;flex-wrap:wrap;gap:.75rem}nav a{color:#8f351f}
section{margin:1rem 0;padding:1.5rem;border:1px solid #bfc7c2;background:#fff}
form{display:grid;gap:1rem;max-width:34rem}label{display:grid;gap:.35rem}
input{padding:.7rem;border:1px solid #7d8984}button{width:max-content;padding:.7rem 1rem}
</style>
</head>
<body>
<header><h1>${escapeHtml(project.title)}</h1><nav>${navigation}</nav></header>
<main>${pages}</main>
</body>
</html>`;
}

export function renderTicketsMarkdown(project: Project): string {
  return project.issues
    .map(
      (issue) => `## ${issue.title}

${issue.description}

- **Given** ${issue.acceptance.given}
- **When** ${issue.acceptance.when}
- **Then** ${issue.acceptance.then}

Source sentences: ${issue.evidence.map((item) => item.sentenceId).join(", ")}
`,
    )
    .join("\n");
}

export function renderNavigationMermaid(project: Project): string {
  const nodes = project.pages
    .map(
      (page) => `  ${page.id.replace(/[^a-zA-Z0-9_]/g, "_")}["${page.title.replaceAll('"', "'")}"]`,
    )
    .join("\n");
  const overview = project.pages[0];
  const edges = overview
    ? project.pages
        .slice(1)
        .map(
          (page) =>
            `  ${overview.id.replace(/[^a-zA-Z0-9_]/g, "_")} --> ${page.id.replace(/[^a-zA-Z0-9_]/g, "_")}`,
        )
        .join("\n")
    : "";
  return `flowchart LR\n${nodes}\n${edges}`;
}
