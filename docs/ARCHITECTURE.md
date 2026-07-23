# Architecture

Meeting Mocker separates deterministic product reasoning from browser and file adapters.

## Boundaries

- `src/domain`: schemas, sentence extraction, explicit inference rules, projection generation,
  traceability, edits, and exports. It has no UI or network dependency.
- `src/adapters`: file import and IndexedDB persistence. Adapters validate data at the boundary.
- `src/components`: client-side workbench components. Components call the domain API and render
  its state.
- `src/app`: Next.js routes, metadata, and page composition.
- `scripts`: reproducible demo, benchmark, package, security scan, and release checks.

## Data flow

```mermaid
flowchart LR
  N[Markdown or text notes] --> R[Redaction and sentence extraction]
  R --> E[Explicit rule engine]
  E --> P[Project model with evidence]
  P --> W[Editable workbench]
  W --> S[IndexedDB]
  W --> X[JSON, HTML, Markdown, and ZIP exports]
```

The project model is the single source of truth. A user edit updates that model and regenerates
dependent prototype and acceptance text through pure functions.

## Trust model

Generated content is a draft. Source-backed statements include sentence IDs; unsupported
inferences are labeled. Open questions remain open and cannot silently become confirmed
requirements.
