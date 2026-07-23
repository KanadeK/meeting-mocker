import "fake-indexeddb/auto";

import { afterEach, describe, expect, it } from "vitest";

import { createProjectRepository, type ProjectRepository } from "@/adapters";
import { generateProject } from "@/domain";

const notes = `# Local persistence
Roles: Editor, Reviewer.
Editor submits a content request with title and description.
Reviewer reviews the content request.
`;

let repository: ProjectRepository | undefined;

afterEach(async () => {
  if (repository) {
    await repository.clear();
    repository.close();
    repository = undefined;
  }
});

describe("IndexedDB project repository", () => {
  it("saves, lists, loads, and removes validated projects", async () => {
    repository = await createProjectRepository(`meeting-mocker-test-${crypto.randomUUID()}`);
    const project = generateProject(notes, {
      now: () => "2026-07-23T01:02:03.000Z",
    });

    await repository.save(project);
    expect(await repository.list()).toEqual([
      {
        id: project.id,
        title: project.title,
        createdAt: project.createdAt,
        pageCount: project.pages.length,
        issueCount: project.issues.length,
      },
    ]);
    expect(await repository.get(project.id)).toEqual(project);

    await repository.remove(project.id);
    expect(await repository.get(project.id)).toBeUndefined();
  });

  it("sorts the newest projects first", async () => {
    repository = await createProjectRepository(`meeting-mocker-test-${crypto.randomUUID()}`);
    const older = generateProject(notes, { now: () => "2026-07-22T00:00:00.000Z" });
    const newer = generateProject(`${notes}\nConstraint: Reviews finish within 2 days.`, {
      now: () => "2026-07-23T00:00:00.000Z",
    });

    await repository.save(older);
    await repository.save(newer);

    expect((await repository.list()).map((item) => item.id)).toEqual([newer.id, older.id]);
  });
});
