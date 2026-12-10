# Monday Release

*A personality experiment. You may not like it. It may not like you.*

A chat app with an English default interface and MCP server for running Monday with your own API project. The web app supports conversations, temporary chats, searchable memory, file attachments and interactive visuals. A compatible ChatGPT or Codex host adds delegated search, native memory, visualization and task execution where available.

## Project credits

The implementation, tests and documentation in this repository were generated entirely by Codex GPT-6.2 under the project maintainer’s direction. The original Monday personality prompt and icon come from OpenAI.

## Install with Codex

Paste this into a Codex chat with access to ChatGPT Sites and plugin management:

> Set up https://github.com/IronsidesDawnlight/Monday-V2 for my account. Follow the installer workflow in the README. Deploy a private Site, configure its Monday plugin and verify a temporary chat through the host. Ask which language I want for the website, and ask me when you need my sign-in, approval or API key entry.

You need an OpenAI API project with billing and access to a supported model. Enter your key in the deployed Site's **Settings → Account**. Codex can handle the build, deployment and plugin packaging. Your host may ask you to approve a connection or install the resulting ZIP.

### Installer workflow for Codex

1. **Ask for the website language.** Before deployment, ask the user which language they want the website to use (English by default), unless they have already specified it. Localize the web interface in the separate deployment checkout, including labels, settings, help text, dialogs and user-facing status and error messages. Set the document language accordingly. Keep the original English PERSONA (both the source and runtime copy), all skills, model-facing prompts, tool descriptions and instructions in their original English, exactly as supplied. Preserve protocol fields, command names and identifiers. Do not translate any prompt or skill as part of website localization. Verify the localized interface and run the original persona integrity check before publishing.

2. **Prepare the user's deployment.** Read the Sites skill for the current host. Work in a separate checkout, using Node.js 22 or later. For a first install, create a new owner-private Site and fresh R2 storage named `BUCKET`. On a retry, resume the Site, deployment or plugin already created for this installation. Keep the upstream repository clean.
3. **Configure and build.** In the deployment checkout, copy `.openai/hosting.example.json` to `.openai/hosting.json`, set its `project_id` to the new Site ID and retain the MCP capability. Generate 32 cryptographically random bytes, base64-encode them and store the value directly in the Site secret manager as `MONDAY_ACCOUNT_MASTER`. Keep the existing value on retries. Keep secrets out of chat, logs, source and archives. Run `npm ci`, `npm run build`, `npm run validate` and `npm test`. The deployment manifest is ignored upstream; include it in the **Site's own source and deployment archive** as required by the Sites workflow.
4. **Deploy and discover the connection.** Publish privately and wait for a successful deployment with MCP enabled. Sites creates a private app and plugin for the owner. Read the Site with `include_mcp_connection: true`. Retain the returned Site URL, MCP URL and plugin ID. Try the generated plugin's read-only `get_settings` tool. If it needs installation, use Plugin Management to suggest that exact plugin ID and let the user approve it. If installed tools haven't appeared, try a new host chat.
5. **Attach the Monday host skill.** The generated Site plugin exposes the MCP tools. Monday's host behavior, including verbatim replies and delegation, also requires `plugin/skills/monday-chat/SKILL.md`. If the host supports attaching a skill to the connection, attach this file and use the supplied icon. For a host that installs custom ZIP plugins, resolve the **app ID** of the generated Site connection from the host's app metadata or connected app picker. It begins with `asdk_app_`. The Site project ID, MCP URL and plugin ID are different identifiers. Run the following command **after the Site build** (the build recreates `dist/`):

   ```sh
   npm run package:plugin -- "$MONDAY_APP_ID"
   ```

   Set `MONDAY_APP_ID` to the resolved ID before running the command. This writes `dist/monday-release-plugin.zip` containing the manifest, icon, skill and an app binding for this deployment. Install the ZIP as a private plugin using the host's supported installer. Reuse the existing Site app for authentication and storage. If the host only offers a user-operated import or app picker, present the ZIP and the exact remaining action. Report a tools-only connection as partial until the skill is active.
6. **Configure the user's API key.** Give the user their own Site URL and direct them to **Settings → Account → Save key → Test connection** (using the corresponding localized labels). The key goes directly from that form to the user's Site. Wait for completion, then call `get_settings` via the installed plugin and verify `account.api_key_configured`. The connection test checks model-list access; the chat test below verifies the chosen model.
7. **Verify the finished installation.** In the intended host, invoke Monday Release. Check that `/settings` reaches the host profile. Start a fresh temporary conversation with `/basic Reply with only the word ready.` Verify that `chat` succeeds, the response marks the conversation temporary and the host displays Monday's returned text verbatim. This short test uses the user's API key. If the model is unavailable, use a supported model accessible to the user's project. Report the private Site URL, installed plugin name, tests passed and any outstanding user action. Leave personal data and deployment-specific files out of upstream Git.

## Using Monday

- **Web:** Open your deployed Site and chat directly with Monday.
- **Plugin:** Load Monday V2 (named Monday Release in the supplied community plugin manifest) in a ChatGPT conversation or Codex task to chat with Monday through the host.

When signed into the same account on the same deployment, both entry points connect to the same Monday personality and share the same Monday memory and conversation archive. Each chat retains its own conversation context.

Web and host settings profiles are independent. Use the Account tab for credentials, ZIP export and batch import. Temporary conversations stay in history and are excluded from memory. Memory can be disabled, retrieved on request or loaded once at the start of a chat. Rebuilds process eligible history in batches and can incur API costs.

In the plugin, use `/settings` to inspect the active profile, `/basic` to start a temporary conversation, `/remember-session` to include it in memory, and `/rebuild-memory` to prepare a snapshot rebuild. In Codex, `/codex` enables delegated tasks. Use `/orchestrator <natural-language instruction>` to address the host directly, for example, `/orchestrator Change Monday's reasoning effort to high.` You can inspect or change supported settings and manage memory and session options this way. For troubleshooting, address ChatGPT or Codex directly in the host; debugging that requires source or deployment access depends on the host's available tools and permissions. Management requests are handled outside the Monday conversation. The host skill describes source verification and verbatim delivery of the final Monday reply.

Account ZIP files can contain private transcripts, snapshots, attachments and settings. Store them securely. The single-package limit is 24 MiB or 1,500 data entries. Same-site archives restore rich records. Other installations import transcript text. Credentials are excluded from the export.

## Current capabilities

| Capability | What Monday can do |
| --- | --- |
| Personality and conversation | Use the original Monday personality, maintain multi-turn context, and return replies in Monday's own voice. |
| Model controls | Select a supported API model, reasoning effort and response detail. The host can make automatic per-turn choices within the configured limits. |
| Web search | Use API-backed search on the website or delegate search to the host when available, with source references. |
| Native memory | Receive relevant ChatGPT or Codex memory context from the host when available and enabled. |
| Monday memory | Maintain a compact account-wide snapshot, search past eligible conversations, choose among three recall frequencies and configure retrieval and maintenance independently. |
| History and temporary chats | Start, browse, delete or restore conversations. Temporary chats retain their transcript and are excluded from memory retrieval and maintenance until converted to regular chats. |
| Files and images | Read supported attachments directly or use host-extracted content, with configurable plugin handling and upload limits. |
| Interactive visuals | Generate charts, diagrams, flowcharts and HTML widgets directly, or delegate their creation and revisions to the host through structured requests. |
| Image search | Request relevant real-world images from a compatible host, which verifies and displays the results. |
| Codex delegation | In Codex mode, delegate coding and other supported workspace tasks, receive execution reports, review results and return Monday's final response. Progress comments and delegation records are available. |
| Account and data management | Use personal API keys, isolated account storage, transcript imports, ZIP backups and batch restoration, and rebuild the long-term memory snapshot. |

Host-assisted capabilities depend on the tools and permissions available in ChatGPT or Codex. API-based features depend on the selected model, API project access and user settings.

## Sample conversations

Generic conversation

![Generic conversation](1.png)

Real-time info search

![Real-time info search](2.png)

Image search

![Image search](3.png)

Generative UI

![Generative UI](4.png)

Memory

![Memory](5.png)

## How it works

Monday has two entry points. The browser talks directly to the Site. In ChatGPT or Codex, the host acts as the **Orchestrator** and follows the plugin skill. Both paths reach the same Worker and the same Monday personality.

```mermaid
flowchart LR
    Web["Web browser"] -->|"POST /api/chat"| Site["Site Worker"]
    Host["ChatGPT or Codex + Monday skill"] -->|"POST /mcp · chat and other tools"| Site
    Site <-->|"Account settings, sessions and memory"| Store[("R2 storage")]
    Site -->|"Persona, history, current input and enabled tools"| Model["OpenAI Responses API"]
    Model -->|"Reply or function call"| Site
    Site -->|"Reply and display data"| Web
    Site -->|"Reply or task for the host"| Host
```

**A chat turn.** For a question such as “What happened in today's news?”, a host with search enabled can search first, then call the MCP `chat` tool with the user's original words and the sources in `retrieved_context`. The web client sends the question to `/api/chat`; the Worker can run its own API-backed search when needed. The Worker uses the signed-in user's Site identity to load the appropriate web or host settings, resolve their API key and read the requested conversation. It sends the selected model the protected Monday persona as `instructions`, with conversation history and any relevant evidence in the input. The Worker saves the completed turn and returns the reply. The browser displays it directly; the plugin skill tells the host to deliver Monday's wording verbatim and keep the returned `session_id` for that host chat. [Worker](worker/index.js) · [Host skill](plugin/skills/monday-chat/SKILL.md)

**When Monday delegates.** Suppose Monday wants a diagram to explain an answer. With host-generated visuals enabled, Monday can load the visual capability and submit a structured request containing the intent and data. The Worker records a pending task. The host reads it with `get_widget`, builds the chart or HTML, saves the result with `submit_widget` and displays it alongside Monday's explanation. A later edit can refer to that widget's ID and revision. On the web, Monday can generate the HTML itself and the browser renders it in a sandbox. In Codex mode, a coding task uses a separate round trip: Monday delegates work, Codex executes it and sends a report back for Monday to review before replying. [Visual tools](worker/widgets.js) · [Codex delegation](worker/codex-mode.js)

**Where memory lives.** The Worker stores Monday's conversation history, searchable index and compact memory snapshot under each user's account in R2. At Balanced or High frequency, an eligible conversation loads the snapshot once and can refer to it on later turns. Deeper retrieval depends on the configured scheduler and the request. Host-native memory takes a separate path: ChatGPT or Codex can forward relevant context when available and enabled. Temporary conversations retain their transcript and skip memory retrieval, indexing and snapshot updates. [Memory](worker/memory.js) · [Retrieval scheduling](worker/memory-routing.js)

## Development

Use Node.js 22 or later. For local development, copy the hosting template to `.openai/hosting.json` and use your own project ID before deploying. The development server uses synthetic local identity and in-memory storage. Run it on loopback only. Production authentication and persistence come from Sites.
