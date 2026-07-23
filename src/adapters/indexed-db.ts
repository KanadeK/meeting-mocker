import { type DBSchema, type IDBPDatabase, openDB } from "idb";

import { ProjectSchema, type Project } from "@/domain";

interface MeetingMockerDatabase extends DBSchema {
  projects: {
    key: string;
    value: Project;
    indexes: {
      "by-created-at": string;
    };
  };
}

export interface ProjectSummary {
  id: string;
  title: string;
  createdAt: string;
  pageCount: number;
  issueCount: number;
}

export interface ProjectRepository {
  save(project: Project): Promise<void>;
  get(id: string): Promise<Project | undefined>;
  list(): Promise<ProjectSummary[]>;
  remove(id: string): Promise<void>;
  clear(): Promise<void>;
  close(): void;
}

export async function createProjectRepository(
  databaseName = "meeting-mocker",
): Promise<ProjectRepository> {
  const database: IDBPDatabase<MeetingMockerDatabase> = await openDB<MeetingMockerDatabase>(
    databaseName,
    1,
    {
      upgrade(db) {
        const store = db.createObjectStore("projects", { keyPath: "id" });
        store.createIndex("by-created-at", "createdAt");
      },
    },
  );

  return {
    async save(project) {
      await database.put("projects", ProjectSchema.parse(project));
    },
    async get(id) {
      const project = await database.get("projects", id);
      return project ? ProjectSchema.parse(project) : undefined;
    },
    async list() {
      const projects = await database.getAllFromIndex("projects", "by-created-at");
      return projects
        .map((project) => ProjectSchema.parse(project))
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
        .map((project) => ({
          id: project.id,
          title: project.title,
          createdAt: project.createdAt,
          pageCount: project.pages.length,
          issueCount: project.issues.length,
        }));
    },
    async remove(id) {
      await database.delete("projects", id);
    },
    async clear() {
      await database.clear("projects");
    },
    close() {
      database.close();
    },
  };
}
