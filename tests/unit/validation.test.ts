import { describe, expect, it } from "vitest";

import { DomainInputError, generateProject } from "@/domain";

describe("input validation", () => {
  it("rejects notes that are too short to infer a workflow safely", () => {
    expect(() => generateProject("short note")).toThrow(DomainInputError);
  });

  it("rejects documents beyond the local processing limit", () => {
    expect(() => generateProject("A".repeat(100_001))).toThrow("100,000 characters");
  });

  it("rejects notes without an actionable requirement", () => {
    expect(() =>
      generateProject(
        "This meeting was pleasant. Everyone introduced themselves. The weather was discussed.",
      ),
    ).toThrow("No actionable requirement");
  });
});
