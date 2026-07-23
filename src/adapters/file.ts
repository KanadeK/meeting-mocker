const defaultMaximumBytes = 512 * 1024;
const supportedExtensions = new Set(["md", "markdown", "txt"]);
const supportedMimeTypes = new Set(["text/plain", "text/markdown", "text/x-markdown", ""]);

export class NotesFileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotesFileError";
  }
}

export async function readNotesFile(
  file: File,
  options: { maximumBytes?: number } = {},
): Promise<string> {
  const maximumBytes = options.maximumBytes ?? defaultMaximumBytes;
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";

  if (!supportedExtensions.has(extension) || !supportedMimeTypes.has(file.type)) {
    throw new NotesFileError("Choose a Markdown or plain-text file.");
  }
  if (file.size === 0) {
    throw new NotesFileError("The selected file is empty.");
  }
  if (file.size > maximumBytes) {
    throw new NotesFileError(
      `The selected file exceeds the ${Math.floor(maximumBytes / 1024)} KB import limit.`,
    );
  }

  try {
    return await file.text();
  } catch {
    throw new NotesFileError("The selected file could not be read.");
  }
}
