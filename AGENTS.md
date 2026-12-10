# Maintaining Monday Release

Preserve the exact bytes of worker/monday-prompt.txt, the PERSONA runtime copy and the pinned SHA-256 in scripts/check-persona.mjs. Never change these during general maintenance. An explicit request to change the original personality is required. Keep tool descriptions and reference material separate from PERSONA.

Run npm run build, npm run validate and npm test after changes. Use synthetic accounts and fixtures for tests. Keep account records, source transcripts, API keys and deployment-specific identifiers outside the community repository.
