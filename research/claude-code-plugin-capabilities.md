# What a Claude Code plugin can ship (as of 2026-12-16)

Research for GitHub issue #2, "What can a Claude Code plugin ship today?"

Question: what can a Claude Code plugin ship and do in December 2026, and which limits matter for the Mentor? The Mentor is a patient tutor for complete beginners who build small static websites. It keeps a learning record outside the learner's project folder.

Sources: the official docs at code.claude.com, which the docs read on 2026-12-16, and the `anthropics/claude-plugins-official` GitHub repo. The newest changelog entry is **v2.1.348, dated December 15, 2026** ([changelog](https://code.claude.com/docs/en/changelog)). Anything I couldn't confirm in a primary source is marked **UNVERIFIED**.

---

## TL;DR

| Capability | Can a plugin ship it? | Key limit for the Mentor |
|---|---|---|
| Skills | Yes (`skills/<name>/SKILL.md`) | Namespaced `/<plugin>:<skill>`. Only descriptions sit in context until a skill is invoked. Description text is truncated at 1,536 chars |
| Slash commands | Yes (`commands/`), but this is the legacy format. The docs say to prefer skills | Same frontmatter as skills |
| Subagents | Yes (`agents/`) | Plugin agents **ignore** `permissionMode`, `hooks`, `mcpServers`, `initialPrompt`. Output styles don't reach subagents |
| Hooks | Yes (`hooks/hooks.json`), about 35 events | SessionStart/UserPromptSubmit/Stop can inject context. Injected text is capped at 10,000 chars. Hooks run unsandboxed with the user's privileges |
| Output styles | Yes (`output-styles/`) | `force-for-plugin: true` auto-applies the style and **overrides the user's choice**. Only one style is active at a time |
| Persistent data dir | Yes, `${CLAUDE_PLUGIN_DATA}` = `~/.claude/plugins/data/<id>/` | Survives updates. **Deleted on uninstall by default.** Not exported to the Bash tool's environment |
| Permission defaults/settings | **No documented way** to ship `permissions` | Workarounds: skill `allowed-tools`, `PreToolUse`/`PermissionRequest` hooks |
| MCP servers | Yes (`.mcp.json`, inline, or `.mcpb` bundle) | stdio servers run unsandboxed. Tools are named `mcp__plugin_<plugin>_<server>__<tool>` |
| GitHub-hosted marketplace | Yes (`/plugin marketplace add owner/repo`) | **Auto-update is off by default for third-party marketplaces** |
| Windows | Native Windows 10 1809+ is supported. Git Bash is optional | Hook shell depends on whether Git Bash is installed. **No sandboxing on native Windows** |

---

## 1. Plugin structure and manifest

- A plugin is a directory with an optional `.claude-plugin/plugin.json`. `name` is its only required field. Every component is namespaced under that name ([manifest reference](https://code.claude.com/docs/en/plugins/manifest-reference)).
- The standard layout has `skills/`, `commands/`, `agents/`, `hooks/hooks.json`, `.mcp.json`, `.lsp.json`, `output-styles/`, `workflows/`, `themes/`, `monitors/monitors.json` and `bin/` ([manifest reference, "Standard layout"](https://code.claude.com/docs/en/plugins/manifest-reference)).
- **A `CLAUDE.md` at the plugin root is not loaded.** The docs say: "To include instructions that load into Claude's context, put them in a skill" ([manifest reference](https://code.claude.com/docs/en/plugins/manifest-reference); [components](https://code.claude.com/docs/en/plugins/components)).
- Unknown top-level manifest keys are stripped with a validator warning ([manifest reference, "Unrecognized fields"](https://code.claude.com/docs/en/plugins/manifest-reference)).
- `userConfig` declares options Claude Code prompts the user for when the plugin is enabled. Each option has a type: string, number, boolean, directory or file. Values reach the plugin in two ways:
  - as `${user_config.KEY}`, substituted in MCP/LSP config, exec-form hook `args`, and skill/agent content;
  - as the environment variable `CLAUDE_PLUGIN_OPTION_<KEY>` in hook processes ([manifest reference, "User configuration"](https://code.claude.com/docs/en/plugins/manifest-reference)).
- The `engines.claude-code` semver range requires v2.1.323+. Versions v2.0.15 through v2.1.75 reject a manifest that contains it ([manifest reference, Fields](https://code.claude.com/docs/en/plugins/manifest-reference)).
- `bin/` executables go on the Bash tool's `PATH`. Plugin `bin/` entries come after the user's own PATH entries, so they can't shadow system commands. claude.ai and Cowork refuse to install a plugin that has a top-level `bin/` ([components, "Executables"](https://code.claude.com/docs/en/plugins/components)).
- **Plugins can be installed from the terminal, the desktop app (Code tab) and VS Code**, and all three read the same settings files. Cloud sessions use plugins added to the user's claude.ai account instead ([install](https://code.claude.com/docs/en/plugins/install)).

## 2. Skills and slash commands

- A skill is `skills/<name>/SKILL.md`. It runs as `/<plugin>:<name>`, and Claude also invokes it on its own when the `description` matches the task ([components, Skills](https://code.claude.com/docs/en/plugins/components)).
- Commands (`commands/*.md`) are "the older format, and skills supersede them for new work" ([components, Commands](https://code.claude.com/docs/en/plugins/components)).
- Frontmatter fields and how they behave ([skills](https://code.claude.com/docs/en/skills)):

  | Field | What it does |
  |---|---|
  | `description`, `when_to_use` | Used in the skill listing that Claude reads |
  | `disable-model-invocation` | User-only skill. Its description is also left out of context |
  | `user-invocable: false` | Claude-only skill |
  | `allowed-tools` | Pre-approves tools while the skill is active |
  | `model`, `effort` | Model and effort for the skill's turn |
  | `context: fork` + `agent` | Runs the skill in a forked subagent |
  | `hooks` | Hooks scoped to the skill |
  | `paths` | Glob patterns that activate the skill |
  | `shell` | `bash` or `powershell` for `!` command blocks |

- Context budget: "skill descriptions are loaded into context so Claude knows what's available, but full skill content only loads when invoked." The combined `description` + `when_to_use` "is truncated at 1,536 characters". The docs recommend keeping `SKILL.md` under 500 lines. After auto-compaction, the latest invocation of each skill is re-attached: first 5,000 tokens each, 25,000 tokens in total ([skills](https://code.claude.com/docs/en/skills)).
- Dynamic context: `` !`command` `` runs before Claude sees the skill, and its output replaces the placeholder. "A failed command aborts the entire skill invocation" ([skills](https://code.claude.com/docs/en/skills)).
- `${CLAUDE_PLUGIN_ROOT}` and `${CLAUDE_PLUGIN_DATA}` are substituted inline in skill, command and agent Markdown ([manifest reference, "Where each variable resolves"](https://code.claude.com/docs/en/plugins/manifest-reference)). `${CLAUDE_SKILL_DIR}` resolves to the skill's own directory ([skills](https://code.claude.com/docs/en/skills)).
- v2.1.94 fixed "plugin skill hooks defined in YAML frontmatter being silently ignored" ([changelog 2.1.94](https://code.claude.com/docs/en/changelog#2-1-94)).

## 3. Subagents

- A subagent is `agents/*.md`. It is named `<plugin>:<name>` and can be invoked with `@agent-<plugin>:<name>` ([components, Agents](https://code.claude.com/docs/en/plugins/components)).
- Supported plugin-agent frontmatter: `name`, `description`, `model`, `effort`, `maxTurns`, `autoCompactWindow`, `tools`, `disallowedTools`, `skills`, `memory`, `background`, `omitClaudeMd`, `isolation`, `color`. **Ignored:** `permissionMode`, `hooks`, `mcpServers`, `initialPrompt` ([components, Agents](https://code.claude.com/docs/en/plugins/components); [sub-agents](https://code.claude.com/docs/en/sub-agents)).
- **The `memory` field gives an agent a persistent memory directory** ([sub-agents](https://code.claude.com/docs/en/sub-agents)):

  | Scope | Directory |
  |---|---|
  | `user` | `~/.claude/agent-memory/<agent>/` |
  | `project` | `.claude/agent-memory/<agent>/` |
  | `local` | `.claude/agent-memory-local/<agent>/` |

  The agent's prompt includes the first 200 lines or 25 KB of `MEMORY.md`. Read, Write and Edit are added to the agent's tools. The field "has no effect" if auto memory is turned off.
- A subagent starts with a fresh context: its own system prompt plus CLAUDE.md. "**Output style**: a subagent runs its own system prompt, so your output style doesn't shape its responses, except in a fork" ([sub-agents](https://code.claude.com/docs/en/sub-agents)).
- The main thread can run *as* an agent with `claude --agent <name>` or the `"agent"` setting, and plugin agents can be named this way (`--agent my-plugin:security-reviewer`). The agent's prompt "replaces the default Claude Code prompt the same way `--system-prompt` does" ([sub-agents](https://code.claude.com/docs/en/sub-agents); [settings-reference#agent](https://code.claude.com/docs/en/settings-reference#agent)).
  - **UNVERIFIED:** whether a plugin can make its agent the default main-thread agent by itself. I found no documented plugin-shipped `settings.json` (see §7). The `agent` key is documented only in user, project, local and managed settings.
- Subagents can nest up to three layers below the main conversation by default ([sub-agents](https://code.claude.com/docs/en/sub-agents)).

## 4. Hooks

### Where they live and how they run

- Plugin hooks go in `hooks/hooks.json`, with the event map under a top-level `"hooks"` key, or in the manifest `hooks` key. "Claude Code registers them when a session loads the plugin, and they fire on their events from then on" ([components, Hooks](https://code.claude.com/docs/en/plugins/components)).
- Hook types: `command`, `http`, `mcp_tool`, `prompt` and `agent`. `agent` is experimental ([hooks](https://code.claude.com/docs/en/hooks)).
- Default timeouts: 600 s for command, http and mcp_tool hooks; 30 s for prompt hooks and for UserPromptSubmit; 60 s for agent hooks. SessionEnd hooks share a 1.5 s budget ([hooks](https://code.claude.com/docs/en/hooks)).
- **Context cap:** `additionalContext`, `systemMessage`, `initialUserMessage` and plain stdout are each capped at 10,000 characters. Above the cap, Claude Code saves the output to a file and passes Claude the path plus a 2,000-character preview. "Claude isn't asked to read the file" ([hooks](https://code.claude.com/docs/en/hooks)).

### Events relevant to the Mentor

All rows from [hooks](https://code.claude.com/docs/en/hooks).

| Event | Matchers | Can block? | Can inject? | Notes |
|---|---|---|---|---|
| `SessionStart` | `startup`, `resume`, `clear`, `compact`, `fork` | No | Yes: `additionalContext` "at the start of the conversation, before the first prompt". Plain stdout also counts | Also `sessionTitle`, `watchPaths`, `reloadSkills`, and `initialUserMessage` (non-interactive/SDK/VS Code/cloud only). `CLAUDE_ENV_FILE` persists environment variables for later shell commands, but not for PowerShell-run hooks. Plugin hooks that supply `initialUserMessage`/`sessionTitle` "must be installed before the session starts" |
| `UserPromptSubmit` | none | Yes: `decision: "block"` + `reason` (shown to the user, not added to context), or exit 2 | Yes: `additionalContext` "alongside the submitted prompt" | Default timeout 30 s. On timeout the output is discarded and the prompt still goes through, unless `onFailure: "block"` |
| `PreToolUse` | tool name | Yes: `permissionDecision` `allow`/`deny`/`ask`/`defer`, or exit 2 = deny | Yes | `updatedInput` rewrites the tool input. Deny/ask rules are still evaluated. Precedence: deny > defer > ask > allow |
| `PermissionRequest` | tool name | Decides through `decision.behavior` allow/deny | n/a | `updatedPermissions` can add rules to `session`, `localSettings`, `projectSettings` or `userSettings` |
| `PostToolUse` | tool name | No (the tool already ran). Exit 2 shows stderr to Claude | Yes | Good for "after the learner's file was edited…" |
| `Stop` / `SubagentStop` | none / agent type | Yes: `decision: "block"` + `reason` keeps Claude working | Yes | Gets `stop_hook_active` and `last_assistant_message`. After 8 consecutive continuations the next block is overridden (`CLAUDE_CODE_STOP_HOOK_BLOCK_CAP`) |
| `PreCompact` | `manual`, `auto` | Yes | stdout becomes "instructions for the compaction summary" | Useful to keep learner state alive across compaction |
| `PostCompact` | `manual`, `auto` | No | n/a | Input includes `compact_summary` |
| `SessionEnd` | `clear`, `resume`, `logout`, `prompt_input_exit`, `other` | No | No | 1.5 s budget. "Plugin-provided timeouts don't raise the budget" |

### Shell and Windows behaviour

- **Shell form vs exec form.** A hook runs in exec form when it sets `args` and in shell form when it doesn't ([hooks, Exec form and shell form](https://code.claude.com/docs/en/hooks#exec-form-and-shell-form)).
  - Shell form uses `sh -c` on macOS/Linux, **Git Bash on Windows, or PowerShell when Git Bash isn't installed**.
  - The `shell` field (`"bash"` or `"powershell"`) chooses the shell explicitly.
  - On Windows, exec form needs a real `.exe`. `.cmd`/`.bat` shims need shell form or `node <script>`.
- Paths: on Windows, most substituted paths use forward slashes (`C:/Users/...`). They keep backslashes in exec form and in PowerShell-run hooks ([manifest reference](https://code.claude.com/docs/en/plugins/manifest-reference); [plugins troubleshooting](https://code.claude.com/docs/en/plugins/troubleshooting#claude-plugin-root-shows-forward-slashes-on-windows)).

### Security

- "command hooks and monitors are shell commands that run with your full user permissions." Hooks, monitors and MCP/LSP servers run "outside the sandbox" ([plugin security](https://code.claude.com/docs/en/plugins/security)).
- Admins can block plugin hooks with `allowManagedHooksOnly` ([hooks, Hook locations](https://code.claude.com/docs/en/hooks#hook-locations)).

## 5. Output styles, including the built-in "Learning" style

### Plugins can ship output styles

- A plugin's `output-styles/<name>.md` appears in `/output-style` as `<plugin>:<name>` ([components, Themes and output styles](https://code.claude.com/docs/en/plugins/components); [output styles](https://code.claude.com/docs/en/output-styles)).
- Frontmatter fields: `name`, `description`, `keep-coding-instructions`, and `force-for-plugin`. The docs define `force-for-plugin` as "Plugin output styles only. Set to `true` to apply this style automatically whenever the plugin is enabled. Overrides the user's `outputStyle` setting. If multiple enabled plugins set this, Claude Code uses the first one loaded" ([output styles, Frontmatter reference](https://code.claude.com/docs/en/output-styles)).
- Plugin output styles have supported `keep-coding-instructions` since v2.1.94 ([changelog 2.1.94](https://code.claude.com/docs/en/changelog#2-1-94)).

### How a style interacts with the default coding system prompt

All points from [output styles, "How output styles work"](https://code.claude.com/docs/en/output-styles), except where noted.

- Custom styles **leave out Claude Code's built-in software-engineering instructions** unless `keep-coding-instructions: true`. Those instructions cover "how to scope changes, write comments, and verify work".
- "The shorter system prompt doesn't include that section, so the field has no effect there." Setting `CLAUDE_CODE_SIMPLE_SYSTEM_PROMPT=0` selects the full prompt on any model. **UNVERIFIED:** which models get the shorter prompt by default.
- Style instructions are delivered as system reminders in the conversation, not inside the system prompt ([glossary, System prompt](https://code.claude.com/docs/en/glossary#system-prompt)). Switching styles mid-session takes effect on the next message (since v2.1.251).
- Styles apply to the main conversation and to forks, not to other subagents.
- Only one style is active. The `outputStyle` setting takes a single name ([output styles, Change your output style](https://code.claude.com/docs/en/output-styles)).

### Built-in styles

The built-ins are Default, Proactive, Concise, Explanatory and Learning. **Each built-in keeps the Default instructions and adds its own** ([output styles](https://code.claude.com/docs/en/output-styles)).

- **Learning** "adds the same `Insight` blocks as the Explanatory style and also asks you to write some of the code."
  - Claude handles routine implementation itself. "When it reaches a piece with a real design decision, such as error handling, a data structure, or business logic with more than one valid approach, it leaves a few lines for you."
  - It marks the spot with a `TODO(human)` comment and sends a "● Learn by Doing" request with **Context / Your Task / Guidance** sections.
  - Then it "stops and waits". After the user writes the code, Claude "responds with one `Insight` about your code and continues the task."
- The docs say these styles produce longer responses and use more output tokens.
- The docs also say an output style is not enforced: "It doesn't guarantee that something always happens or never happens". Anything that must always happen belongs in a hook.

### Precedent: Anthropic's SessionStart-hook version of Learning

`anthropics/claude-plugins-official` ships `learning-output-style` (v1.0.1). It recreates the Learning and Explanatory behaviour **as a SessionStart hook that injects `additionalContext`**, not as an output style.

- Its README says: "This SessionStart hook pattern is roughly equivalent to CLAUDE.md, but it is more flexible and allows for distribution through plugins" ([README](https://github.com/anthropics/claude-plugins-official/blob/main/plugins/learning-output-style/README.md); [hooks.json](https://github.com/anthropics/claude-plugins-official/blob/main/plugins/learning-output-style/hooks/hooks.json); [session-start.sh](https://github.com/anthropics/claude-plugins-official/blob/main/plugins/learning-output-style/hooks-handlers/session-start.sh)).
- Its hook command is `bash "${CLAUDE_PLUGIN_ROOT}/hooks-handlers/session-start.sh"`.
- **Inference, not tested:** on native Windows without Git Bash, `bash` may not exist, so this pattern would likely fail there.
- The README still calls Learning "unshipped", which is out of date: the current docs list Learning as built-in.

## 6. Persistent data directory

- **`${CLAUDE_PLUGIN_DATA}` exists.** It resolves to `~/.claude/plugins/data/<id>/` and is "created on first reference and kept across plugin updates". In `<id>`, every character other than a letter, digit, `_` or `-` becomes `-`; for example `my-plugin@my-marketplace` becomes `my-plugin-my-marketplace` ([manifest reference, Environment variables](https://code.claude.com/docs/en/plugins/manifest-reference); [components, "Reference plugin paths and store data"](https://code.claude.com/docs/en/plugins/components)).
- **It is deleted on uninstall by default:** "Claude Code deletes the `${CLAUDE_PLUGIN_DATA}` directory when you uninstall the plugin from the last place it's installed". `--keep-data` keeps it ([manifest reference](https://code.claude.com/docs/en/plugins/manifest-reference); [plugin security](https://code.claude.com/docs/en/plugins/security); [loading](https://code.claude.com/docs/en/plugins/loading)).
- Where the variable is available:
  - Hook processes, MCP stdio servers and LSP servers get it as an environment variable.
  - Skill, command and agent Markdown get it by inline substitution.
  - **Commands Claude runs through the Bash tool do not get it** ([manifest reference, "Where each variable resolves"](https://code.claude.com/docs/en/plugins/manifest-reference)).
- `${CLAUDE_PLUGIN_ROOT}` changes on every update ("don't write state there"). Old version directories are removed 14 days after an update or uninstall ([loading, Cleanup](https://code.claude.com/docs/en/plugins/loading)).
- The plugins root moves if the user sets `CLAUDE_CODE_PLUGIN_CACHE_DIR` ([loading, Find plugins on disk](https://code.claude.com/docs/en/plugins/loading)).
- Alternatives for per-user state:
  - agent `memory: user` → `~/.claude/agent-memory/<agent>/` (§3);
  - `userConfig` with `type: "directory"`, so the user picks a folder (§1).

## 7. Shipping permission defaults or settings

- The plugin layout and the manifest fields include **no `permissions` key and no plugin-level `settings.json`** ([manifest reference, Fields and Standard layout](https://code.claude.com/docs/en/plugins/manifest-reference)). Unknown manifest keys are stripped.
- **UNVERIFIED:** I recall that an earlier release let a plugin ship a root `settings.json` limited to the `agent` key. No current doc page or changelog search result confirmed it.
- Documented ways a plugin can shape permissions:
  - skill frontmatter `allowed-tools`, a temporary pre-approval while the skill is active ([skills](https://code.claude.com/docs/en/skills));
  - manifest `commands.<name>.allowedTools` ([manifest reference, commands](https://code.claude.com/docs/en/plugins/manifest-reference));
  - a `PreToolUse` hook returning `permissionDecision: "allow"`, which "skips the permission prompt". Deny/ask rules are still evaluated ([hooks](https://code.claude.com/docs/en/hooks));
  - a `PermissionRequest` hook that allows a request and can persist rules through `updatedPermissions` to user, project or local settings ([hooks](https://code.claude.com/docs/en/hooks)).
- Limits:
  - Plugin agents can't set `permissionMode` ([components](https://code.claude.com/docs/en/plugins/components)).
  - Proactive and other styles don't change the permission mode ([output styles](https://code.claude.com/docs/en/output-styles)).
  - Permission rules and the sandbox cover Claude's tool calls, not plugin hooks or servers ([plugin security](https://code.claude.com/docs/en/plugins/security)).

## 8. MCP servers

- Declared in `.mcp.json` at the plugin root, inline under `mcpServers`, or as a `.mcpb`/`.dxt` bundle by path or https URL ([manifest reference, mcpServers](https://code.claude.com/docs/en/plugins/manifest-reference); [components, MCP servers](https://code.claude.com/docs/en/plugins/components)).
- Naming: the server appears as `plugin:<plugin>:<server>`, and its tools as `mcp__plugin_<plugin>_<server>__<tool>`. Use the tool form in permission rules and hook matchers.
- stdio servers get `CLAUDE_PLUGIN_ROOT`, `CLAUDE_PLUGIN_DATA` and `CLAUDE_PROJECT_DIR` ([manifest reference](https://code.claude.com/docs/en/plugins/manifest-reference)).
- Node dependencies auto-install into the cached copy only when the plugin has a `package.json` plus an npm or bun lockfile. No lifecycle scripts run, there is a 60 s timeout, and the user's machine needs `npm`/`bun` on PATH ([loading, Node.js package dependencies](https://code.claude.com/docs/en/plugins/loading)).
- A local stdio server works in Claude Code but not on claude.ai ([components](https://code.claude.com/docs/en/plugins/components)).

## 9. Install and update from a GitHub-hosted marketplace

- A marketplace is a repo with `.claude-plugin/marketplace.json` containing `name`, `owner` and a `plugins[]` array. Each entry has a `name` and a `source`; a relative path such as `./plugins/x` works. Users add it with `/plugin marketplace add owner/repo` or `claude plugin marketplace add owner/repo`, optionally pinning `#ref` ([create marketplace](https://code.claude.com/docs/en/plugins/create-marketplace); [install](https://code.claude.com/docs/en/plugins/install)).
- One-step install: `/plugin install <plugin> --marketplace owner/repo` (v2.1.275+) or the shell form (v2.1.292+). On v2.1.339+, a git-address install goes to user scope with no confirmation step ([install](https://code.claude.com/docs/en/plugins/install)).
- Install scopes ([install, Choose an install scope](https://code.claude.com/docs/en/plugins/install)):
  - user: `~/.claude/settings.json`
  - project: `.claude/settings.json`; each collaborator still has to install
  - local: `.claude/settings.local.json`
- **Auto-update is on for Anthropic's official marketplaces and off for "every other marketplace", including third-party ones.** Users turn it on per marketplace under `/plugin` → Marketplaces. When on, it runs in the background up to 10 minutes after the first message and prints `Plugin updated: <name> · Run /reload-plugins to apply` ([loading, When auto-update runs](https://code.claude.com/docs/en/plugins/loading); [install, Keep plugins updated](https://code.claude.com/docs/en/plugins/install)).
- Versioning: a `version` in `plugin.json` pins users to that version until the author changes the string. With no version, the 12-character commit SHA is used, so every commit counts as an update ([loading, Versions and updates](https://code.claude.com/docs/en/plugins/loading)).
- Every user sees a trust warning before install: "Plugins can run code on your computer, with access to your files and shell…" ([plugin security](https://code.claude.com/docs/en/plugins/security)).
- Names containing `claude`/`anthropic` are refused (for example the `claude-` prefix, or `official` next to those words) or warned about ([manifest reference, name](https://code.claude.com/docs/en/plugins/manifest-reference)).

## 10. Windows support

- Native Windows 10 1809+ and Windows Server 2019+ are supported. Install with `irm https://claude.ai/install.ps1 | iex`, CMD, or `winget install Anthropic.ClaudeCode`. WinGet installs don't auto-update ([setup](https://code.claude.com/docs/en/setup)).
- **Git for Windows is optional.** Without it, Claude uses the PowerShell tool. With it, Git Bash runs the Bash tool ([setup, Set up on Windows](https://code.claude.com/docs/en/setup)).
- **Sandboxing is "Not supported" on native Windows.** It is supported on WSL 2 ([setup](https://code.claude.com/docs/en/setup)).
- Hook shell: Git Bash when present, otherwise PowerShell. `CLAUDE_ENV_FILE` is unavailable to PowerShell-run hooks ([hooks](https://code.claude.com/docs/en/hooks)).
- Component paths written with backslashes load only on Windows, so use forward slashes ([loading, Paths that escape](https://code.claude.com/docs/en/plugins/loading)).
- Recent Windows hook fixes (2.1.340, 2.1.341, 2.1.348) suggest the area is still changing ([changelog](https://code.claude.com/docs/en/changelog)).

---

## Implications for the Mentor's design

1. **Persona delivery.** There are two options:
   - **(a)** A plugin output style with `force-for-plugin: true` and `keep-coding-instructions: true`. This is the strongest per-session voice, but it silently overrides the learner's own style choice and replaces the built-in Learning style rather than stacking with it.
   - **(b)** A SessionStart hook that injects `additionalContext`, as in Anthropic's `learning-output-style` plugin. It stacks with any style, but is capped at 10,000 chars and depends on the hook's shell running.

   A likely combination: a small forced style for tone, plus skills for teaching procedures, plus a SessionStart hook that injects a short summary of the learning record.
2. **The learning record must outlive uninstall.** `${CLAUDE_PLUGIN_DATA}` is outside the project folder, but it is **wiped on uninstall** by default. Options: warn the learner and recommend `--keep-data`; store the record in a user-chosen `userConfig` `directory`; or use an agent `memory: user` directory. The decision needs an ADR.
3. **Claude can't read `$CLAUDE_PLUGIN_DATA` in Bash.** Skills must embed the path inline as `${CLAUDE_PLUGIN_DATA}`, or hooks and an MCP server must do the reading and writing.
4. **Windows beginners probably lack Git Bash and Node.** Hooks written as `bash script.sh` or `node script.js` may not run. Options: `shell: "powershell"` variants, prompt or agent hooks, or a self-contained `.mcpb` server. This needs a prototype on a clean Windows machine.
5. **Permissions can't be pre-set declaratively.** Use `allowed-tools` in skills and possibly a narrow `PreToolUse` allow hook for edits inside the project folder. Beginners will still see prompts, and native Windows has no sandbox to soften this.
6. **Updates need opt-in.** Third-party marketplaces don't auto-update by default, so install instructions should tell learners how to turn auto-update on, or accept manual updates.
7. **Subagents don't inherit the Mentor's voice.** Output styles skip non-fork subagents, so any delegated agent needs the persona in its own prompt.

## Open uncertainties

- **UNVERIFIED:** whether any plugin-shipped `settings.json` (for example an `agent` key) is still supported. The current docs don't mention it.
- **UNVERIFIED:** which models get the "shorter system prompt", where `keep-coding-instructions` has no effect.
- **UNVERIFIED (untested):** how a shell-form plugin hook behaves on a beginner's Windows machine with no Git Bash and no Node.
- Not checked: whether `force-for-plugin` shows the learner any visible notice, and how it interacts with a user who explicitly picks `Learning`. The docs only say it "overrides the user's `outputStyle` setting".
