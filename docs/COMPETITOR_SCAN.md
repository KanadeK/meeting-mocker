# Public repository competitor scan

Scan date: 2026-07-23

## Method and naming decision

`gh auth status` identified the configured account as `KanadeK`, but its local token was invalid.
The exact-name and related-repository reads were therefore completed through GitHub's public Search
REST API, the same public repository index used by `gh search repos`. Account authorization is
rechecked separately before any remote write.

Queries covered the exact name `Meeting Mocker`, exact slug `meeting-mocker`, meeting-note
generators, prototype generators, requirement tools, and acceptance-criteria generators.

- Exact name: 0 results.
- Exact slug: no exact repository match. One unrelated long name contained the query terms.
- Decision: keep `Meeting Mocker` and `meeting-mocker`.

## Relevant sample

Stars and update timestamps are point-in-time GitHub search values.

| Repository                                                                                                                                | Stars | Updated (UTC) | Main capability                                                 | Overlap with Meeting Mocker                                                                        |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ----: | ------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| [cj649934578-sudo/requirement-assistant](https://github.com/cj649934578-sudo/requirement-assistant)                                       |     1 | 2026-04-30    | Turns mixed requirement fragments into structured outputs       | Strong input and traceability overlap; no unified editable mock/schema/ticket workspace described  |
| [millerzhang0723-cmd/prd-generator](https://github.com/millerzhang0723-cmd/prd-generator)                                                 |     6 | 2026-05-21    | Generates structured Markdown PRDs from notes and prototypes    | Shares requirement structuring and acceptance criteria; output remains PRD-centered                |
| [AllenZenghuge/prototype-generator](https://github.com/AllenZenghuge/prototype-generator)                                                 |     0 | 2026-07-21    | Generates HTML prototypes from requirement documents            | Shares prototype output; does not center source-linked tickets and open-question safety            |
| [Swastikaa-06m/application-generator](https://github.com/Swastikaa-06m/application-generator)                                             |     0 | 2026-07-21    | Creates browser-only CRUD prototypes from business requirements | Shares local prototype generation; targets runnable CRUD rather than reviewable planning artifacts |
| [NGeff/StoryForge](https://github.com/NGeff/StoryForge)                                                                                   |     1 | 2025-11-21    | Converts wireframes into user stories and acceptance criteria   | Reverses the input direction and lacks meeting-note to mock generation                             |
| [SalimKashou/AC-PromptSmith](https://github.com/SalimKashou/AC-PromptSmith)                                                               |     1 | 2026-02-19    | Builds local acceptance-criteria prompts                        | Shares local-first acceptance work; does not generate the product model or prototype               |
| [Sandeep11012000/GEN-AI---BA---Story---Generator](https://github.com/Sandeep11012000/GEN-AI---BA---Story---Generator)                     |     0 | 2026-07-16    | Generates stories, Gherkin, and testing drafts                  | Shares tickets and GWT output; depends on an LLM and does not expose deterministic evidence rules  |
| [RobWiggins/AI-Product-Requirements-and-Planning-Generator](https://github.com/RobWiggins/AI-Product-Requirements-and-Planning-Generator) |     0 | 2026-06-11    | Produces PRDs, stories, scope, roadmaps, and release plans      | Broad planning overlap; Meeting Mocker stays narrower and adds synchronized low-fidelity UI schema |
| [vishweshpenkar06/Meeting-Mind](https://github.com/vishweshpenkar06/Meeting-Mind)                                                         |     2 | 2026-07-21    | AI meeting-notes generator                                      | Shares the meeting domain but summarizes instead of converting notes into product artifacts        |
| [MKumaranAutomation/AITestCaseGenerator](https://github.com/MKumaranAutomation/AITestCaseGenerator)                                       |     1 | 2026-04-22    | Generates test cases from requirements and acceptance criteria  | Shares testing output only; no note parsing, prototype, schema, or source evidence                 |

## Differentiation

The sample did not reveal an active, same-name repository with a highly isomorphic MVP. Meeting
Mocker deliberately combines five narrower capabilities:

1. deterministic and inspectable extraction rules;
2. sentence-level provenance and explicit inference labels;
3. one editable model that keeps mock pages, schemas, tickets, and GWT drafts synchronized;
4. open questions that remain unconfirmed;
5. offline examples, browser persistence, and exports with no hosted AI dependency.

No uniqueness claim is made beyond this public-repository sample.
