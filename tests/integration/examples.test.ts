import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { createExportArtifacts, createProjectZip } from "@/adapters";
import { ProjectSchema, generateProject } from "@/domain";
import { strFromU8, unzipSync } from "fflate";

const exampleNames = ["ecommerce-refund", "team-leave", "event-registration"] as const;

describe("repository examples", () => {
  for (const name of exampleNames) {
    it(`generates a valid source-linked project for ${name}`, async () => {
      const notes = await readFile(resolve("examples", `${name}.md`), "utf8");
      const project = generateProject(notes, {
        now: () => "2026-07-23T00:00:00.000Z",
      });

      expect(ProjectSchema.parse(project)).toEqual(project);
      expect(project.pages.length).toBeGreaterThanOrEqual(2);
      expect(project.issues.length).toBeGreaterThanOrEqual(3);
      expect(project.openQuestions.length).toBeGreaterThanOrEqual(1);
      expect(project.source.sentences.every((sentence) => sentence.text.length > 0)).toBe(true);
    });
  }

  it("creates a real export ZIP with inspectable project artifacts", async () => {
    const notes = await readFile(resolve("examples", "ecommerce-refund.md"), "utf8");
    const project = generateProject(notes, {
      now: () => "2026-07-23T00:00:00.000Z",
    });
    const files = unzipSync(createProjectZip(project));
    const artifacts = createExportArtifacts(project);

    expect(Object.keys(files).sort()).toEqual(
      [
        "README.txt",
        "navigation.mmd",
        "project.json",
        "prototype.html",
        "schema.json",
        "tickets.md",
      ].sort(),
    );
    expect(JSON.parse(strFromU8(files["project.json"]!))).toEqual(project);
    expect(strFromU8(files["prototype.html"]!)).toContain("<form>");
    expect(strFromU8(files["tickets.md"]!)).toContain("**Given**");
    expect(strFromU8(files["schema.json"]!)).toBe(artifacts.schemaJson);
  });
});
