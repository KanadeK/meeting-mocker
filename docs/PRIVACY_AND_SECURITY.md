# Privacy and security

Meeting Mocker is designed for local review of product notes, not as a hosted note-processing
service.

## Data lifecycle

```mermaid
flowchart LR
  N[Notes in browser memory] --> R[Recognized values redacted]
  R --> P[Validated project in memory]
  P --> I[(IndexedDB after explicit save)]
  P --> Z[ZIP after explicit export]
  I --> D[User deletes browser data or saved project]
```

- Parsing, editing, and artifact generation happen in the browser.
- The default application has no note-upload API, analytics SDK, account system, or telemetry.
- Projects enter IndexedDB only after **Save local** is selected.
- Files leave the application only through an explicit export and whatever the user does with
  that downloaded file.
- The static Pages demo disables project persistence and bundles only synthetic examples.

Application code, fonts, icons, Markdown parsing, Mermaid rendering, and ZIP creation are bundled.
After the static site loads, generation does not require a third-party service.

## Redaction

Redaction runs before source sentences, evidence excerpts, or generated artifacts are built.
v0.1.0 recognizes common forms of:

- API keys and provider-style access tokens;
- `Authorization: Bearer ...` credentials;
- email addresses;
- North American-style phone numbers.

Recognized values are replaced with typed labels such as `[REDACTED_SECRET]`. The model records the
type and count but never the original value. Privacy tests serialize the complete generated
project and assert that the supplied sensitive values are absent.

## Security controls

- Zod validates complete projects at adapter and edit boundaries.
- Imports are limited by extension, MIME type, emptiness, and configurable byte size.
- Markdown preview renders parsed text tokens and does not accept source HTML.
- Mermaid uses strict security mode.
- Prototype form controls are inert review mocks, not submission endpoints.
- Release packaging excludes `.env` files, databases, caches, test traces, and build scratch data.
- CI runs dependency audit, a repository secret scan, strict linting, type checking, tests, and
  production build.
- GitHub workflow permissions are minimized per job.

## Boundaries and limitations

Rule-based redaction is defense in depth, not a data-loss prevention system. Unusual credential
formats, names, addresses, medical details, or business-confidential facts may remain. Benign text
can also match a pattern and be replaced.

IndexedDB contents are not encrypted by Meeting Mocker. Anyone with access to the browser profile
or device may be able to read them. Use browser or operating-system controls appropriate for the
data, and do not treat Meeting Mocker as a secrets vault.

Exports are intentionally portable and unencrypted. Review them before sharing, and use an
approved secure channel when the material is confidential. Clearing a project from Meeting Mocker
does not delete copies already exported, backed up, synced, or shared by the browser or operating
system.

## Recommended handling

1. Remove unnecessary personal or confidential details before import.
2. Review the redaction count and Evidence view.
3. Resolve or explicitly defer open questions.
4. Inspect the ZIP contents before distribution.
5. Delete saved browser projects when they are no longer needed.

For a suspected vulnerability, follow the private reporting instructions in
[SECURITY.md](../SECURITY.md). Do not include real secrets or meeting notes in a public issue.
