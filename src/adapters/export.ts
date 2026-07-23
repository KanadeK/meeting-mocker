import { strToU8, zipSync } from "fflate";

import {
  renderNavigationMermaid,
  renderPrototypeHtml,
  renderTicketsMarkdown,
  type Project,
} from "@/domain";

export interface ExportArtifacts {
  projectJson: string;
  schemaJson: string;
  prototypeHtml: string;
  ticketsMarkdown: string;
  navigationMermaid: string;
  readme: string;
}

export function createExportArtifacts(project: Project): ExportArtifacts {
  const schema = {
    schemaVersion: project.schemaVersion,
    title: project.title,
    navigation: project.pages.map((page) => ({
      label: page.navigationLabel,
      route: page.route,
    })),
    pages: project.pages.map((page) => ({
      id: page.id,
      title: page.title,
      route: page.route,
      type: page.pageType,
      form: page.form,
      sourceEntityIds: page.sourceEntityIds,
    })),
  };

  return {
    projectJson: `${JSON.stringify(project, null, 2)}\n`,
    schemaJson: `${JSON.stringify(schema, null, 2)}\n`,
    prototypeHtml: renderPrototypeHtml(project),
    ticketsMarkdown: `# ${project.title} tickets\n\n${renderTicketsMarkdown(project)}`,
    navigationMermaid: `${renderNavigationMermaid(project)}\n`,
    readme: `Meeting Mocker export

Project: ${project.title}
Generated: ${project.createdAt}

Files:
- project.json: complete source-linked project model
- schema.json: page, navigation, and form schema
- prototype.html: standalone low-fidelity prototype
- tickets.md: ticket and Given/When/Then drafts
- navigation.mmd: Mermaid navigation graph

Review every draft before implementation. Open questions remain unconfirmed.
`,
  };
}

export function createProjectZip(project: Project): Uint8Array {
  const artifacts = createExportArtifacts(project);
  return zipSync(
    {
      "project.json": strToU8(artifacts.projectJson),
      "schema.json": strToU8(artifacts.schemaJson),
      "prototype.html": strToU8(artifacts.prototypeHtml),
      "tickets.md": strToU8(artifacts.ticketsMarkdown),
      "navigation.mmd": strToU8(artifacts.navigationMermaid),
      "README.txt": strToU8(artifacts.readme),
    },
    { level: 9 },
  );
}

export function downloadProjectZip(project: Project): void {
  if (typeof document === "undefined") {
    throw new Error("Browser download is unavailable in this environment.");
  }
  const bytes = createProjectZip(project);
  const blob = new Blob([bytes as BlobPart], { type: "application/zip" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${project.id}.zip`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
