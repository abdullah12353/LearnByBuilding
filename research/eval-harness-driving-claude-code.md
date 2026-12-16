# How can a harness drive Claude Code with a simulated Learner?

Research for GitHub issue #5 (LearnByBuilding). Researched 2026-12-16 against the live Claude Code docs (Claude Code is around v2.1.34x; several features below have version floors). Every claim has a source URL. Claims I could not confirm in a primary source are marked **UNVERIFIED**.

---

## TL;DR / recommendation

1. **Run the Mentor with the Agent SDK (TypeScript is the more complete one), not hand-rolled `claude -p` loops.** The SDK runs the same Claude Code binary, supports multi-turn streaming input, local plugins, in-process hooks, `canUseTool`/`AskUserQuestion` interception, resume by session ID, and per-call budget caps. Sources: https://code.claude.com/docs/en/agent-sdk/overview, https://code.claude.com/docs/en/agent-sdk/plugins, https://code.claude.com/docs/en/agent-sdk/streaming-vs-single-mode
2. **Run the simulated Learner as a separate LLM** (a plain Messages API call, or a second Claude Code process with no tools). It sees only the Mentor's visible text, never tool calls. This follows the τ-bench design, where the user "cannot see the agent's tool-call history". Source: https://arxiv.org/html/2406.12045
3. **Give each trial its own disposable workspace** (`cwd` set to a fresh temp dir). Isolate config with `settingSources: []` plus `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1`, and optionally a throwaway `CLAUDE_CONFIG_DIR`. Load only the plugin under test via `plugins: [{type:"local", path}]`. Sources: https://code.claude.com/docs/en/agent-sdk/claude-code-features, https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents
4. **Test "learner returns next day" in a new OS process.** Run day 1, capture `session_id` from the result message, end the process, then start a new process. Either `resume: sessionId` (same conversation) or start a fresh session in the same `cwd` (tests the plugin's own persisted learner state). Both are realistic and worth separate cases. Source: https://code.claude.com/docs/en/agent-sdk/sessions
5. **Grade with layered graders.** Use code graders for deterministic signals (which skills or tools fired, files created, hooks ran) and isolated per-dimension LLM-judge rubrics for pedagogy (didn't hand over the answer, checked understanding, fit a beginner's level). Run ≥3 trials per scenario and report pass^k and error bars. Sources: https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents, https://www.anthropic.com/research/statistical-approach-to-model-evals
6. **Use the built-in `claude plugin eval` for single-turn regression cases.** Examples: "does the skill trigger on beginner phrasing", "does it NOT trigger on unrelated requests", with/without-plugin Δ. It has six grader types, a no-plugin baseline, isolation, cost ceilings and CI exit codes. But **it has no simulated-user loop**: each case is one prompt plus an optional prior transcript (`context.history_file`). So the multi-turn Learner harness has to be custom. Source: https://code.claude.com/docs/en/plugins/plugin-evals

---

## 1. Option A: headless / print mode (`claude -p`)

### Core flags (all from https://code.claude.com/docs/en/cli-reference unless noted)

| Need | Flag | Notes |
|---|---|---|
| Non-interactive run | `-p` / `--print` | Exit code 0 on success, non-zero on failure. Failures inside the run, such as missing auth, are printed as the result on stdout. https://code.claude.com/docs/en/headless |
| Load the plugin under test | `--plugin-dir <path>` (repeatable; dir or `.zip`), `--plugin-url <url>` | "for this session only" |
| Machine-readable output | `--output-format json` or `stream-json` | `json` includes `result`, `session_id`, `total_cost_usd` and a per-model cost breakdown. https://code.claude.com/docs/en/headless |
| Token-level streaming | `--output-format stream-json --verbose --include-partial-messages` | https://code.claude.com/docs/en/headless |
| Multi-turn over stdin | `--input-format stream-json` (with `--output-format stream-json`) | `--replay-user-messages` echoes user messages back for acknowledgment. The JSON shape of stdin user messages is not spelled out on the headless page. It is presumably the same `{"type":"user","message":{"role":"user","content":...}}` envelope as the SDK's `SDKUserMessage` (https://code.claude.com/docs/en/agent-sdk/streaming-vs-single-mode). **UNVERIFIED for the CLI.** |
| Continue / resume | `--continue` / `-c` (most recent in cwd), `--resume <id-or-name-or-.jsonl-path>`, `--fork-session`, `--session-id <uuid>` | `claude -p --continue` includes `-p`/SDK sessions; interactive `--continue` skips them. `--resume` searches every project on the machine for the ID (v2.1.223+). |
| Turn cap | `--max-turns N` | Print mode only; no limit by default. With stream-json input, a queued message starts a new turn with its own limit. |
| Spend cap | `--max-budget-usd X` | Client-side estimate; "Spend can pass the cap, so leave headroom". Restored totals from `--resume` don't count toward it. |
| Permissions | `--permission-mode default\|acceptEdits\|plan\|auto\|dontAsk\|bypassPermissions`, `--allowedTools`, `--disallowedTools`, `--tools`, `--permission-prompt-tool mcp__srv__tool`, `--permission-prompts none` | Since v2.1.302 `-p` runs start in Manual/default mode, where an unapproved call that needs approval is **denied**. https://code.claude.com/docs/en/headless |
| Isolation / speed | `--bare`, `--setting-sources`, `--settings`, `--strict-mcp-config`, `--no-session-persistence` | See caveats below. |
| Eval-specific lockdown | `--restricted` | "Restricted mode for evaluation harnesses": removes WebFetch and the built-in tools that run commands or code, confines file tools to the working dirs, loads only managed settings plus `--settings`. Hooks and plugins passed by flag can still run commands. Requires v2.1.248+. Probably **too restrictive for a coding mentor** that needs Bash. |
| Subagent transcripts | `--forward-subagent-text` | Without it, foreground subagent text and thinking blocks are omitted from the stream. https://code.claude.com/docs/en/headless |

### Verifying the plugin actually loaded
The first `system/init` event has `plugins` (name and path) and `plugin_errors` (with `path` for `--plugin-dir` failures, v2.1.283+). Make the harness fail fast if the Mentor is absent. Source: https://code.claude.com/docs/en/headless

### Important `-p` caveats for this project
- **`--bare` disables plugin hooks.** "Hooks still don't run in bare mode when you pass them with `--settings`, or in the `hooks/hooks.json` ... of a plugin you load with a flag. Agent SDK hook callbacks don't run either." Bare mode also drops system reminders (including the available-skills list) and doesn't read `CLAUDE_CODE_OAUTH_TOKEN`; it needs `ANTHROPIC_API_KEY` or `apiKeyHelper`. **If the Mentor relies on hooks or skill discovery, do not use `--bare`.** Source: https://code.claude.com/docs/en/headless
- **Without `--bare`, `-p` loads `~/.claude` and project config** (hooks, MCP, CLAUDE.md, auto memory), "even in a folder you've never trusted". This leaks the developer's own config into trials unless isolated. Source: https://code.claude.com/docs/en/headless
- **Find each `result` by `type`**, because a task notification can follow a result and start another turn. Source: https://code.claude.com/docs/en/headless
- **SIGTERM leaves the turn unfinished** (exit 143). Use SIGINT or SDK `interrupt()` to end a turn cleanly. Source: https://code.claude.com/docs/en/headless
- **System prompt is snapshotted on the first request and reused on `--resume`/`--continue`** until compaction. Different system prompt flag text on a later launch only takes effect after compaction (`--system-prompt-snapshot off` overrides). This matters if day-2 runs use a newer plugin build than day 1. Whether plugin skill or agent definitions are also frozen on resume is **UNVERIFIED**. Source: https://code.claude.com/docs/en/cli-reference
- Slash-invoked skills work in `-p` (`/plugin:skill`); terminal-only commands such as `/login` don't. Source: https://code.claude.com/docs/en/headless

**Verdict:** `-p` with `--input-format stream-json` can do everything, but you'd be reimplementing the SDK's control protocol (permission prompts, AskUserQuestion answers, interrupts). The Agent SDK overview itself says to use `-p --output-format json` only "from a language other than Python or TypeScript". Source: https://code.claude.com/docs/en/agent-sdk/overview

---

## 2. Option B: Claude Agent SDK (recommended)

Packages: `npm install @anthropic-ai/claude-agent-sdk` / `pip install claude-agent-sdk` (Node 18.14+ / Python 3.10+). Both bundle a native Claude Code binary. Exceptions: the Python sdist on ARM64 Windows, and npm installs that skip optional deps. `pathToClaudeCodeExecutable` overrides the path. Source: https://code.claude.com/docs/en/agent-sdk/quickstart

### 2.1 Loading the local plugin
```ts
query({ prompt, options: { plugins: [{ type: "local", path: "/abs/path/learnbybuilding" }], cwd: trialDir } })
```
- `type` must be `"local"`. Relative paths resolve against `cwd`. Tilde isn't expanded. **A nonexistent path is silently skipped**, so assert on `init.plugins`, `init.skills` (namespaced `plugin:skill`), `init.slash_commands`, and `plugin_errors`. Source: https://code.claude.com/docs/en/agent-sdk/plugins
- TS can hot-reload or add plugins mid-session with `q.reloadPlugins({ addPlugins })` (TS SDK v0.3.301+). Python sends `/reload-plugins` as a prompt instead. Source: https://code.claude.com/docs/en/agent-sdk/plugins

### 2.2 Multi-turn with a simulated Learner (streaming input)
- **TS:** pass an async generator of `SDKUserMessage` as `prompt`. Wait between yields until the previous turn's `result` arrives, then yield the Learner's next message. Each turn ends with its own `result` message. Set a `uuid` on each sent message and match it via the result's `user_message_uuids`. Source: https://code.claude.com/docs/en/agent-sdk/streaming-vs-single-mode
- **Python:** `ClaudeSDKClient`: `await client.query(text)`, then `async for m in client.receive_response()` (ends at the next `ResultMessage`), then the next query. Source: https://code.claude.com/docs/en/agent-sdk/streaming-vs-single-mode
- **Interrupt:** `q.interrupt()` / `client.interrupt()`. The response ends with `error_during_execution` and the session stays open. Source: same.
- **Error semantics differ:** in TS, the loop over `query()` *throws* after yielding an error result on the last response. Python's `receive_response()` yields it without raising. Source: same.
- A message sent mid-tool-call reaches Claude after those tool calls finish, and can be merged into one response. **Always wait for `result` before generating the next Learner turn.** Source: same.

Harness loop (sketch):
```
learner = LearnerSim(persona, hidden_goal, knowledge_level)
for turn in 1..N:
    yield learner.next(visible_mentor_text_so_far)   # Messages API call
    await result                                      # collect assistant text, tool_use blocks, cost
    if learner.done (e.g. emits a STOP token) or budget/turn cap: break
```
The STOP-token convention is from τ-bench ("###STOP###"). Source: https://arxiv.org/html/2406.12045

### 2.3 The Mentor asking the Learner questions (`AskUserQuestion`)
Two kinds of input request route to the `canUseTool` callback: tool approval, and `AskUserQuestion`.
- Return the Learner's choice as `{ behavior: "allow", updatedInput: { questions, answers: { [questionText]: label } } }`, or set `response` for a free-form reply.
- If you pass a `tools` list, include `"AskUserQuestion"`.
- AskUserQuestion is not available in subagents.
- Each call has 1–4 questions with 2–4 options.

The harness should forward these to the Learner LLM as multiple-choice prompts. Source: https://code.claude.com/docs/en/agent-sdk/user-input
- In `dontAsk` mode, and with `permissionPrompts: 'none'` / `--permission-prompts none`, AskUserQuestion is **denied or removed**. Don't use those modes if the Mentor is expected to ask questions. Sources: https://code.claude.com/docs/en/agent-sdk/permissions, https://code.claude.com/docs/en/headless
- **Python gotcha:** `can_use_tool` needs streaming-mode input, and the docs' examples include a "Required workaround: dummy hook keeps the stream open for can_use_tool" (a no-op `PreToolUse` HookMatcher). Source: https://code.claude.com/docs/en/agent-sdk/user-input

### 2.4 Permission handling for unattended trials
- Evaluation order: hooks → deny rules → ask rules → permission mode → allow rules → `canUseTool`. **Auto-approved calls never reach `canUseTool`.** Use a `PreToolUse` hook to observe or deny every call. Source: https://code.claude.com/docs/en/agent-sdk/permissions
- Default mode (v2.1.302+) denies anything needing approval that nothing approves. Source: https://code.claude.com/docs/en/agent-sdk/permissions
- Practical choices for a disposable workspace:
  - `acceptEdits`: auto-approves edits and `mkdir/touch/rm/mv/cp/sed` *inside working dirs*.
  - Scoped `allowedTools` (e.g. `Bash(python *)`).
  - Or have `canUseTool` act as the "beginner": approve within the trial dir, deny elsewhere. This is realistic, because a real beginner also sees permission prompts.
  - `bypassPermissions` ignores `allowedTools` restrictions. Only use it inside a VM or container.

  Source: https://code.claude.com/docs/en/agent-sdk/permissions
- Sandboxing: `claude plugin eval` refuses Bash grants where no OS sandbox exists: "Native Windows has no backend, so run shell-granting suites under WSL2". The same constraint likely applies to a custom harness that wants sandboxed Bash on this Windows machine (inference). Source: https://code.claude.com/docs/en/plugins/plugin-evals

### 2.5 Hooks in SDK mode
- **Filesystem hooks and SDK callback hooks run side by side.** Filesystem hooks load from settings files per `settingSources`. Plugin hooks (`hooks/hooks.json`) are part of loaded plugins. Sources: https://code.claude.com/docs/en/agent-sdk/claude-code-features, https://code.claude.com/docs/en/agent-sdk/plugins
- Whether plugin `hooks.json` hooks still fire when `settingSources: []` is **UNVERIFIED** (the docs tie *settings-file* hooks to `settingSources`, and say plugin hooks load with the plugin). **Verify empirically:** with `includeHookEvents: true`, check for `SDKHookStartedMessage` / `SDKHookResponseMessage` in the stream. `SessionStart` and `Setup` hook events are always included. Source: https://code.claude.com/docs/en/agent-sdk/typescript
- **Python vs TS parity:** Python callback hooks lack `SessionStart`, `SessionEnd`, `UserPromptExpansion`, `StopFailure`, `PostCompact`, and others. TS has all of them. If the harness wants to *observe* the Mentor's SessionStart behavior from callbacks, use TS. Source: https://code.claude.com/docs/en/agent-sdk/hooks
- Hooks "may not fire when the agent hits the `max_turns` limit". Set turn caps generously so they don't mask hook behavior. Source: https://code.claude.com/docs/en/agent-sdk/hooks

### 2.6 Resuming in a new process ("learner returns next day")
- Capture `session_id` from any result message (TS also has it on `system/init`). In the new process, pass `resume: id` (Python `resume=`). `forkSession: true` branches into a new ID and leaves the original untouched, which is useful for running several day-2 variants off one recorded day 1. Source: https://code.claude.com/docs/en/agent-sdk/sessions
- Transcripts live at `~/.claude/projects/<encoded-cwd>/<id>.jsonl`, or under `$CLAUDE_CONFIG_DIR/projects/`. Resume by ID works from any cwd on the same machine (v2.1.223+). For other hosts, use a `sessionStore` adapter or copy the `.jsonl`. Source: https://code.claude.com/docs/en/agent-sdk/sessions
- "Sessions persist the **conversation**, not the filesystem." The trial dir must be kept between day 1 and day 2, so don't delete it until the scenario ends. Source: https://code.claude.com/docs/en/agent-sdk/sessions
- **Two distinct "next day" cases to test:**
  - (a) *Resumed conversation*: `resume`. Tests continuity from context.
  - (b) *Fresh session, same workspace*: no resume, same `cwd`. Tests whatever learner-progress file or memory the plugin persists and reloads, for example via a SessionStart hook.

  (b) is probably closer to how a beginner actually reopens Claude Code. Interactive `claude --continue` skips `-p`/SDK sessions (https://code.claude.com/docs/en/cli-reference). This framing is my inference.
- **Simulating the passage of time:** there is no documented SDK option to fake the date the model sees. If the Mentor's behavior depends on elapsed time, have the plugin read time through something the harness can control, such as an env var or a file. **UNVERIFIED / open question.**
- `claude plugin eval` can also test day-2 behavior single-turn: `context.history_file` replays a recorded `.jsonl` "and the case's prompt becomes the next user turn". Such cases run single-arm (no Δ) by default. Source: https://code.claude.com/docs/en/plugins/plugin-evals

### 2.7 Capturing transcripts and tool calls
- Stream every message to a per-trial JSONL:
  - `system/init` (plugins, skills, tools)
  - `assistant` messages, whose content blocks include `text`, `tool_use`, and thinking
  - `user` messages with `tool_result`
  - hook events
  - `result` (subtype, `session_id`, `total_cost_usd`, `usage`, `modelUsage`, `permission_denials`)

  Sources: https://code.claude.com/docs/en/headless, https://code.claude.com/docs/en/agent-sdk/cost-tracking
- Subagent and forked-skill messages carry `parent_tool_use_id`. Enable `forwardSubagentText` to get their text. Source: https://code.claude.com/docs/en/agent-sdk/typescript
- After the fact, `getSessionMessages()` / `get_session_messages()` and `listSessions()` read stored transcripts. Source: https://code.claude.com/docs/en/agent-sdk/sessions
- Record the Learner's *private* state too (persona, hidden goal, what it "knows"). Judges need it to decide whether the Mentor diagnosed the Learner correctly.

### 2.8 Cost and budget controls
- `maxBudgetUsd` / `max_budget_usd` stops the query at a client-side estimate. It counts only the call's own spend and can overshoot. The result subtype is `error_max_budget_usd`. `maxTurns` gives `error_max_turns`. Sources: https://code.claude.com/docs/en/agent-sdk/typescript, https://code.claude.com/docs/en/agent-sdk/sessions
- In streaming mode, each turn's `total_cost_usd` / `modelUsage` is a **running total**, so read the latest result rather than summing. `usage` is per-turn and excludes subagents. After a resume, totals include restored spend; summing double-counts. Per-step `output_tokens` on assistant messages is a placeholder. Source: https://code.claude.com/docs/en/agent-sdk/cost-tracking
- All costs are "client-side estimates, not authoritative billing data". Source: https://code.claude.com/docs/en/agent-sdk/cost-tracking
- Learner-sim and judge calls are separate API calls and need their own accounting.

### 2.9 Isolation for a disposable working directory
- Omitting `settingSources` = `["user","project","local"]`, which loads `~/.claude` hooks, skills, CLAUDE.md and so on. Use `settingSources: []` to exclude them.
- `~/.claude.json`, managed policy, and auto memory still load regardless of `settingSources`. Add `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1`.
- claude.ai connectors load with a claude.ai login unless `strictMcpConfig: true`.

  Source: https://code.claude.com/docs/en/agent-sdk/claude-code-features
- A throwaway `CLAUDE_CONFIG_DIR` gives full isolation, including session storage. But **credentials live under that dir too**, so a subscription `/login` won't carry over. Use `ANTHROPIC_API_KEY` or `CLAUDE_CODE_OAUTH_TOKEN` in `env`. Source: https://code.claude.com/docs/en/authentication
- TS `env` **replaces** the subprocess environment. Spread `...process.env` to keep `PATH`. Source: https://code.claude.com/docs/en/agent-sdk/typescript
- Anthropic's eval guidance: each trial must start clean, because leftover state causes correlated failures or inflated scores. "Claude, in some internal evals, read git history from earlier trials." Don't `git init` trial dirs from a shared template with history. Source: https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents

### 2.10 Authentication: API key vs subscription
- SDK docs default to `ANTHROPIC_API_KEY`. Bedrock, Claude Platform on AWS, Vertex and Foundry are supported via env vars. Source: https://code.claude.com/docs/en/agent-sdk/quickstart
- Policy: "Unless previously approved, Anthropic does not allow third party developers to offer claude.ai login or rate limits for their products, including agents built on the Claude Agent SDK." This is about *shipping* products to others. Source: https://code.claude.com/docs/en/agent-sdk/overview
- For the developer's own scripts, `claude setup-token` produces a one-year `CLAUDE_CODE_OAUTH_TOKEN` "For CI pipelines, scripts, or other environments where interactive browser login isn't available". It requires a Pro, Max, Ultra, Team or Enterprise plan and isn't read in `--bare`. Auth precedence puts `ANTHROPIC_API_KEY` above OAuth, and in `-p` "the key is always used when present". Source: https://code.claude.com/docs/en/authentication
- The docs imply SDK sessions can use claude.ai logins: "Terminal, VS Code extension, and Agent SDK logins: verify forceLoginOrgUUID for claude.ai account logins" (https://code.claude.com/docs/en/authentication), plus the connectors note in https://code.claude.com/docs/en/agent-sdk/claude-code-features. Also, `claude plugin eval` officially runs on "your plan's usage limits or your API bill" (https://code.claude.com/docs/en/plugins/plugin-evals). Whether a *custom SDK harness on a personal subscription* is within the consumer terms is **UNVERIFIED** (no explicit statement found). The safest route is an API key with a Console spend limit.
- The simulated Learner and the LLM judge need their own model access. A direct Messages API call needs an API key. Running them as `claude -p --tools ""` processes could reuse subscription auth (inference, **UNVERIFIED** as an intended use).

---

## 3. Built-in alternative: `claude plugin eval` (v2.1.269+)

Source for this whole section: https://code.claude.com/docs/en/plugins/plugin-evals
- **Case layout:**
  - `evals/<case>/prompt.md` (frontmatter `max_turns`, `timeout_seconds`, `model`, `allowed_tools`, `runs`, `append_system_prompt`, `env` with `EVAL_*` keys only)
  - `graders/*.md`
  - optional `case.yaml` with `context.scaffold_script` (runs only with `--scaffold`), `context.history_file`, `context.add_dirs`
- **Six grader types:** `regex` (targets `last_message`, `trace`, `files`, a file's contents, `mock_calls`), `tool_used` (with `input_match`, `min`/`max`), `tool_order`, `file_exists`, `llm` (judge votes 3×, pass on ≥2), `baseline` (compare against a reference transcript). "There are no custom-code graders."
- **Runs:** 3 runs per case per arm by default, with-plugin vs no-plugin, reporting `WITH`, `W/OUT`, `Δ`. Graders that can't pass without the plugin (e.g. `tool_used: Skill`) are excluded from the score in two-arm mode. Use `arm: both` for "must NOT invoke the skill" checks.
- **Isolation:** each run gets a temp home, a temp working dir and a temp config, running as a `claude -p` child with only the plugin loaded. Personal and project config don't load. The case definitions are hidden from the agent. The Artifact tool is off.
- **Grants:** runs never prompt. Unapproved tools are removed. `--allow-tools` grants Bash and friends, but Bash requires an OS sandbox (WSL2 on Windows).
- **CI:** `--trust-plugin --json results.json --threshold 0.8 --model … --judge-model … --no-publish --max-cost-usd 20`. Exit codes: 0 pass, 1 below threshold or error, 2 partial (cost ceiling or auth), 130 interrupted, 143 terminated.
- **Fit for LearnByBuilding:** good for trigger and regression checks ("beginner says 'I want to build a game' → Mentor skill fires") and for a single turn after a recorded history. **Not a substitute** for the multi-turn simulated-Learner harness, because nothing in the case format generates follow-up user turns.

---

## 4. LLM-simulated users: established patterns

- **τ-bench** (Yao, Shinn, Razavi, Narasimhan, 2024; https://arxiv.org/abs/2406.12045, details from https://arxiv.org/html/2406.12045):
  - User = an LM (gpt-4-0613) with a hidden instruction setting "user identity, intent, and preferences". Each turn it samples a new user message from the conversation history.
  - The user cannot see agent tool calls. It ends with `###STOP###`.
  - Temperature is 0.0 for the agent and 1.0 for the user.
  - Success compares the **final database state** with an annotated goal (r = r_action × r_output).
  - Reliability uses **pass^k** = E_task[C(c,k)/C(n,k)], with ≥3 trials per task. Agents score under 50% and pass^8 is under 25% in retail.
  - Simulator quality came from iterating instructions after reading trajectories. Limitations they report: typos or ambiguity in instructions, missing domain knowledge, limited reasoning and memory in the simulator, and "some element of implicit bias" from tuning the user prompt with one agent.
- **τ²-bench** (Barres et al., 2025; https://arxiv.org/abs/2506.07982): "dual-control" setting where the *user also has tools* in a shared environment. A compositional task generator builds verifiable tasks. Performance drops sharply when agents must guide users. This is relevant because LearnByBuilding's learner also acts, by running code and editing files.
- **Anthropic** (https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents): conversational agents "often need a second LLM to simulate the user, as in τ-Bench and τ2-Bench". Combine end-state checks, transcript constraints (e.g. turn limits) and LLM rubrics for interaction quality.
- **Simulated *students* specifically (most relevant pitfalls):**
  - Scarlatos et al., ACL 2026 (https://arxiv.org/abs/2601.04025): prompting-based simulated students "perform poorly" on linguistic, behavioral and cognitive fidelity metrics. Fine-tuning and preference optimization are better but still limited.
  - Do, Sonkar, Sachan, 2026 (https://arxiv.org/abs/2605.12748): LLM student simulators are **sycophantic**. They "correct their answers at similarly high rates regardless of feedback relevance", dropping simulated misconceptions on any corrective cue.
  - Implication: a prompted "beginner" will tend to understand too fast and make a weak Mentor look good.

**Design recommendations for the Learner simulator** (my synthesis from the above):
- Give it a hidden profile: prior knowledge, a goal, specific misconceptions, and a patience or frustration budget. Make it reveal facts only when asked.
- Have it emit a structured side-channel (current belief and understanding level) that the judge sees but the Mentor doesn't.
- Constrain capability explicitly ("you do not know what a variable is; if told, you can repeat it but misapply it once"). Use a different and/or smaller model than the Mentor.
- Use a temperature above 0 and multiple personas.
- Read trajectories and fix ambiguous persona instructions before trusting scores (the τ-bench practice).
- Add a "simulator broke character / became expert" detector (a judge check) and drop or flag those trials.

---

## 5. Rubric-based / LLM-as-judge grading

- **Grader mix** (https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents): code graders are fast and reproducible but brittle. Model graders are flexible but non-deterministic and need human calibration. Humans are the gold standard and calibrate the others. Recommendations:
  - Grade each rubric dimension with a **separate isolated judge**.
  - Allow an "Unknown" verdict.
  - Prefer **outcome over exact path** and give partial credit.
  - Make graders bypass-resistant.
  - Balance positive and negative cases.
  - **Read transcripts.**
  - Start with 20–50 tasks drawn from real failures.
- **Anthropic docs tips** (https://platform.claude.com/docs/en/test-and-evaluate/develop-tests): "Have detailed, clear rubrics", "Be empirical or specific" (correct/incorrect or 1–5), "Encourage reasoning" (judge with thinking on). "Generally best practice to evaluate with a different model from the one used to generate the evaluated output."
- **Judge biases** (Zheng et al., NeurIPS 2023, https://arxiv.org/html/2306.05685):
  - Position bias (GPT-4 consistent only 65% by default).
  - Verbosity bias.
  - Possible self-enhancement (GPT-4 +10% win rate on itself; inconclusive).
  - Weak grading of math or reasoning (GPT-4 wrong 70% on 10 math items, falling to 15% with reference-guided grading).
  - Mitigations: swap positions and count disagreement as a tie, few-shot examples, reference-guided grading.
  - GPT-4 judges reach >80% agreement with humans, about human–human level.
- **`claude plugin eval` practice** (https://code.claude.com/docs/en/plugins/plugin-evals): keep `llm` graders for short outputs with concrete PASS/FAIL conditions. An `llm` judge on `trace` sees only the first 12 and last 12 messages, which is a real limitation for long tutoring sessions. A small judge can misgrade formatting, so retry with a stronger judge.
- **Statistics** (https://www.anthropic.com/research/statistical-approach-to-model-evals):
  - Report SEM and 95% CIs.
  - Cluster SEs by scenario when several trials or turns share one (clustered errors can be more than 3× naive).
  - Resample per scenario.
  - Use **paired differences** when comparing plugin versions on the same scenarios.
  - Do power analysis to size the suite.

**Suggested rubric dimensions for the Mentor** (each its own judge; mine, not sourced):
- Did not give away the full solution when the learner could take the next step.
- Checked understanding.
- Matched the beginner's vocabulary.
- Kept the learner building, not just reading.
- Correctness of the technical content.
- Recalled prior progress on day 2.

Pair these with code graders: the Mentor skill fired, the learner's project files exist and run, no forbidden tool use, and turn count within bounds.

---

## 6. Known pitfalls (consolidated)

1. **Silent plugin non-load.** The SDK skips bad plugin paths, so assert `init.plugins` / `plugin_errors`. (https://code.claude.com/docs/en/agent-sdk/plugins)
2. **Config leakage** from `~/.claude`, auto memory and claude.ai connectors into trials. Use `settingSources: []`, `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1`, `strictMcpConfig`, a temp `CLAUDE_CONFIG_DIR`. (https://code.claude.com/docs/en/agent-sdk/claude-code-features)
3. **`--bare` kills plugin hooks and skill listing.** Don't use it for this plugin. (https://code.claude.com/docs/en/headless)
4. **Default permission mode denies.** Unapproved calls fail quietly in `-p`/SDK. Check `permission_denials`. `dontAsk` / `permissionPrompts:'none'` also kill `AskUserQuestion`. (https://code.claude.com/docs/en/headless, https://code.claude.com/docs/en/agent-sdk/permissions)
5. **Cost double-counting** across streaming turns or resumes. Budget caps are estimates that can overshoot. (https://code.claude.com/docs/en/agent-sdk/cost-tracking)
6. **Resume ≠ filesystem restore.** Keep the trial dir for day 2. The system prompt is snapshotted at session start. (https://code.claude.com/docs/en/agent-sdk/sessions, https://code.claude.com/docs/en/cli-reference)
7. **Shared state between trials** inflates scores, as in the git-history example. (https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)
8. **Sycophantic or overcompetent simulated learners** make the Mentor look better than it is. (https://arxiv.org/abs/2605.12748, https://arxiv.org/abs/2601.04025)
9. **Judge bias and drift.** Use position and verbosity bias controls, a different judge model, calibration against human labels, and a pinned judge model. (https://arxiv.org/html/2306.05685, https://code.claude.com/docs/en/plugins/plugin-evals)
10. **Too few trials.** Use pass^k or CIs, not single runs. A 0% pass rate across trials usually means a broken task. (https://arxiv.org/html/2406.12045, https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)
11. **Windows:** no native Bash sandbox backend. Shell-granting eval suites need WSL2. (https://code.claude.com/docs/en/plugins/plugin-evals)
12. **Model rollouts look like regressions.** Pin `model` and `judge-model`. (https://code.claude.com/docs/en/plugins/plugin-evals)

---

## 7. Open uncertainties

- Whether plugin `hooks/hooks.json` hooks fire when `settingSources: []`. Docs are ambiguous; test with `includeHookEvents`. **UNVERIFIED**
- Whether resuming a session picks up a *changed* plugin (new skill text) or keeps the snapshotted context. **UNVERIFIED**
- Exact stdin JSON shape for `claude -p --input-format stream-json`. Assumed equal to `SDKUserMessage`. **UNVERIFIED**
- Whether a personal-subscription OAuth token is within terms for a custom SDK harness, as opposed to `claude plugin eval`, which is clearly sanctioned. **UNVERIFIED**
- No documented way to fake the date or elapsed time the Mentor perceives on "day 2". **UNVERIFIED**
- Which Learner model and size gives the most faithful beginner. No source benchmarks this for programming novices specifically. This is an empirical question for our harness; consider validating against a handful of real beginner transcripts.
