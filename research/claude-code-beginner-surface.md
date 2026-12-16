# Which Claude Code surface suits a non-technical Learner?

Research for GitHub issue #3. Sources were fetched on 2026-12-16 from code.claude.com, support.claude.com and claude.com/pricing. The docs at that time refer to Claude Code around v2.1.339. Every claim below has a link. Anything marked **UNVERIFIED** was not found in a primary source.

## TL;DR / recommendation

**Use the Claude Desktop app's Code tab, in a Local session, for the pilot, on both macOS and Windows.** It is the least intimidating surface that still meets the hard requirement that the Learner's files live on their own disk.

- **No terminal.** Anthropic recommends it for people who would rather not use a terminal: "If you'd rather not use a terminal, Desktop gives you the same engine with a graphical interface" ([platforms](https://code.claude.com/docs/en/platforms.md)). It also says "The desktop app includes Claude Code, so you don't need to install Node.js or the CLI to use the Code tab" ([desktop-quickstart](https://code.claude.com/docs/en/desktop-quickstart.md)).
- **Nothing else to install on Windows.** Git for Windows is not needed for a local session. Only worktree sessions need Git, and Desktop versions before 1.49585.0 asked for it unnecessarily ([desktop troubleshooting](https://code.claude.com/docs/en/desktop.md#git-and-git-lfs-errors)).
- **Local files.** A Local session "runs on your machine with direct access to your files", and you choose the folder with **Open folder…** ([desktop-quickstart](https://code.claude.com/docs/en/desktop-quickstart.md)). Clicking an HTML path in the chat opens it in a built-in Browser pane ([desktop#preview-your-app](https://code.claude.com/docs/en/desktop.md)). The file is still an ordinary `index.html` on disk, so the Learner can also double-click it in Finder or Explorer.
- **Our plugin works there.** Plugins install through a plugin browser UI in Local sessions. Skills, hooks, CLAUDE.md and settings are shared with the CLI ([desktop#install-plugins](https://code.claude.com/docs/en/desktop.md), [desktop#shared-configuration](https://code.claude.com/docs/en/desktop.md)).
- **Clear permission prompts.** Manual mode shows "a diff showing exactly what will change" with "buttons to approve or decline each change" ([desktop-quickstart](https://code.claude.com/docs/en/desktop-quickstart.md)).

Main caveats, covered in [Open uncertainties](#open-uncertainties):

- Desktop has no output-style picker. You set output styles in a settings file.
- Which permission mode a new Desktop session starts in is not documented.
- Every Code surface needs a paid plan (Pro from $20/month). The Free plan does not include Claude Code.

**Fallback:** the terminal CLI, using Anthropic's own [terminal guide for new users](https://code.claude.com/docs/en/terminal-guide). **Not recommended:** claude.ai/code on the web, because it works in a cloud VM that clones from GitHub, so files are not on the Learner's disk. Also not recommended: the VS Code extension, because the Learner must install and learn an IDE first.

## Plans and cost (applies to every Code surface)

- **Free does not include Claude Code.** "Claude Code requires a Pro, Max, Ultra, Team, Enterprise, or Console account. The free claude.ai plan does not include Claude Code access." ([setup#authenticate](https://code.claude.com/docs/en/setup.md))
- **Desktop and the web need a claude.ai subscription, not an API key.** Desktop, cloud/web sessions, Remote Control and the Chrome extension are listed under "Features that require a Claude subscription" ([feature-availability](https://code.claude.com/docs/en/feature-availability.md)). The one exception: Desktop can run on 3P/Console through "Claude Desktop on 3P", which is not relevant to the pilot.
- **Desktop's Code tab requires Pro, Max, Ultra, Team or Enterprise.** On a free account it shows a "Prompt to upgrade" ([desktop-quickstart](https://code.claude.com/docs/en/desktop-quickstart.md)). Free accounts can download Desktop for chat only ([support: install Claude Desktop](https://support.claude.com/en/articles/10065433-install-claude-desktop)).
- **Cloud sessions are on Pro, Max, Ultra and Team, and on Enterprise only for a seat that includes Claude Code.** They count toward the plan's usage limits, with "no separate charge for the cloud VM" ([claude-code-on-the-web](https://code.claude.com/docs/en/claude-code-on-the-web.md)).
- **Rough prices** ([claude.com/pricing](https://claude.com/pricing)). The page is dynamic, and these figures were read through a summarising fetch, so re-check them before quoting to Learners:

  | Plan | Price | Claude Code |
  | :- | :- | :- |
  | Free | $0 | No |
  | Pro | $20/month, or $17/month billed annually ($200/year) | Yes |
  | Max | $100/month | Yes |
  | Ultra | $200/month | Yes |
  | Team Standard | $25/seat/month, or $20 billed annually | Yes |
  | Team Premium | $125/seat/month, or $100 billed annually | Yes |
  | Enterprise | Custom | Yes |

- **Plan names.** "Ultra is the new name for the Max 20x plan, and Max is the new name for Max 5x" ([feature-availability#ultra-plan](https://code.claude.com/docs/en/feature-availability.md)).
- **What a pilot Learner needs:** Pro, at about $17–20 per month per Learner. The pricing page does not give usage limits per plan, so whether Pro's limits are enough for a beginner's sessions is **UNVERIFIED**.

## Surface-by-surface comparison

| | Desktop app, Code tab (Local) | Terminal CLI | VS Code extension | claude.ai/code (web, cloud) |
| :- | :- | :- | :- | :- |
| Needs a terminal? | No | Yes | No (needs VS Code) | No |
| Where the code runs | Learner's machine | Learner's machine | Learner's machine | Anthropic cloud VM |
| `index.html` on the Learner's disk | Yes | Yes | Yes | **No**: lives in the VM and on a GitHub branch |
| Preview in the Learner's own browser | Yes: open the file from disk; also a built-in Browser pane | Yes: double-click the file | Yes: open the file from disk | Not directly (see below) |
| Plugins | Yes, plugin browser UI | Yes, `/plugin` | Yes, `/plugins` dialog | Only plugins added to the claude.ai account |
| Skills | Yes | Yes | Yes | Repo `.claude/skills/` and claude.ai-enabled skills only |
| Hooks | Yes (shared settings) | Yes | Yes (shared settings) | Repo `.claude/settings.json` hooks only |
| Output styles | Settings file only, no picker | `/output-style`, `/config` | **Output styles** menu | **UNVERIFIED** |
| Permission modes | Manual, Accept edits, Plan, Auto (+ Bypass behind a setting) | All, including `dontAsk` | Mode indicator; starts in Auto | Accept edits, Plan, Auto only (no Manual) |
| GitHub account required | No | No | No | Yes, for repositories |

### 1. Desktop app, Code tab

**Install and prerequisites**

- **macOS:** a universal build for Intel and Apple Silicon ([desktop-quickstart](https://code.claude.com/docs/en/desktop-quickstart.md)). Minimum is macOS 13 (Ventura) ([support: install Claude Desktop](https://support.claude.com/en/articles/10065433-install-claude-desktop)).
- **Windows:** builds for x64, and for ARM64 on Windows 11. Windows 10 on ARM64 has a separate installer ([desktop-quickstart](https://code.claude.com/docs/en/desktop-quickstart.md)). Minimum is Windows 10 ([support: install Claude Desktop](https://support.claude.com/en/articles/10065433-install-claude-desktop)). Whether a standard user can install without admin rights is **UNVERIFIED**. The only hint is advice to run as Administrator for a "Concurrent installation error" ([desktop troubleshooting](https://code.claude.com/docs/en/desktop.md#windows-specific-issues)).
- **Git:** not required for a local session (see the TL;DR). WSL is not needed either. WSL is an optional environment type ([desktop-quickstart](https://code.claude.com/docs/en/desktop-quickstart.md)).

**Steps from the docs** ([desktop-quickstart](https://code.claude.com/docs/en/desktop-quickstart.md)). These are the same on macOS and Windows:

1. Have a paid plan (Pro or higher).
2. Download the installer and run it.
3. Launch Claude (Applications folder on macOS, Start menu on Windows) and sign in.
4. Click the **Code** tab.
5. In the environment selector, choose the top **Local** entry. Then use the folder control to pick **Open folder…** and choose the project folder.
6. (Optional) Choose a model, then type a request.

That is **6 steps on macOS and 6 on Windows**, counting step 1. Neither OS has an extra prerequisite.

**Plugins, skills, hooks and output styles**

- **Plugins:** "You can install plugins from the desktop app without using the terminal". Click **+** and choose **Add plugins**, then pick a user, project or local scope ([desktop#install-plugins](https://code.claude.com/docs/en/desktop.md)). "Plugins aren't available in WSL sessions" (same source). A plugin installed at user scope in the CLI, Desktop local sessions or VS Code is available in all three ([plugins/install](https://code.claude.com/docs/en/plugins/install.md)).
- **Skills and hooks:** "Hooks and skills defined in settings apply to both" Desktop and the CLI. CLAUDE.md, MCP and `settings.json` are shared too ([desktop#shared-configuration](https://code.claude.com/docs/en/desktop.md)). Local sessions load `~/.claude/skills/` ([desktop.md](https://code.claude.com/docs/en/desktop.md)).
- **Output styles:** in the Desktop app you "set the `outputStyle` field in a settings file". `/config` opens the app's Settings, not a picker ([output-styles](https://code.claude.com/docs/en/output-styles.md#change-your-output-style)).
- **Plugin output styles:** plugins can ship output styles, and `force-for-plugin: true` applies one automatically while the plugin is enabled ([output-styles](https://code.claude.com/docs/en/output-styles.md#frontmatter-reference)). Whether `force-for-plugin` takes effect in Desktop local sessions is **UNVERIFIED**. It is likely, since Desktop runs the same engine and loads plugins, but no doc says so.
- **What's not available in Desktop:** agent teams, Code Mode, `--print`/Agent SDK, and terminal-dialog commands such as `/permissions`, which reply "isn't available in this environment" ([desktop#whats-not-available-in-desktop](https://code.claude.com/docs/en/desktop.md)).

**Permission-prompt UX**

- **Mode selector:** Desktop has Manual, Accept edits, Plan and Auto. Bypass appears only behind a Settings toggle on Pro, Max and Ultra plans. `dontAsk` is CLI-only ([desktop#choose-a-permission-mode](https://code.claude.com/docs/en/desktop.md)).
- **Manual mode:** "Claude asks before editing files or running commands. You see a diff and can accept or reject each change" (same source). The quickstart describes "Buttons to approve or decline each change" ([desktop-quickstart](https://code.claude.com/docs/en/desktop-quickstart.md)).
- **Remembered choice:** a mode picked in a local session "is remembered per folder". A default can be set with `permissions.defaultMode` in `~/.claude/settings.json` ([desktop#choose-a-permission-mode](https://code.claude.com/docs/en/desktop.md)).
- **Default for new sessions:** the built-in default for a new Desktop session is not stated. The docs only say to "check the selector before your first message" (same source). So it is **UNVERIFIED** whether a fresh Learner starts in Manual or Auto.

**Local files and preview**

- **Local session:** it "runs on your machine with direct access to your files" ([desktop.md](https://code.claude.com/docs/en/desktop.md)).
- **Built-in preview:** "In a local session, click an HTML, PDF, or video path in the chat to open it in the Browser pane" ([desktop#preview-your-app](https://code.claude.com/docs/en/desktop.md)). No dev server is needed for this. Dev servers and `.claude/launch.json` are only for apps that need a server (same source).
- **Opening the file in the Learner's own browser:**
  - Right-clicking a file path offers **Show in Finder/Explorer** ([desktop.md, open files in other apps](https://code.claude.com/docs/en/desktop.md)). From there the Learner can double-click `index.html` to open it in their default browser.
  - External links can go to the default browser: a first-click dialog asks, and Cmd/Ctrl-click forces it (same source).
  - No doc describes opening a local *file* path directly in the default browser from the chat. That flow is **UNVERIFIED**.

### 2. Terminal CLI

**Install and prerequisites**

- **System requirements:** macOS 13.0+ or Windows 10 1809+, 4 GB+ RAM, x64 or ARM64. Shell can be Bash, Zsh, PowerShell or CMD ([setup](https://code.claude.com/docs/en/setup.md#system-requirements)).
- **Install commands:**
  - macOS: `curl -fsSL https://claude.ai/install.sh | bash`
  - Windows PowerShell: `irm https://claude.ai/install.ps1 | iex`
  - Windows CMD: there is a separate command for CMD.
  - Homebrew and WinGet are alternatives. Native installs auto-update; Homebrew and WinGet installs do not ([setup](https://code.claude.com/docs/en/setup.md)).
- **Windows:** "You do not need to run as Administrator. Installing Git for Windows is optional." It provides Git Bash for the Bash and Monitor tools. Without it, "Claude Code runs shell commands via the PowerShell tool" ([setup#install-on-native-windows](https://code.claude.com/docs/en/setup.md)). The overview still says Git for Windows "is recommended" ([overview](https://code.claude.com/docs/en/overview)).
- **Node.js:** only needed for the npm install route, which needs Node 18+ ([setup#install-with-npm](https://code.claude.com/docs/en/setup.md)).

**Steps from the docs** ([terminal-guide](https://code.claude.com/docs/en/terminal-guide)):

- **macOS, 4 steps:**
  1. Open Terminal through Spotlight.
  2. Paste the install command.
  3. Run `claude` and log in through the browser.
  4. Start using it.
- **Windows, 5 steps:**
  1. Install Git for Windows (optional).
  2. Open PowerShell (`Win+X`).
  3. Paste `irm … | iex`.
  4. Run `claude` and log in through the browser.
  5. Start using it.
- **Hidden extra steps:** add the subscription purchase on both OSes. The Learner also has to start `claude` from inside the project folder (`cd your-project`) ([overview](https://code.claude.com/docs/en/overview)). Common failure points need PATH fixes: "command not found: claude" or "'claude' is not recognized". Windows has more: `irm` fails if the Learner is in CMD, there are TLS errors on older Windows 10, and opening "Windows PowerShell (x86)" by mistake fails ([terminal-guide troubleshooting](https://code.claude.com/docs/en/terminal-guide)).

**Beginner friction.** The guide itself warns: "You can't click on things in the terminal. Use the arrow keys to move around" ([terminal-guide](https://code.claude.com/docs/en/terminal-guide)).

**Plugins, skills, hooks and output styles.** The CLI is "the most complete surface" ([platforms](https://code.claude.com/docs/en/platforms.md)). It has `/plugin` ([plugins/install](https://code.claude.com/docs/en/plugins/install.md)), and `/output-style` or `/config` for output styles ([output-styles](https://code.claude.com/docs/en/output-styles.md)). Hooks, skills and plugins work on every provider ([feature-availability](https://code.claude.com/docs/en/feature-availability.md)).

**Permission-prompt UX**

- **Switching modes:** Shift+Tab cycles modes ([permission-modes](https://code.claude.com/docs/en/permission-modes.md)).
- **Default mode:** interactive terminal sessions start in **auto** mode on v2.1.283+, "on every plan and provider". A classifier checks actions instead of prompting (same source; [best-practices](https://code.claude.com/docs/en/best-practices.md)). So a beginner may see few prompts unless the Mentor plugin or settings pick Manual.
- **Approving:** the terminal guide says "If Claude asks for your permission before creating or changing files, press `Enter` to choose **Yes**" ([terminal-guide](https://code.claude.com/docs/en/terminal-guide)).

**Local files and preview.** Files are on disk. Anthropic's own beginner example is: ask for "a simple webpage that says hello world", then "double-click the HTML file to open it in your browser" ([terminal-guide](https://code.claude.com/docs/en/terminal-guide)). This matches the LearnByBuilding flow exactly.

### 3. VS Code extension (and JetBrains)

**Install and prerequisites**

- **What's needed:** VS Code 1.94.0+ and a paid plan or a Console account ([vs-code#prerequisites](https://code.claude.com/docs/en/vs-code.md)).
- **No separate CLI:** "The VS Code extension includes its own copy of Claude Code for the chat panel" (same source). But it "doesn't add the `claude` command to your terminal" ([vs-code-settings](https://code.claude.com/docs/en/vs-code-settings.md#run-cli-in-vs-code)).
- **Git for Windows:** no extension-specific requirement was found. The same engine falls back to the PowerShell tool when Git Bash is absent ([tools-reference#powershell-tool](https://code.claude.com/docs/en/tools-reference#powershell-tool)). Treat it as **UNVERIFIED** for the extension specifically.

**Steps.** These are the same on both OSes:

1. Install VS Code. This is not documented on Anthropic's pages; it is an assumed prerequisite.
2. Open a project folder in VS Code.
3. Install the extension.
4. Open a file and click the Claude icon.
5. Sign in with **Claude.ai subscription**.
6. Type a prompt.

That is about **6 steps on each OS** ([vs-code](https://code.claude.com/docs/en/vs-code.md)), plus learning an IDE.

**Plugins, skills, hooks and output styles**

- **Plugins:** managed with the `/plugins` dialog ([plugins/install](https://code.claude.com/docs/en/plugins/install.md)).
- **The `/` command menu** has entries for:
  - **Output styles** (pick or build)
  - **Hooks** (view and edit)
  - **Permissions**
  - `/skills`

  ([vs-code-settings#command-menu](https://code.claude.com/docs/en/vs-code-settings.md)).
- **CLI-only gaps:** "Some commands and the `!` shell shortcut are available only in the CLI" ([vs-code-settings](https://code.claude.com/docs/en/vs-code-settings.md#vs-code-extension-vs-claude-code-cli)).

**Permission-prompt UX**

- **Default mode:** conversations start in auto mode on v2.1.283+, so "Claude makes the edit without asking". To approve each edit, the user switches to Manual ([vs-code](https://code.claude.com/docs/en/vs-code.md)).
- **Switching modes:** click the mode indicator under the prompt box. `claudeCode.initialPermissionMode` can pin a starting mode, but it does not accept `auto` ([permission-modes](https://code.claude.com/docs/en/permission-modes.md)).
- **Saved approvals:** some approvals save "all projects" or "this session" ([vs-code-settings](https://code.claude.com/docs/en/vs-code-settings.md)).

**JetBrains.** The plugin "does not bundle its own copy of the CLI", so the Learner installs the CLI and the IDE plugin separately. It runs `claude` in the IDE terminal ([jetbrains](https://code.claude.com/docs/en/jetbrains.md)). This is strictly more setup than the CLI alone, so it is not a candidate.

### 4. claude.ai/code (web / cloud sessions)

**Install and prerequisites:** no local install. It needs Pro or higher, and a GitHub account connected through browser authorization ([web-quickstart](https://code.claude.com/docs/en/web-quickstart.md)).

- **GitHub:** "Cloud sessions work with existing GitHub repositories. To start a new project, create a repository with a README on GitHub first". There is a **No repository** option at claude.ai/code (same source).
- **Steps:**
  1. Visit claude.ai/code.
  2. Connect GitHub.
  3. A Default environment is created for you.
  4. Pick a repository and a mode.
  5. Submit a task.

  That is about **5 steps on each OS**, plus creating a GitHub account and repository.

**Where files live.** "Claude clones the GitHub repository you select into an isolated virtual machine, makes changes, and pushes a branch for you to review" ([web-quickstart](https://code.claude.com/docs/en/web-quickstart.md)). A cloud session does not use the Learner's local config: "Uses your local config: No, repo only" (same source).

**Getting the result back locally.** The Learner has to do one of these:

- Create a PR or branch on GitHub and pull or download it.
- Use `claude --teleport`, which requires the CLI, a clean git state and the same repository checkout ([claude-code-on-the-web#teleport-requirements](https://code.claude.com/docs/en/claude-code-on-the-web.md)).
- Use "connect a folder on your computer", which is available only for **Mac or Linux**, through Claude Desktop, on Pro, Max and Ultra ([claude-code-on-the-web#use-a-folder-on-your-computer](https://code.claude.com/docs/en/claude-code-on-the-web.md)). That excludes Windows Learners.

So **a Learner cannot simply double-click the `index.html` Claude just wrote**. A browser preview of files inside the cloud VM is **UNVERIFIED**: no doc describes one for web sessions.

**Plugins, skills, hooks and output styles**

| Configuration | Available in a cloud session? |
| :- | :- |
| Plugins installed on the Learner's computer | No. Plugins must be added to the claude.ai account ([plugins/install, Cloud session tab](https://code.claude.com/docs/en/plugins/install.md)) |
| User `~/.claude/skills/` | No ([cloud-environments#what-carries-over](https://code.claude.com/docs/en/cloud-environments.md)) |
| User `~/.claude/CLAUDE.md` | No (same source) |
| User-level hooks | No (same source) |
| The repo's `.claude/` skills | Yes (same source) |
| The repo's hooks and `CLAUDE.md` | Yes (same source) |
| Output-style support | **UNVERIFIED** |

**Permission-prompt UX.** The mode dropdown offers only Accept edits, Plan and Auto. "Cloud sessions don't offer Manual or Bypass permissions" ([web-quickstart](https://code.claude.com/docs/en/web-quickstart.md)). A Learner therefore cannot approve each change one by one.

## Why Desktop over the alternatives for LearnByBuilding

1. **Hard requirement: a local `index.html` opened in the Learner's own browser.** The web surface fails this: files are in a cloud VM, it requires GitHub, and the local-folder bridge is Mac/Linux only. Desktop, the CLI and VS Code all pass.
2. **Least intimidating.** Anthropic's own docs send non-terminal users to Desktop ([setup tip](https://code.claude.com/docs/en/setup.md); [terminal-guide note](https://code.claude.com/docs/en/terminal-guide); [platforms](https://code.claude.com/docs/en/platforms.md)). VS Code adds an IDE to learn. The CLI adds terminal, PATH and shell pitfalls, and on Windows PowerShell vs CMD as well.
3. **Same setup on both OSes.** Desktop is a download-and-sign-in install on macOS and on Windows, with no Git for Windows needed. The CLI's Windows path has extra optional and troubleshooting steps.
4. **The plugin can deliver.** Plugins, skills and hooks work in Desktop local sessions. Plugin install has a GUI.
5. **A teachable approval moment.** Manual mode shows a diff with approve and decline buttons. The CLI and VS Code default to auto mode, which hides those moments unless they are configured.

## Open uncertainties

- **UNVERIFIED: Desktop's default permission mode** for a brand-new local session with no `defaultMode` set. The docs only say to check the selector ([desktop#choose-a-permission-mode](https://code.claude.com/docs/en/desktop.md)). Test it on a clean machine. The plugin may need to tell Learners to pick Manual, or set `permissions.defaultMode` in `~/.claude/settings.json`.
- **UNVERIFIED: plugin output styles in Desktop.** Does a plugin output style with `force-for-plugin: true` take effect in Desktop local sessions? Desktop has no output-style picker ([output-styles](https://code.claude.com/docs/en/output-styles.md)).
- **UNVERIFIED: opening an HTML file in the default browser from Desktop's chat.** There is no doc for a "open in default browser" action on a local HTML file path. Show in Finder/Explorer plus double-click is the documented workaround.
- **UNVERIFIED: Windows install rights.** Whether the Desktop Windows installer needs admin rights on a standard (non-admin) account.
- **UNVERIFIED: Pro usage limits.** Whether Pro's limits are enough for pilot sessions. The pricing page gives no per-plan limits.
- **Prices may change.** Prices came from claude.com/pricing through a summarising fetch; re-check on the live page. Max and Ultra annual prices were not listed.
- **UNVERIFIED: output styles in web/cloud sessions.**
- **Version-sensitive behaviour.** The CLI and VS Code auto-mode default arrived in v2.1.283. Desktop has its own copy of Claude Code that updates separately from any CLI ([desktop#claude-code-version-in-the-code-tab](https://code.claude.com/docs/en/desktop.md)).

## Sources

- https://code.claude.com/docs/en/setup.md
- https://code.claude.com/docs/en/terminal-guide
- https://code.claude.com/docs/en/overview
- https://code.claude.com/docs/en/platforms.md
- https://code.claude.com/docs/en/desktop-quickstart.md
- https://code.claude.com/docs/en/desktop.md
- https://code.claude.com/docs/en/claude-code-on-the-web.md
- https://code.claude.com/docs/en/web-quickstart.md
- https://code.claude.com/docs/en/cloud-environments.md
- https://code.claude.com/docs/en/vs-code.md
- https://code.claude.com/docs/en/vs-code-settings.md
- https://code.claude.com/docs/en/jetbrains.md
- https://code.claude.com/docs/en/feature-availability.md
- https://code.claude.com/docs/en/permission-modes.md
- https://code.claude.com/docs/en/best-practices.md
- https://code.claude.com/docs/en/output-styles.md
- https://code.claude.com/docs/en/plugins/install.md
- https://code.claude.com/docs/en/tools-reference#powershell-tool
- https://code.claude.com/docs/en/troubleshoot-install
- https://support.claude.com/en/articles/10065433-install-claude-desktop
- https://claude.com/pricing
