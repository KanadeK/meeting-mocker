# Privacy and security

Meeting Mocker is local-first:

- Notes are parsed in the browser.
- Projects are stored in the browser's IndexedDB only after an explicit save.
- The default app sends no notes, analytics, or identifiers over the network.
- Bundled examples are synthetic and MIT-licensed with this repository.
- Common credential, token, email, and phone patterns are redacted before artifacts are generated.

## Boundaries

Rule-based redaction reduces accidental disclosure but is not a data-loss prevention guarantee.
Review exports before sharing them. Browser storage is not encrypted by Meeting Mocker and should
not be treated as a secrets vault.

The read-only Pages demo contains only repository-bundled synthetic examples and disables project
persistence.
