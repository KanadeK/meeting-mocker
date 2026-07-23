import { describe, expect, it } from "vitest";

import { generateProject, redactSensitiveText } from "@/domain";

describe("privacy redaction", () => {
  it("redacts common secret and personal-data patterns before generation", () => {
    const notes = `# Private integration discussion

Roles: Operator, Reviewer.
Operator submits a connection request with endpoint and owner email.
API key: sk-live-1234567890abcdef
Authorization: Bearer very-secret-access-token
Owner email: alex@example.com
Owner phone: +1 (312) 847-1928
Reviewer must approve the connection request.
`;

    const result = redactSensitiveText(notes);
    expect(result.count).toBe(4);
    expect(result.text).toContain("[REDACTED_SECRET]");
    expect(result.text).toContain("[REDACTED_EMAIL]");
    expect(result.text).toContain("[REDACTED_PHONE]");

    const project = generateProject(notes);
    const serialized = JSON.stringify(project);
    expect(serialized).not.toContain("sk-live-1234567890abcdef");
    expect(serialized).not.toContain("very-secret-access-token");
    expect(serialized).not.toContain("alex@example.com");
    expect(serialized).not.toContain("312) 847");
    expect(project.redactions).toHaveLength(4);
  });

  it("redacts standalone provider tokens", () => {
    const result = redactSensitiveText("Use ghp_1234567890abcdef1234567890 for the integration.");
    expect(result.text).toBe("Use [REDACTED_SECRET] for the integration.");
    expect(result.redactions[0]?.type).toBe("secret");
  });
});
