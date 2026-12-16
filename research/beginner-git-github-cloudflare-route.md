# Shortest safe route: local files → Git → private GitHub → Cloudflare

Research for GitHub issue #6 ("What is the shortest safe route from local files to Git, GitHub and Cloudflare?").
Researched 2026-12-16 against primary sources. Every claim carries a link; anything not confirmed in a primary source is marked **UNVERIFIED**.

Audience assumption: a complete beginner on macOS or Windows with a plain HTML/CSS/JS folder (no build step), with the Mentor (Claude Code plugin) running commands and asking for explicit authorisation before any public or irreversible step.

---

## TL;DR

- **Git (local versions):** 1 install + 1 identity config + `git init` + first commit. No sign-up, no money, nothing public. Fully local and reversible.
- **GitHub (private backup):** 1 sign-up (email verification), 1 install (`gh`), 1 browser auth (`gh auth login`), then `gh repo create <name> --private --source=. --push`. Free. Private, but the code now lives on GitHub's servers. The dangerous step later is switching it to public.
- **Cloudflare (publish):** use **Workers static assets with a direct upload from the CLI**, not a Git-connected deploy and not Pages. Cloudflare's own Pages docs now say "For new static sites and CLI deployments, use Workers Static Assets" and "For new Git-connected web applications, use Workers Builds." Cost: 1 sign-up (email verification), 1 install (Node.js, which brings `npx`), 1 browser auth (`wrangler login` or `cf auth login`), 1 deploy. Static asset requests are free and unlimited. **The first deploy is public at once** on `<worker>.<account-subdomain>.workers.dev`.
- **Zero-install taster:** Cloudflare Drop (cloudflare.com/drop) and `wrangler deploy --temporary` deploy **without an account**. They give a public `workers.dev` URL that lives 60 minutes unless claimed. Both are still public.
- **Private-first is possible but not free of friction.** Cloudflare Access can protect `workers.dev` and preview URLs, and the Zero Trust Free plan costs $0 for up to 50 users. However, Cloudflare's Zero Trust onboarding docs say you must enter payment details even on the Free plan. The zero-cost alternative is to preview locally and treat "first deploy" as the go-public moment.
- **Take-down:** disable the `workers.dev` route (reversible) **and** Version/Preview URLs, or `wrangler delete` the Worker (irreversible).

---

## 1. Stage A: local versions with Git

### Steps and costs

| # | Step | Sign-up | Install | Auth | Money | Public? | Reversible? |
|---|------|---------|---------|------|-------|---------|-------------|
| A1 | Install Git | – | Yes | – | $0 | No | Yes (uninstall) |
| A2 | `git config --global user.name` / `user.email` | – | – | – | $0 | No | Yes, but the values get baked into every commit |
| A3 | `git init` (with default branch `main`) | – | – | – | $0 | No | Yes |
| A4 | `git add` + `git commit` | – | – | – | $0 | No | Local history only |

**Installing Git**
- **Windows:** the Git for Windows x64/ARM64 setup `.exe`, a portable build, `winget install --id Git.Git -e --source winget`, or `choco install git`. git-scm.com notes that the winget and Chocolatey packages are "*not* maintained by the Git for Windows project and might deviate from the latest official version." The current Windows build is 2.56.1(2). https://git-scm.com/install/windows
- **macOS:** Apple ships Git with the Xcode Command Line Tools (`xcode-select --install`), or use Homebrew (`brew install git`). The old standalone macOS binary installer stopped at 2.33.0 and is no longer linked. https://git-scm.com/install/mac
- **UNVERIFIED:** on macOS, typing `git` with no Command Line Tools installed opens Apple's install prompt. This is general macOS behaviour and not stated on git-scm.com.

**Identity.** `git config --global user.name "…"` and `user.email …`. Pro Git warns that this information is "immutably baked into the commits you start creating." https://git-scm.com/book/en/v2/Getting-Started-First-Time-Git-Setup
- **Mentor implication:** set `user.email` to the learner's GitHub-provided noreply address *before* the first commit. Otherwise the learner's real email ends up in history that may one day be public. GitHub uses the local Git email to link pushed commits to the account, and changing it only affects future commits. https://docs.github.com/en/account-and-profile/setting-up-and-managing-your-personal-account-on-github/managing-email-preferences/setting-your-commit-email-address
- **UNVERIFIED:** the exact noreply format (`ID+USERNAME@users.noreply.github.com`). GitHub's page links to a separate reference for it, which I did not fetch.

**Default branch.** `git init` creates `master` by default. Since Git 2.28 you can set `git config --global init.defaultBranch main`. https://git-scm.com/book/en/v2/Getting-Started-First-Time-Git-Setup

**Windows config location.** The global `.gitconfig` lives in `$HOME` (usually `C:\Users\<user>`). https://git-scm.com/book/en/v2/Getting-Started-First-Time-Git-Setup

### Irreversibility at Stage A
Nothing leaves the machine. The real risk is a secret (password, API token) or a personal file being committed. It then sits in history and goes wherever that history is pushed (see Stage B).

---

## 2. Stage B: push to a private GitHub repository

### Steps and costs

| # | Step | Sign-up | Install | Auth | Money | Public? | Reversible? |
|---|------|---------|---------|------|-------|---------|-------------|
| B1 | Create a GitHub account | Yes (email verify) | – | – | $0 | Profile/username is public (UNVERIFIED detail) | Account deletion possible (not researched) |
| B2 | Enable 2FA | – | Maybe an authenticator app | – | $0 | No | Yes |
| B3 | Install GitHub CLI `gh` | – | Yes | – | $0 | No | Yes |
| B4 | `gh auth login` (+ `gh auth setup-git`) | – | – | Browser flow | $0 | No | `gh auth logout` (not researched) |
| B5 | `gh repo create <name> --private --source=. --push` | – | – | – | $0 | **No (private)** | Repo deletable; GitHub may keep a restorable copy for 90 days |

**Sign-up.** Go to github.com/signup or use "Continue with Google", and verify your email during sign-up. https://docs.github.com/en/get-started/start-your-journey/creating-an-account-on-github

**2FA.** GitHub "strongly recommend[s]" 2FA for new accounts (https://docs.github.com/en/get-started/start-your-journey/creating-an-account-on-github). GitHub requires "all users who contribute code on GitHub.com" to enable 2FA. Enrolment is triggered by contributor activity, followed by a 45-day window and a 7-day grace period, after which the account loses access until 2FA is on. https://docs.github.com/en/authentication/securing-your-account-with-two-factor-authentication-2fa/about-mandatory-two-factor-authentication
- **UNVERIFIED:** whether a learner who pushes only to a private repo gets selected for mandatory 2FA. Plan for 2FA anyway.

**Cost.** GitHub Free for personal accounts includes "unlimited private repositories with a limited feature set." https://docs.github.com/en/get-started/learning-about-github/githubs-plans

**Installing `gh`.**
- **Windows:** `winget install --id GitHub.cli --source winget`, or an `.exe`/`.msi` from Releases. "The Windows installer modifies your PATH… you will need to open a new window for the changes to take effect. Simply opening a new tab will not be sufficient." https://github.com/cli/cli/blob/trunk/docs/install_windows.md
- **macOS:** `brew install gh`, or a universal `.pkg`. The docs note the macOS `.pkg` files are **unsigned**. https://github.com/cli/cli/blob/trunk/docs/install_macos.md

**Auth.** "The default authentication mode is a web-based browser flow." The token is "stored securely in the system credential store" and falls back to a plain text file if no store exists. https://cli.github.com/manual/gh_auth_login. `gh auth setup-git` "configures git to use GitHub CLI as a credential helper." https://cli.github.com/manual/gh_auth_setup-git
- **Alternative:** Git Credential Manager handles GitHub browser sign-in on the first push, on Windows and macOS. https://github.com/git-ecosystem/git-credential-manager. Whether Git for Windows bundles it is UNVERIFIED from that page.
- **UNVERIFIED:** that the `gh` web flow shows a one-time code to paste in the browser. The manual page only says "web-based browser flow."

**Create and push in one command.** Non-interactive `gh repo create` must be given a name plus one of `--public`, `--private` or `--internal`. `--source` points at the local directory and `--push` pushes local commits. https://cli.github.com/manual/gh_repo_create
- **Mentor implication:** always pass `--private` explicitly. Never rely on interactive defaults.

### Irreversibility at Stage B
- Once pushed, the history lives on GitHub's servers. If a secret was committed, GitHub says to "first revoke or rotate the secret." Rewriting history does not reliably erase it: commits "may still be accessible" through "their commit hashes in cached views on GitHub", and you "cannot remove sensitive data from other users' clones." https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository
- **Private → public is the one-way door.** "The code will be visible to everyone who can visit GitHub.com." Anyone can then fork it, stars and watchers are erased, and the change is published as activity. The GitHub UI requires the user to tick "I have read and understand these effects." https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility
- **Deleting a repo:** Settings → Danger Zone, then type the repo name. "Some deleted repositories can be restored within 90 days." Deleting a *private* repo also deletes its forks. https://docs.github.com/en/repositories/creating-and-managing-repositories/deleting-a-repository

---

## 3. Stage C: publish on Cloudflare

### 3.1 What Cloudflare recommends today (Dec 2026)

- **Pages Direct Upload docs:** "For new static sites and CLI deployments, use Workers Static Assets." https://developers.cloudflare.com/pages/get-started/direct-upload/
- **Pages Git integration docs:** "For new Git-connected web applications, use Workers Builds." https://developers.cloudflare.com/pages/get-started/git-integration/
- **Pages is not described as deprecated.** The migration guide says "what works in Pages works in Workers, and what works in Workers works in Pages," with a few exceptions. https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/
- **CLI.** Cloudflare's new CLI `cf` reached 1.0 GA on 2026-12-08. The GA entry says "`cf` is the recommended default CLI for all Cloudflare projects, both new and existing." https://developers.cloudflare.com/changelog/post/2026-12-08-general-availability/ (also listed at https://developers.cloudflare.com/changelog/product/cf/). Wrangler is still documented and supported for projects with `wrangler.jsonc`/`wrangler.toml`. https://developers.cloudflare.com/cf/

### 3.2 Route comparison

| Route | Account needed? | Installs | Auth flow | What becomes public, and when | Git-coupled? | Notes |
|---|---|---|---|---|---|---|
| **Workers static assets, CLI direct upload (`wrangler deploy` / `cf deploy ./dir`)**. **Recommended** | Yes | Node.js (+ Wrangler via npx/devDependency, or `cf` via npm) | `wrangler login` (browser OAuth or `--device`) / `cf auth login` (browser + one-time code) | `<worker>.<subdomain>.workers.dev` as soon as you deploy. Version URLs too if enabled | No: deploy is a separate, explicit act | Static requests free and unlimited |
| **Workers Builds (Git-connected)** | Yes + GitHub App install | None locally beyond Git | Cloudflare dashboard ↔ GitHub App authorisation | Production on every push to the production branch. **Previews for every other branch** | **Yes: `git push` publishes** | 3,000 build minutes/month free |
| **Pages Direct Upload (`wrangler pages deploy` / drag-and-drop)** | Yes | Node.js for the CLI. None for drag-and-drop | `wrangler login`, or the dashboard | `<project>.pages.dev` + `<branch>.<project>.pages.dev` + hash URLs | No | Cannot switch to Git later. Not recommended for new sites |
| **Pages Git integration** | Yes + GitHub App | – | Dashboard ↔ GitHub | Production on push. Previews for every non-production branch, public by default | **Yes** | Cannot switch to Direct Upload later. Not recommended for new sites |
| **Cloudflare Drop (cloudflare.com/drop)** | **No** to start. Yes to keep it | **None** (browser) | Sign-in/sign-up only to claim | Live `workers.dev` URL immediately, for 60 minutes | No | Good "first taste". Claim link is a bearer credential |
| **`wrangler deploy --temporary`** | **No** to start. Yes to keep it | Node.js + Wrangler ≥ 4.102.0 | None until claim | Live `workers.dev` URL immediately, for 60 minutes | No | Errors if Wrangler is already logged in |
| **`cf … --temporary-account`** | **No** to start | Node.js + `cf` | None until claim | Presumably `workers.dev` (UNVERIFIED) | No | Documented only in a changelog line |

Sources for the table rows:

**Workers static assets (CLI direct upload)**
- "Requests to static assets are free and unlimited… There is no additional cost for storing Assets." https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/
- Free plan: 20,000 files per Worker version, 25 MiB per file, 100 Workers per account, 100,000 requests/day for Worker invocations. https://developers.cloudflare.com/workers/platform/limits/. Whether static-asset hits count toward the 100k/day cap is not stated there. The billing page above says they are free and unlimited.
- No config needed for a plain folder: `wrangler deploy [directory]` or `wrangler deploy --assets [directory]` with no config file asks "It looks like you are trying to deploy a directory of static assets only. Is this correct?", asks for a project name, and writes `wrangler.jsonc`. Requires Wrangler ≥ 4.24.4. https://developers.cloudflare.com/changelog/post/2025-09-09-interactive-wrangler-assets/. Automatic configuration (GA, Wrangler ≥ 4.68.0) supports "Any directory with an index.html." https://developers.cloudflare.com/changelog/post/2026-02-25-wrangler-autoconfig-ga/
- `cf deploy ./dist`: "`cf` skips the build step and creates an assets-only Worker." https://developers.cloudflare.com/changelog/post/2026-11-17-release-candidate/
- Matching files are served "without invoking Worker code". If no Worker script exists, unmatched paths return 404 (configurable via `not_found_handling`). https://developers.cloudflare.com/workers/static-assets/

**Workers Builds (Git-connected)**
- Connect via Workers & Pages → Create application → GitHub, or later via Settings → Builds → Connect. Non-production branches create or update a Preview, and Cloudflare can comment the Preview URL on PRs. https://developers.cloudflare.com/workers/ci-cd/builds/
- The GitHub App can be installed for "All repositories" or "Only select repositories". Uninstalling stops new builds, "but existing deployments keep running." https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/
- **UNVERIFIED:** private-repo support for *Workers* Builds. The page does not say, but Pages Git integration says "Both private and public repositories are supported." https://developers.cloudflare.com/pages/get-started/git-integration/
- Free plan: 3,000 build minutes/month, 1 concurrent build, 20-minute timeout. https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/

**Pages Direct Upload**
- Wrangler: 20,000 files, 25 MiB per file. Drag-and-drop: 1,000 files. "If you choose Direct Upload, you cannot switch to Git integration later." https://developers.cloudflare.com/pages/get-started/direct-upload/
- Free plan: 500 builds/month, 100 projects per account. Preview deployments older than 30 days are deleted unless they are among the 100 most recent. https://developers.cloudflare.com/pages/platform/limits/

**Pages Git integration**
- "If you deploy using the Git integration, you cannot switch to Direct Upload later." https://developers.cloudflare.com/pages/platform/known-issues/
- "All other branches that are not your production branch will be used for preview deployments." https://developers.cloudflare.com/pages/get-started/git-integration/

**Cloudflare Drop**
- Launched 2026-07-08. Deploys a static site "without requiring a Cloudflare account to get started." The preview "stays live for 1 hour", and claiming signs you into or creates an account, with email verification for new accounts. https://developers.cloudflare.com/changelog/post/2026-07-08-cloudflare-drag-and-drop/
- Accepts a folder, a `.zip`, or a single `.html` file, and returns a live `workers.dev` URL. https://www.cloudflare.com/drop
- File limits are not stated (UNVERIFIED). Temporary-account static assets are capped at 1,000 files of 5 MiB each per the claim docs, and it is UNVERIFIED that the same caps apply to Drop.

**`wrangler deploy --temporary`**
- Requires Wrangler ≥ 4.102.0. Claim within 60 minutes ("Opening the URL alone is not enough"), otherwise Cloudflare deletes the account and its resources.
- Static assets are capped at 1,000 files of 5 MiB each. Account creation is rate-limited, and the command only works with no existing OAuth, API token or global key.
- "Treat `claim.url` as a bearer credential." Cloudflare recommends a permanent account for production.
- Source: https://developers.cloudflare.com/workers/platform/claim-deployments/. Launch post: https://blog.cloudflare.com/temporary-accounts. Command reference: https://developers.cloudflare.com/workers/wrangler/commands/workers/

**`cf --temporary-account`**
- "Pass `--temporary-account` to create a short-lived account without signing in. `cf` prints a URL you can use to claim the account." https://developers.cloudflare.com/changelog/post/2026-11-17-release-candidate/
- **UNVERIFIED:** exact invocation with `cf deploy`, claim window, and limits.

### 3.3 Recommended Cloudflare steps (permanent account, CLI direct upload)

| # | Step | Sign-up | Install | Auth | Money | Public? | Reversible? |
|---|------|---------|---------|------|-------|---------|-------------|
| C1 | Install Node.js LTS | – | Yes | – | $0 | No | Yes |
| C2 | Create a Cloudflare account | Yes (email + password, email verification) | – | – | $0 (Workers Free) | No | – |
| C3 | Authenticate the CLI | – | Wrangler via `npx`/devDependency, or `npm i -g cf` | Browser OAuth | $0 | No | `wrangler logout` |
| C4 | First deploy: pick the account's `workers.dev` subdomain | – | – | – | $0 | **YES: immediately public** | Take down (§5). Cached/archived copies cannot be recalled (UNVERIFIED) |

**C1: Node.js.** Wrangler supports "Current, Active, and Maintenance" Node.js releases and recommends a local devDependency (`npm i -D wrangler@latest`) over bare `npx`. Bare `npx wrangler` "will use the latest version" if Wrangler isn't installed. Wrangler supports **Windows 11 only** (plus macOS 13.5+). https://developers.cloudflare.com/workers/wrangler/install-and-update/. `cf` supports current LTS and the latest active Node release, and Bun is not supported. https://developers.cloudflare.com/cf/get-started/. Node's download page recommends the `.msi` installer on Windows, and the current LTS is v26.15.0. https://nodejs.org/en/download

**C2: Cloudflare account.** Enter email and password, and Cloudflare sends a verification email. https://developers.cloudflare.com/fundamentals/account/create-account/. Whether a payment method is needed for Workers Free is not stated on that page. **UNVERIFIED:** that none is needed. I believe none is needed for Workers Free.

**C3: CLI auth.**
- **`wrangler login`:** "Authorize Wrangler with your Cloudflare account using OAuth". It uses a localhost callback by default, or `--device` for the OAuth device grant.
- **Token storage risk:** by default tokens go "in a plaintext TOML file under the global Wrangler config directory." `--use-keyring` stores them in the OS keychain instead. `wrangler logout` revokes. https://developers.cloudflare.com/workers/wrangler/commands/general/
- By default `wrangler login` requests all scopes, and users can now choose optional scopes. https://developers.cloudflare.com/changelog/post/2026-08-22-wrangler-mcp-optional-oauth-scopes/ and https://developers.cloudflare.com/changelog/post/2026-08-04-wrangler-login-device-flow/
- **`cf auth login`:** "prints a link and a one-time code" and opens the browser. `--no-browser` is available for remote machines. `cf` "keeps its own credentials and does not reuse a Wrangler login." https://developers.cloudflare.com/cf/get-started/

**C4: first deploy.**
- If no `workers.dev` subdomain exists, Wrangler prompts you to set one up during the first deploy. https://developers.cloudflare.com/workers/wrangler/configuration/ (I relied on a search-result excerpt of this page; the exact prompt wording is UNVERIFIED.)
- You can change the account subdomain later under Workers & Pages → Your subdomain → Change. https://developers.cloudflare.com/workers/configuration/routing/workers-dev/
- **Privacy note for the Mentor:** the URL shape is `<worker-name>.<account-subdomain>.workers.dev`. Steer the learner away from putting their real name in either part unless they want it public.

**Which CLI should the Mentor drive?**
- `cf` is Cloudflare's stated default as of 2026-12-08, and `cf deploy ./dir` creates an assets-only Worker.
- However, the beginner-relevant docs (static-folder deploy prompts, temporary deploy, `workers_dev`/`preview_urls` config keys) are documented for Wrangler. For `cf` they appear only in changelog lines.
- `cf` uses `cloudflare.config.ts` instead of `wrangler.jsonc`. https://developers.cloudflare.com/cf/
- **Recommendation:** pick one CLI and pin its version. Wrangler is the better-documented path for this exact use case today. Re-check `cf` docs before committing to it.

---

## 4. What becomes public, and can it be private first?

### What becomes public at each step

| Step | Public artefact |
|---|---|
| Git commit | Nothing |
| Push to private GitHub | Nothing public. GitHub (and any GitHub App you install, e.g. Cloudflare's) can read it |
| Switch GitHub repo to public | All code and full history, including the commit author emails in it. Forkable |
| `wrangler deploy` / `cf deploy` (Workers) | `<worker>.<subdomain>.workers.dev`, public as soon as you deploy. **Version URLs** `<version-prefix>-<worker>.<subdomain>.workers.dev` are public when enabled, and by default they follow the `workers_dev` setting |
| Workers Builds push to a non-production branch | A Preview URL, posted as a PR comment |
| Pages deploy | `<project>.pages.dev`, `<branch>.<project>.pages.dev`, `<hash>.<project>.pages.dev`. "By default, these deployment URLs are public." |
| Drop / `--temporary` | `workers.dev` URL, live for 60 minutes |

Sources for the table:
- workers.dev: "When `workers.dev` is enabled, the URL is public." https://developers.cloudflare.com/workers/configuration/routing/workers-dev/
- Version URLs: https://developers.cloudflare.com/workers/configuration/previews/
- Workers Builds previews: https://developers.cloudflare.com/workers/ci-cd/builds/
- Pages preview deployments: https://developers.cloudflare.com/pages/configuration/preview-deployments/

### Private-first options

**1. Don't deploy until ready: preview locally.** `npx wrangler dev` runs the site locally (https://developers.cloudflare.com/workers/static-assets/get-started/), or the learner can just open `index.html`. Zero cost, and the first deploy becomes the single, explicit "go public" authorisation.

**2. Deploy with the public routes switched off.**
- Set `workers_dev = false` and `preview_urls = false` in config, then deploy. https://developers.cloudflare.com/workers/configuration/routing/workers-dev/, https://developers.cloudflare.com/workers/configuration/previews/
- **UNVERIFIED:** that a Worker with no routes and `workers_dev = false` deploys cleanly. It would also be unreachable even to the learner, so it has little value beyond pre-provisioning.

**3. Cloudflare Access (real private-first).**
- Per Worker: Workers & Pages → Worker → **Access** tab → "Protect this Worker behind Access". Choose "Previews only" or "All traffic". "All traffic" covers `workers.dev`, routes, custom domains and previews. https://developers.cloudflare.com/workers/configuration/cloudflare-access/
- For every Worker: a **"Protect all Workers"** card on the Workers & Pages overview applies to every Worker in the account. Enabling it *before* the first deploy should mean the first deploy is never public (**UNVERIFIED** in practice). https://developers.cloudflare.com/workers/configuration/cloudflare-access/
- There is also a one-click "Enable Cloudflare Access" under Settings → Domains & Routes. https://developers.cloudflare.com/changelog/post/2025-10-03-one-click-access-for-workers/
- Policy choices include "members of your Cloudflare account" or verified emails at a domain. https://developers.cloudflare.com/workers/configuration/cloudflare-access/
- **Friction:** Access requires Zero Trust to be enabled on the account (same page). Zero Trust onboarding requires picking a team name, then "selecting a subscription plan and entering your payment details. If you chose the Zero Trust Free plan, this step is still needed but you will not be charged." https://developers.cloudflare.com/learning-paths/replace-vpn/get-started/create-zero-trust-org/
- Free plan: "$0 forever", "50 user limit." https://www.cloudflare.com/plans/zero-trust-services/
- New Zero Trust orgs get the Cloudflare identity provider as the default login method (per a search excerpt of https://developers.cloudflare.com/cloudflare-one/faq/getting-started-faq/; **UNVERIFIED** on the page itself).
- **Pages variant:** "Enable access policy" protects only *preview* deployments, not `*.pages.dev` production. Protecting production needs a manual Access-app edit (remove the `*` subdomain wildcard). https://developers.cloudflare.com/pages/configuration/preview-deployments/, https://developers.cloudflare.com/pages/platform/known-issues/

**Assessment.** For a beginner, asking for card details is a significant step that needs its own authorisation. The Mentor should offer Access as an *option*, not as the default route.

---

## 5. How to take a site down

### Workers (recommended route)

- **Reversible "unpublish":**
  - Dashboard: Worker → Settings → Domains & Routes → Disable under `workers.dev`.
  - Durable version: set `workers_dev = false` in config. Disabling only in the dashboard gets undone, because the route "is re-enabled on the next Wrangler deploy unless the config file is updated."
  - Source: https://developers.cloudflare.com/workers/configuration/routing/workers-dev/
- **Gotcha:** "Disabling `workers.dev` does not disable Preview URLs, Version URLs, or Deployment URLs." Also set `preview_urls = false` or turn them off under Domains & Routes. https://developers.cloudflare.com/workers/configuration/routing/workers-dev/, https://developers.cloudflare.com/workers/configuration/previews/
- **Irreversible delete:** `wrangler delete`, which will "Delete your Worker and all associated Cloudflare developer platform resources." https://developers.cloudflare.com/workers/wrangler/commands/workers/. **UNVERIFIED:** dashboard delete steps for a Worker, and the `cf` equivalent command. `cf` destructive commands require `--force` when not run in a terminal. https://developers.cloudflare.com/changelog/post/2026-11-17-release-candidate/
- **Git-connected Worker:** disconnect via Settings → Builds → Disconnect. Removing the GitHub App stops builds, but existing deployments keep running, so you still need to unpublish or delete. https://developers.cloudflare.com/workers/ci-cd/builds/, https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/
- **Temporary / Drop:** if not claimed within 60 minutes, "Cloudflare deletes the account and its resources." https://developers.cloudflare.com/workers/platform/claim-deployments/

### Pages

- Delete via dashboard Settings, or `npx wrangler pages project delete <name>`.
- Projects with over 100 deployments may fail to delete. Delete deployments first, e.g. `cf pages deployments delete <ID> --project-name <name>`. https://developers.cloudflare.com/pages/platform/known-issues/
- If a custom domain is attached, remove the DNS record first (per search excerpt of Cloudflare Pages docs; **UNVERIFIED** on the page).

### Outside Cloudflare's control

**UNVERIFIED (no primary source checked):** copies already fetched by visitors, search engines or web archives are not recalled by deleting the Worker. Treat every deploy that reaches a public URL as permanently disclosed.

---

## 6. Windows-specific friction

1. **Git is not preinstalled.** The learner needs the Git for Windows installer (or winget). The winget and Chocolatey packages are not maintained by the Git for Windows project. https://git-scm.com/install/windows
   - Claude Code itself does **not** require Git on Windows. Git for Windows is "optional" and only provides Git Bash for the Bash tool, so the plugin cannot assume Git is present. https://code.claude.com/docs/en/setup
2. **PATH refresh.** After installing `gh` (and likely Git and Node), "you will need to open a new window… Simply opening a new tab will not be sufficient." https://github.com/cli/cli/blob/trunk/docs/install_windows.md. The Mentor must tell the learner to restart the terminal, or restart its own session.
3. **Windows 11 required for Wrangler.** Its supported-platform list names Windows 11 only. https://developers.cloudflare.com/workers/wrangler/install-and-update/. Windows 10 learners may be unsupported.
4. **Node.js is an extra install** that macOS users also need. Node recommends the `.msi` on Windows. https://nodejs.org/en/download
5. **Corporate or school machines:** TLS-intercepting proxies need `NODE_EXTRA_CA_CERTS`, and you should never set `NODE_TLS_REJECT_UNAUTHORIZED=0`. https://developers.cloudflare.com/workers/wrangler/install-and-update/
6. **`cf` Windows fixes** shipped in RC (Ctrl+C, `spawn EFTYPE`). https://developers.cloudflare.com/changelog/post/2026-11-17-release-candidate/
7. **UNVERIFIED:**
   - PowerShell execution policy can block `npm`/`npx` `.ps1` shims on a fresh Windows install. Not checked against Microsoft docs.
   - Git for Windows installer screens (line-ending handling, default editor, default branch name, credential helper) can confuse beginners. Not checked against gitforwindows.org.

macOS friction for comparison: the Xcode CLT install (several hundred MB, UNVERIFIED size), unsigned `gh` `.pkg` (https://github.com/cli/cli/blob/trunk/docs/install_macos.md), and Homebrew is itself an extra install.

---

## 7. Recommended route for the Mentor (summary)

**Stage A: Git (4 steps; 1 install, 0 sign-ups, 0 auth, $0, nothing public)**
1. Install Git: winget/installer on Windows, `xcode-select --install` on macOS.
2. Set `user.name`, `user.email` (GitHub noreply address, once known), and `init.defaultBranch main`.
3. `git init` + `.gitignore`.
4. Commit. Every commit is a local checkpoint.

**Stage B: GitHub private (5 steps; 1 sign-up, 1 install, 1 browser auth, $0, nothing public)**
1. Learner signs up at github.com and verifies email. 2FA is recommended.
2. Install `gh`, then restart the terminal on Windows.
3. `gh auth login` (browser).
4. `gh auth setup-git`.
5. `gh repo create <name> --private --source=. --push`. **Authorisation gate:** data leaves the machine.

**Stage C: Cloudflare (4 steps + gate; 1 sign-up, 1 install (Node), 1 browser auth, $0)**
1. Install Node.js LTS.
2. Learner signs up at Cloudflare and verifies email.
3. `wrangler login` (or `cf auth login`). Prefer `--use-keyring` for Wrangler.
4. **Authorisation gate (public, effectively irreversible disclosure):** `npx wrangler deploy ./site`. Choose the `workers.dev` subdomain with privacy in mind and show the learner the exact public URL first.
5. Teach take-down as part of the same lesson: disable `workers.dev` + Version URLs, or `wrangler delete`.

**Optional extras**
- **Zero-account taster before Stage C:** Cloudflare Drop in the browser. No installs, but public for 60 minutes. Still needs an authorisation gate.
- **Defer Git-connected deploys** (Workers Builds) until the learner understands that `git push` would then publish. Every branch push creates a public Preview URL unless Access is on.

---

## 8. Open uncertainties

- Whether a Cloudflare Workers Free account ever asks for a payment method. The account-creation page is silent.
- Zero Trust Free requires payment details per Cloudflare's learning path. Whether that is still true in the current dashboard was not tested.
- Whether account-wide "Protect all Workers" Access, enabled before the first deploy, really prevents any public window.
- `cf`: the exact temporary-account deploy syntax, `workers_dev`/`preview_urls` equivalents in `cloudflare.config.ts`, the delete command, and where it stores credentials.
- Workers Builds private-repo support (very likely, but not stated on the Workers page).
- Drop's file and size limits, and whether Drop accepts `.html` + assets folders over 1,000 files.
- Whether GitHub's mandatory-2FA enrolment applies to private-only contributors.
- Exact `gh auth login` device-code UX, the GitHub noreply email format, and whether Git for Windows bundles Git Credential Manager.
- PowerShell execution-policy blocks on `npx`, and the Git for Windows installer option screens.
- Wrangler's "Windows 11 only" support statement versus Claude Code supporting Windows 10 1809+ (https://code.claude.com/docs/en/setup). Real-world Wrangler behaviour on Windows 10 is unverified.
