# Architecture

Meeting Mocker is a static, local-first Next.js application around a deterministic TypeScript
domain core. The core can run without React, browser APIs, storage, a network connection, or a
wall-clock dependency.

## System context

```mermaid
flowchart LR
  U[Product team member] --> W[Next.js workbench]
  F[Markdown or text file] --> W
  W --> D[Deterministic domain core]
  D --> P[Validated Project]
  P --> W
  W --> I[(Browser IndexedDB)]
  W --> Z[Portable ZIP export]
```

There is no application server in v0.1.0. Next.js produces static files, and all note processing
after page load happens inside the browser.

## Module boundaries

| Directory        | Responsibility                                                               | Allowed dependencies                              |
| ---------------- | ---------------------------------------------------------------------------- | ------------------------------------------------- |
| `src/domain`     | Models, redaction, sentence extraction, rules, projections, edits, renderers | TypeScript and Zod only                           |
| `src/adapters`   | File validation, IndexedDB repository, export assembly, browser download     | Domain API and boundary-specific libraries        |
| `src/components` | Workbench state and accessible presentation                                  | Domain and adapter APIs                           |
| `src/app`        | Static route, metadata, bundled-example composition                          | Components and build-time file reads              |
| `scripts`        | Demo, benchmark, screenshot, package, security, and release automation       | Public module APIs                                |
| `tests`          | Unit, integration, and end-to-end evidence                                   | Public behavior, not private implementation hooks |

The dependency direction points inward. `src/domain` never imports React, IndexedDB, `window`,
`document`, fetch clients, or Next.js.

## Processing pipeline

```mermaid
flowchart TD
  A[Raw notes] --> B[Size and type validation]
  B --> C[Sensitive-value redaction]
  C --> D[Markdown normalization]
  D --> E[Source sentence ledger]
  E --> F[Explicit role/action/constraint/question rules]
  F --> G[Objects and fields]
  G --> H[Pages, forms, tickets, GWT]
  H --> I[ProjectSchema.parse]
  I --> J[Editable project state]
```

1. The file adapter accepts only the documented text formats and bounds.
2. `prepareNotes` redacts recognized sensitive values before creating source sentences.
3. Explicit patterns identify declarations and actor/action statements.
4. Objects and fields are derived from those actions and their sentence evidence.
5. Page, form, issue, and acceptance projections share entity IDs.
6. Zod validates the complete project at the boundary.

An input with no supported explicit action fails with `DomainInputError`; the UI keeps the last
valid project visible.

## Project model

`Project` is the single source of truth. Its main groups are:

- immutable redacted source text and a sentence ledger;
- redaction metadata without original sensitive values;
- roles, objects, actions, constraints, and open questions;
- generated pages and optional form schemas;
- issue drafts with Given/When/Then acceptance criteria;
- schema and product versions.

Every generated item implements the same traceability contract:

- `evidence` contains sentence IDs, line numbers, and short redacted excerpts when source-backed;
- `inferred: true` is required when direct source evidence does not exist;
- open questions have `status: "open"` and `confirmed: false`.

`ProjectSchema` rejects malformed data loaded from adapters before it reaches UI state.

## Edit synchronization

Edits are pure transactions:

```mermaid
sequenceDiagram
  participant UI as Workbench
  participant Edit as Domain edit function
  participant Model as Project clone
  participant Zod as ProjectSchema
  UI->>Edit: entity ID and new draft value
  Edit->>Model: clone and update dependent projections
  Model->>Zod: validate complete result
  Zod-->>UI: new Project
```

Renaming a source-backed entity updates matching action, page, form, issue, and acceptance text
whose `sourceEntityIds` contain that entity. It never rewrites the source ledger. Page, field, and
ticket draft functions validate non-empty values and return a new model, so failed edits cannot
partially mutate the previous project.

## Storage and export adapters

The IndexedDB repository validates each project on write and read. Its interface supports save,
get, list, remove, clear, and close operations. The UI opens it lazily and does not persist
anything until the user selects **Save local**.

The export adapter builds six deterministic files from the active model, compresses them with
`fflate`, and triggers a browser download. Integration tests unzip the result and validate both
the file set and content.

## Rendering and deployment

- `marked` renders a restricted Markdown preview from its token tree instead of injecting raw
  source HTML.
- Mermaid is bundled and configured with `securityLevel: "strict"`.
- Geist fonts are self-hosted through the npm package, so production builds do not fetch fonts.
- `output: "export"` produces static assets in `out/`.
- The Pages workflow sets a repository base path and enables session-only demo mode.

The public demo contains only repository-bundled synthetic notes. Local project persistence is
disabled there to keep the hosting contract simple and explicit.

## Determinism and testability

- Examples are committed and do not depend on external APIs.
- Tests inject a fixed `now` function where timestamps matter.
- Stable IDs derive from normalized content.
- No random branch controls generation.
- Unit tests exercise rule and edit state transitions.
- Integration tests use real files, ZIP bytes, and an IndexedDB implementation.
- Playwright covers four complete browser paths, including failure, storage, download, keyboard,
  responsive, and labeling checks.

These constraints let CI reproduce the same model and artifacts offline after dependencies are
installed.
