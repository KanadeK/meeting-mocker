import { describe, expect, it } from "vitest";

import { NotesFileError, readNotesFile } from "@/adapters";

describe("notes file import", () => {
  it("reads Markdown and text files", async () => {
    const file = new File(["# Workflow\nCustomer submits a request with a reason."], "notes.md", {
      type: "text/markdown",
    });
    await expect(readNotesFile(file)).resolves.toContain("Customer submits");
  });

  it("rejects unsupported, empty, and oversized files", async () => {
    const unsupported = new File(["binary"], "notes.pdf", {
      type: "application/pdf",
    });
    const empty = new File([], "notes.txt", { type: "text/plain" });
    const oversized = new File(["12345"], "notes.txt", { type: "text/plain" });

    await expect(readNotesFile(unsupported)).rejects.toBeInstanceOf(NotesFileError);
    await expect(readNotesFile(empty)).rejects.toThrow("empty");
    await expect(readNotesFile(oversized, { maximumBytes: 4 })).rejects.toThrow("0 KB");
  });
});
