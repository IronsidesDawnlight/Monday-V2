# Monday Release

*A personality experiment. You may not like it. It may not like you.*

An English-language chat app and MCP server for running Monday with your own API project. The web app supports conversations, temporary chats, searchable memory, file attachments and interactive visuals. A compatible ChatGPT or Codex host adds delegated search, native memory, visualization and task execution where available.

## Project credits

The implementation, tests and documentation in this repository were generated entirely by Codex GPT-6.2 under the project maintainer’s direction. The maintainer supplied the original Monday personality prompt and icon.

## Install with Codex

Paste this into a Codex chat with access to ChatGPT Sites and plugin management:

> Set up https://github.com/IronsidesDawnlight/Monday-V2 for my account. Follow the installer workflow in the README. Deploy a private Site, configure its Monday plugin and verify a temporary chat through the host. Ask me when you need my sign-in, approval or API key entry.

You need an OpenAI API project with billing and access to a supported model. Enter your key in the deployed Site's **Settings → Account**. Codex can handle the build, deployment and plugin packaging. Your host may ask you to approve a connection or install the resulting ZIP.

### Installer workflow for Codex

1. **Prepare the user's deployment.** Read the Sites skill for the current host. Work in a separate checkout, using Node.js 22 or later. For a first install, create a new owner-private Site and fresh R2 storage named `BUCKET`. On a retry, resume the Site, deployment or plugin already created for this installation. Keep the upstream repository clean.
2. **Configure and build.** In the deployment checkout, copy `.openai/hosting.example.json` to `.openai/hosting.json`, set its `project_id` to the new Site ID and retain the MCP capability. Generate 32 cryptographically random bytes, base64-encode them and store the value directly in the Site secret manager as `MONDAY_ACCOUNT_MASTER`. Keep the existing value on retries. Keep secrets out of chat, logs, source and archives. Run `npm ci`, `npm run build`, `npm run validate` and `npm test`. The deployment manifest is ignored upstream; include it in the **Site's own source and deployment archive** as required by the Sites workflow.
3. **Deploy and discover the connection.** Publish privately and wait for a successful deployment with MCP enabled. Sites creates a private app and plugin for the owner. Read the Site with `include_mcp_connection: true`. Retain the returned Site URL, MCP URL and plugin ID. Try the generated plugin's read-only `get_settings` tool. If it needs installation, use Plugin Management to suggest that exact plugin ID and let the user approve it. If installed tools haven't appeared, try a new host chat.
4. **Attach the Monday host skill.** The generated Site plugin exposes the MCP tools. Monday's host behavior, including verbatim replies and delegation, also requires `plugin/skills/monday-chat/SKILL.md`. If the host supports attaching a skill to the connection, attach this file and use the supplied icon. For a host that installs custom ZIP plugins, resolve the **app ID** of the generated Site connection from the host's app metadata or connected app picker. It begins with `asdk_app_`. The Site project ID, MCP URL and plugin ID are different identifiers. Run the following command **after the Site build** (the build recreates `dist/`):

   ```sh
   npm run package:plugin -- "$MONDAY_APP_ID"
   ```

   Set `MONDAY_APP_ID` to the resolved ID before running the command. This writes `dist/monday-release-plugin.zip` containing the manifest, icon, skill and an app binding for this deployment. Install the ZIP as a private plugin using the host's supported installer. Reuse the existing Site app for authentication and storage. If the host only offers a user-operated import or app picker, present the ZIP and the exact remaining action. Report a tools-only connection as partial until the skill is active.
5. **Configure the user's API key.** Give the user their own Site URL and direct them to **Settings → Account → Save key → Test connection**. The key goes directly from that form to the user's Site. Wait for completion, then call `get_settings` via the installed plugin and verify `account.api_key_configured`. The connection test checks model-list access; the chat test below verifies the chosen model.
6. **Verify the finished installation.** In the intended host, invoke Monday Release. Check that `/settings` reaches the host profile. Start a fresh temporary conversation with `/basic Reply with only the word ready.` Verify that `chat` succeeds, the response marks the conversation temporary and the host displays Monday's returned text verbatim. This short test uses the user's API key. If the model is unavailable, use a supported model accessible to the user's project. Report the private Site URL, installed plugin name, tests passed and any outstanding user action. Leave personal data and deployment-specific files out of upstream Git.

## Using Monday

Web and host profiles are independent. Use the Account tab for credentials, ZIP export and batch import. Temporary conversations stay in history and are excluded from memory. Memory can be disabled, retrieved on request or loaded once at the start of a chat. Rebuilds process eligible history in batches and can incur API costs.

In the plugin, use `/settings` to inspect the active profile, `/basic` to start a temporary conversation, `/remember-session` to include it in memory, and `/rebuild-memory` to prepare a snapshot rebuild. In Codex, `/codex` enables delegated tasks. The host skill describes source verification and verbatim delivery of the final Monday reply.

Account ZIP files can contain private transcripts, snapshots, attachments and settings. Store them securely. The single-package limit is 24 MiB or 1,500 data entries. Same-site archives restore rich records. Other installations import transcript text. Credentials are excluded from the export.

## Development

Use Node.js 22 or later. For local development, copy the hosting template to `.openai/hosting.json` and use your own project ID before deploying. The development server uses synthetic local identity and in-memory storage. Run it on loopback only. Production authentication and persistence come from Sites.
