# Monday Release

*A personality experiment. You may not like it. It may not like you.*

An English-language chat app and MCP server for running Monday with your own API project. The web app supports conversations, temporary chats, searchable memory, file attachments and interactive visuals. A compatible ChatGPT or Codex host adds delegated search, native memory, visualization and task execution where available.

## Set up your own deployment with Codex

1. Give this repository to Codex and ask it to deploy a **new private ChatGPT Site** from the source. Use a fresh R2 binding named `BUCKET`. The platform must supply trusted, authenticated site user identities to the worker. For a different hosting platform, implement equivalent authentication before enabling account routes.
2. Use the new Site's project ID in `.openai/hosting.json`. Enable the `mcp` capability as shown in the manifest template. Configure a new secret named `MONDAY_ACCOUNT_MASTER` with 32 cryptographically random bytes encoded as base64, using the hosting secret manager. Keep it stable across deployments. This encrypts account keys and signs local backups.
3. Run `npm ci`, `npm run build`, `npm run validate` and `npm test`. Package `.openai/hosting.json` and `dist/` and publish the new Site with the Sites workflow.
4. Sign in to the new site. Under **Settings → Account**, save your own OpenAI API key and choose **Test connection**. This tests model-list access. Actual chat availability depends on the selected model and reasoning level in your API project. Adjust the model allowlist and selector together when targeting a different model family.
5. Register a private MCP connection to the new site's authenticated `/mcp` endpoint. In your host's plugin setup, attach **your own connection** and the `plugin/skills/monday-chat/SKILL.md` skill. Use the included plugin manifest and icon. For hosts that require an app manifest, generate it with your connection ID. Verify `tools/list`, `get_settings` and a new temporary chat before sharing the installation.
6. Each participant supplies an individual key. Use authenticated access controls appropriate to your deployment before inviting participants.

## Using Monday

Web and host profiles are independent. Use the Account tab for credentials, ZIP export and batch import. Temporary conversations stay in history and are excluded from memory. Memory can be disabled, retrieved on request or loaded once at the start of a chat. Rebuilds process eligible history in batches and can incur API costs.

In the plugin, use `/settings` to inspect the active profile, `/basic` to start a temporary conversation, `/remember-session` to include it in memory, and `/rebuild-memory` to prepare a snapshot rebuild. In Codex, `/codex` enables delegated tasks. The host skill describes source verification and verbatim delivery of the final Monday reply.

Account ZIP files can contain private transcripts, snapshots, attachments and settings. Store them securely. The single-package limit is 24 MiB or 1,500 data entries. Same-site archives restore rich records. Other installations import transcript text. Credentials are excluded from the export.

## Development

Use Node.js 22 or later. For local development, copy the hosting template to `.openai/hosting.json` and use your own project ID before deploying. The development server uses synthetic local identity and in-memory storage. Run it on loopback only. Production authentication and persistence come from Sites.
