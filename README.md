# Meeting Mocker

[简体中文](README.zh-CN.md)

Turn meeting notes into an editable, source-linked product draft: low-fidelity pages, navigation,
form schemas, tickets, and Given/When/Then acceptance criteria.

[![CI](https://github.com/KanadeK/meeting-mocker/actions/workflows/ci.yml/badge.svg)](https://github.com/KanadeK/meeting-mocker/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/KanadeK/meeting-mocker)](https://github.com/KanadeK/meeting-mocker/releases/latest)
[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](LICENSE)
[![Status: v0.1.0](https://img.shields.io/badge/status-v0.1.0-b5523b.svg)](CHANGELOG.md)

![Meeting Mocker workbench generated from the synthetic refund example](docs/assets/meeting-mocker-workbench.png)

- Deterministic rules keep every result inspectable and reproducible.
- One editable model keeps the mock, schema, tickets, and acceptance text synchronized.
- Notes stay in the browser; no hosted AI, analytics, or account is required.

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`, choose a bundled example or paste Markdown, then select **Generate
artifacts**.

## A real input-to-output example

Input:

```markdown
# Refund review

Roles: Customer, Support agent.
Customer submits a refund request with order number and refund reason.
Support agent reviews the refund request.
Constraint: Refund requests require an order number.
Open question: Can a customer edit a submitted request?
```

Output:

```text
Project: Refund Review
Pages: Workflow overview, Refund request
Form: Order Number [required], Refund Reason [required]
Ticket: Customer: Submit Refund Request
Given: Customer can access an existing refund request workflow.
When: Customer chooses to submit the refund request.
Then: Refund Request is recorded and available for review.
Evidence: source line references on every generated item
Open question: retained as "Not confirmed"
```

The bundled ecommerce example currently generates 2 pages, 4 tickets, and 1 unresolved question.
Exports contain the complete project JSON, a page/form schema, standalone prototype HTML, ticket
Markdown, and a Mermaid navigation graph.

Privacy boundary: common token, credential, email, and phone patterns are redacted before
generation. Rule-based redaction is not a data-loss prevention guarantee, and browser storage is
not a secrets vault. Review every export before sharing it. Current release: **v0.1.0**.

## Features

- Imports `.md`, `.markdown`, and `.txt` notes up to 100,000 characters.
- Extracts explicit roles, objects, actions, constraints, and unresolved questions.
- Generates navigable low-fidelity pages and form schemas from one validated Zod model.
- Produces editable issue drafts with Given/When/Then acceptance criteria.
- Links source-backed items to sentence and line evidence; inferred items are visibly marked.
- Synchronizes entity edits across prototypes and tickets while preserving immutable source text.
- Saves projects to IndexedDB only after an explicit action.
- Exports a real ZIP with JSON, HTML, Markdown, and Mermaid artifacts.
- Includes three fictional, offline examples: ecommerce refunds, team leave, and event registration.
- Supports keyboard tab navigation, narrow screens, dark mode, and reduced-motion preferences.

## Non-goals

Meeting Mocker does not transcribe audio, summarize arbitrary conversations, call an LLM, replace
product judgment, or generate production application code. Its output is a reviewable planning
draft. Ambiguous statements are not silently promoted into confirmed requirements.

## Architecture

```mermaid
flowchart LR
  N[Markdown or text notes] --> R[Redaction and sentence extraction]
  R --> E[Deterministic rule engine]
  E --> P[Zod-validated project model]
  P --> W[Editable workbench]
  W --> I[IndexedDB]
  W --> X[ZIP: JSON, HTML, Markdown, Mermaid]
```

The domain core has no React, browser-storage, or network dependency. UI and adapters operate on
the validated project model, which is the single source of truth. See
[Architecture](docs/ARCHITECTURE.md) for boundaries and invariants.

## Install

Requirements:

- Node.js 24 or newer
- npm 11 or newer
- Chromium only for local Playwright E2E runs

```bash
git clone https://github.com/KanadeK/meeting-mocker.git
cd meeting-mocker
npm ci
```

All dependency versions are locked in `package-lock.json`. The app does not need API keys or a
database server.

## Use the interface

```bash
npm run dev
```

1. Pick a synthetic workflow, paste notes, or import a supported file.
2. Generate artifacts. Invalid notes leave the previous valid project intact and show a concrete
   error.
3. Review Prototype, Schema, Tickets, and Evidence.
4. Edit page, entity, form-field, and acceptance text. Move focus away from a field to commit it.
5. Save locally or export a portable ZIP.

The public Pages build is deliberately session-only. It contains synthetic examples and does not
persist projects.

## Repository CLI, API, and UI

Repository task commands:

```bash
npm run demo          # generate inspectable artifacts for all three examples
npm run benchmark     # measure deterministic generation latency
npm run verify        # run the complete local quality gate
npm run package       # build and verify release archives
npm run release-check # verify release state, assets, authors, and hygiene
```

The pure TypeScript API can be used without a browser:

```ts
import { createProjectZip } from "./src/adapters/index";
import { generateProject } from "./src/domain/index";

const project = generateProject(markdown, {
  now: () => "2026-07-23T00:00:00.000Z",
});
const zipBytes = createProjectZip(project);
```

`generateProject` throws `DomainInputError` when it cannot find an explicit actor/action
requirement. `ProjectSchema` is exported for boundary validation. The browser UI is a client of the
same functions used by tests and demo scripts.

## Samples and exports

The [examples](examples) directory contains only fictional content created for this repository:

| Example            | Actors                                    | Main object        | Demonstrated rules                             |
| ------------------ | ----------------------------------------- | ------------------ | ---------------------------------------------- |
| Ecommerce refund   | Customer, Support agent, Finance reviewer | Refund request     | Time window, amount approval, missing evidence |
| Team leave         | Employee, Team lead, People partner       | Leave request      | Review window, coverage, date ordering         |
| Event registration | Attendee, Organizer, Program reviewer     | Event registration | Capacity, email validity, cancellation         |

Each generated export ZIP contains:

- `project.json`: complete source-linked model;
- `schema.json`: navigation, page, and form projection;
- `prototype.html`: standalone low-fidelity prototype;
- `tickets.md`: issue and acceptance drafts;
- `navigation.mmd`: Mermaid source;
- `README.txt`: artifact guide and review warning.

## Testing and evidence

```bash
npm run lint
npm run format:check
npm run typecheck
npm run test:coverage
npm run test:e2e
npm run build
```

The v0.1.0 source gate contains 25 passing unit/integration tests and 4 Playwright paths covering
generation and invalid input, synchronized editing, IndexedDB plus ZIP export, and
keyboard/responsive/accessibility checks. The measured coverage is 95.34% lines globally and
98.98% lines in the domain core. Playwright execution and the product screenshot are produced by
the Linux CI job. See [Benchmark](docs/BENCHMARK.md) and the workflow run linked by the CI badge for
runtime evidence.

Equivalent task entry points are available through `make verify`, `make demo`, `make package`, and
`make release-check`, plus PowerShell and shell wrappers in `scripts/`.

## Privacy and security

- Processing and editing happen locally in the browser.
- IndexedDB persistence requires an explicit save.
- The default app sends no notes, telemetry, or identifiers.
- Common sensitive-value patterns are replaced before source sentences and artifacts are built.
- Exports never include the original unredacted value after a recognized redaction.

Pattern-based detection can miss unusual secrets or over-redact benign text. For the complete
threat model and data lifecycle, read [Privacy and security](docs/PRIVACY_AND_SECURITY.md). Report
vulnerabilities through the private channel described in [SECURITY.md](SECURITY.md).

## Public-repository comparison

A 2026-07-23 public GitHub sample reviewed ten adjacent repositories. It found no active project
with the exact name and a highly isomorphic MVP. This is a scoped search result, not a uniqueness
claim.

Meeting Mocker stays narrow: it combines deterministic extraction, sentence evidence,
synchronized product drafts, explicit open-question safety, and an offline-first browser workflow.
See the sources and overlap table in [Competitor scan](docs/COMPETITOR_SCAN.md).

## Roadmap

Candidate post-v0.1 work:

- user-configurable extraction dictionaries and field rules;
- explicit resolution states for open questions;
- import/export migrations across schema versions;
- printable review mode and richer prototype components;
- optional adapters that preserve the deterministic offline core.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Keep domain changes
deterministic, include regression tests, and use synthetic data only. The project follows the
[Contributor Covenant](CODE_OF_CONDUCT.md).

## FAQ

### Does this use AI?

No. v0.1.0 uses explicit, inspectable TypeScript rules. The same input and clock produce the same
project model.

### Are my notes uploaded?

No. The default application has no note-upload endpoint. Pages is session-only; a local run can
save validated projects to that browser's IndexedDB.

### Why did a sentence not generate an artifact?

The parser requires an explicit actor and supported action, such as “Customer submits a refund
request.” Rephrase vague discussion notes as testable requirements.

### Can generated tickets be treated as approved requirements?

No. They are editable drafts. Source evidence and inference labels make review easier, but a human
must confirm scope, behavior, and unresolved questions.

### Can I open an export without Meeting Mocker?

Yes. The prototype is standalone HTML, tickets are Markdown, the graph is Mermaid text, and JSON
files use the documented schema version.

## License

[MITNC-1.0](LICENSE) © KanadeK
