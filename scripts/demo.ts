import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, resolve } from "node:path";

import { createExportArtifacts, createProjectZip } from "../src/adapters";
import { generateProject } from "../src/domain";

const examples = ["ecommerce-refund.md", "team-leave.md", "event-registration.md"];
const outputRoot = resolve("demo-output");
const fixedClock = () => "2026-07-23T00:00:00.000Z";

await mkdir(outputRoot, { recursive: true });

for (const example of examples) {
  const notes = await readFile(resolve("examples", example), "utf8");
  const project = generateProject(notes, { now: fixedClock });
  const artifacts = createExportArtifacts(project);
  const slug = basename(example, ".md");
  const outputDirectory = resolve(outputRoot, slug);
  await mkdir(outputDirectory, { recursive: true });
  await Promise.all([
    writeFile(resolve(outputDirectory, "project.json"), artifacts.projectJson, "utf8"),
    writeFile(resolve(outputDirectory, "schema.json"), artifacts.schemaJson, "utf8"),
    writeFile(resolve(outputDirectory, "prototype.html"), artifacts.prototypeHtml, "utf8"),
    writeFile(resolve(outputDirectory, "tickets.md"), artifacts.ticketsMarkdown, "utf8"),
    writeFile(resolve(outputDirectory, "navigation.mmd"), artifacts.navigationMermaid, "utf8"),
    writeFile(resolve(outputDirectory, "meeting-mocker-export.zip"), createProjectZip(project)),
  ]);
  console.log(
    `${slug}: ${project.pages.length} pages, ${project.issues.length} issues, ${project.openQuestions.length} open question(s)`,
  );
}

console.log(`Demo artifacts written to ${outputRoot}`);
