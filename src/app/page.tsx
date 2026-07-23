import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { Workbench, type WorkbenchExample } from "@/components/Workbench";
import { generateProject } from "@/domain";

const exampleDefinitions = [
  { id: "refund", label: "Refund", file: "ecommerce-refund.md" },
  { id: "leave", label: "Team leave", file: "team-leave.md" },
  { id: "event", label: "Registration", file: "event-registration.md" },
] as const;

export default async function Home() {
  const examples: WorkbenchExample[] = await Promise.all(
    exampleDefinitions.map(async (example) => ({
      id: example.id,
      label: example.label,
      notes: await readFile(resolve("examples", example.file), "utf8"),
    })),
  );
  const initialProject = generateProject(examples[0]!.notes, {
    now: () => "2026-07-23T00:00:00.000Z",
  });

  return (
    <Workbench
      examples={examples}
      initialProject={initialProject}
      readOnlyDemo={process.env.NEXT_PUBLIC_READ_ONLY_DEMO === "true"}
    />
  );
}
