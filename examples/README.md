# Synthetic examples

These three meeting-note files are fictional and were created for Meeting Mocker:

- `ecommerce-refund.md`: refund intake, review, approval threshold, rejection, and one open
  question;
- `team-leave.md`: leave intake, review, approval, recording, date rules, and one open question;
- `event-registration.md`: registration, capacity review, confirmation, cancellation, and one open
  question.

Names, organizations, workflows, and values do not describe real people or businesses. The files
are licensed under the repository's MIT license and are safe to use offline in tests, demos, and
documentation.

Generate complete artifacts:

```bash
npm run demo
```

The command writes one directory per example under `demo-output/`, including validated project and
schema JSON, standalone prototype HTML, ticket Markdown, Mermaid source, and a ZIP containing the
same review materials.
