# Contributing

Thank you for improving Meeting Mocker.

## Local workflow

1. Fork the repository and create a focused branch.
2. Install locked dependencies with `npm ci`.
3. Add or update tests for behavioral changes.
4. Run `npm run verify`.
5. Open a pull request using the repository template.

Keep domain logic in `src/domain` pure and deterministic. UI components may call domain
functions, but domain modules must not import React, browser globals, network clients, or storage.

Synthetic examples only. Do not include real meeting notes, personal data, credentials, or
copyright-restricted material.
