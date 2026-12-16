# Can a Learner's own Claude subscription power third-party tools?

Research for GitHub issue #4. Sources fetched 2026-12-16. Every claim below cites a primary Anthropic source and quotes it. Items marked **UNVERIFIED** could not be confirmed from a primary source.

## Short answer

1. **Plugin inside Claude Code: allowed.** The Learner signs in to the unmodified Claude Code binary with their own Pro/Max/Ultra subscription, and the LearnByBuilding plugin runs inside that session. Anthropic's terms explicitly carve this out. The plugin never handles credentials.
2. **Standalone app (Agent SDK, custom UI, or wrapper): no claude.ai login.** A third-party product may not offer Claude.ai sign-in, may not route requests through a user's Free/Pro/Max/Ultra credentials, and may not collect or store Claude.ai tokens. It must use API keys (Claude Console) or a cloud provider (Bedrock, Google Cloud Agent Platform, Foundry). The one exception is a product that *ships the unmodified Claude Code binary* and lets each end user sign in through Anthropic's own flow. That route requires the developer to accept the Commercial Terms.
3. **Minors: a hard blocker for the plugin route.** Every Claude consumer account (Free, Pro, Max, Ultra) requires the user to be 18+, or older if local law requires it. A Learner under 18 cannot lawfully hold the subscription the plugin depends on. Serving minors would only be possible through an API-based product that follows Anthropic's "organizations serving minors" guidelines.

## 1. Subscription credentials in third-party products

### Claude Code legal-and-compliance page (the controlling text)

Source: https://code.claude.com/docs/en/legal-and-compliance

- Which terms apply to subscribers: "[Consumer Terms of Service](https://www.anthropic.com/legal/consumer-terms) - for Free, Pro, Max, and Ultra users"
- What OAuth is for: "**OAuth authentication** is intended exclusively for purchasers of Claude Free, Pro, Max, Ultra, Team, and Enterprise subscription plans and is designed to support ordinary use of Claude Code and other native Anthropic applications."
- What developers must use: "**Developers** building products or services that interact with Claude's capabilities, including those using the Agent SDK, should use API key authentication through Claude Console or a supported cloud provider."
- The prohibition: "Anthropic does not permit third-party developers to offer Claude.ai login into their own applications, or to route requests through Free, Pro, Max, or Ultra plan credentials on behalf of their users."
- Credential handling: "Moreover, developers may not collect, store, or intermediate Claude.ai credentials or session tokens — sign-in to a Claude account must complete through Anthropic's own flow."
- The carve-out that covers a plugin: "Nor does it prevent an end user from signing in to the unmodified Claude Code binary with their own Claude subscription, including where a platform hosts Claude Code as described under *Can customers offer Claude Code in their products?* above."
- Enforcement: "Anthropic reserves the right to take measures to enforce these restrictions and may do so without prior notice."
- Usage-limit assumption: "Advertised usage limits for Pro, Max, and Ultra plans assume ordinary, individual usage of Claude Code and the Agent SDK."

### Shipping Claude Code inside your own product

Source: same page, section "Can customers offer Claude Code in their products?"

- "Unless we've mutually agreed otherwise, preinstalling or running Claude Code in your products or services (e.g. in hosted sandboxes or other agent infrastructure) requires agreeing to our Commercial Terms of Service and complying with the conditions below"
- "**The Claude Code binary must not be modified.** Claude Code must be installed and run as published by Anthropic, and customers may not remove, disable, or restrict any authentication method built into it (including methods that permit signing in with a Claude account or the user's own API key)."
- "**Customers may not pay for, resell, or intermediate Claude usage on their end users' behalf.** Each end user must authenticate with their own Anthropic API key, Claude subscription plan credentials, or 3P inference provider credential (Amazon Bedrock, Google Cloud's Agent Platform, Microsoft Foundry)."
- Naming: "You can accurately say, in plain text, that your product has Claude Code preinstalled or that it runs Claude Code. But you can't use the Claude Code or Anthropic names or logos as part of your own product, feature, or company name, in your own logo, or in a way that suggests Anthropic built, endorses, or is partnered with your product."

### Agent SDK overview

Source: https://code.claude.com/docs/en/agent-sdk/overview

- "Unless previously approved, Anthropic does not allow third party developers to offer claude.ai login or rate limits for their products, including agents built on the Claude Agent SDK. Use the API key authentication methods described in the Quickstart instead."
- "Use of the Claude Agent SDK is governed by Anthropic's Commercial Terms of Service, including when you use it to power products and services that you make available to your own customers and end users"
- Branding: allowed forms include "\"{YourAgentName} Powered by Claude\"". Not permitted: "\"Claude Code\" or \"Claude Code Agent\"" and "Claude Code-branded ASCII art or visual elements that mimic Claude Code". Also: "Your product should maintain its own branding and not appear to be Claude Code or any Anthropic product."

### Usage Policy (AUP), effective Dec 8, 2026

Source: https://www.anthropic.com/legal/aup

- Prohibited: "Resell, proxy, or otherwise provide access to Claude through unauthorized means, including services that route requests through consumer subscriptions or misrepresent the product or client being used"

### Consumer Terms

Source: https://www.anthropic.com/legal/consumer-terms/US (effective "Oct 8, 2025")

- Automated access is prohibited: "Except when you are accessing our Services via an Anthropic API Key or where we otherwise explicitly permit it, to access the Services through automated or non-human means, whether through a bot, script, or otherwise."
- No credential sharing: "You may not share your Account login information, Anthropic API key, or Account credentials with anyone else."

### Commercial Terms (governs the Agent SDK and any product that ships Claude Code)

Source: https://www.anthropic.com/legal/commercial-terms (header: "Effective Jun 17, 2025")

- "Services under these Terms are not for consumer use."
- Resale: Section D.4 forbids customers to "resell the Services except as expressly approved by Anthropic".

### Billing: where SDK and `claude -p` usage goes

Source: https://support.claude.com/en/articles/15036540-use-the-claude-agent-sdk-with-your-claude-plan (page dated October 30, 2026)

- Update of June 15, 2026: "We've paused the previously-announced changes to Claude Agent SDK usage." Also: "For now, nothing has changed: Claude Agent SDK, `claude -p`, and third-party app usage still draw from your subscription limits."
- Update of October 7, 2026: "Nothing changes for your plan: when you're signed in with your Claude plan, the Claude Agent SDK and `claude -p` still draw from your subscription limits." Max, Ultra, and Team plans now include monthly API credits, which apply "when you run them with an API key from your linked Claude Console organization."
- Note: this is a billing article. It says how usage is metered. It does **not** permit third-party developers to offer Claude login, and the legal-and-compliance page above still forbids that. The phrase "third-party app usage" here means billing, not permission.
- Background only (secondary source, not relied on): VentureBeat (May 13, 2026) reported a planned "Agent SDK credit" for subscribers. The help article above says that change is paused. https://venturebeat.com/technology/anthropic-reinstates-openclaw-and-third-party-agent-usage-on-claude-subscriptions-with-a-catch

### Supporting mechanics in Claude Code

Source: https://code.claude.com/docs/en/authentication

- Login options include: "**Claude Pro, Max, or Ultra subscription**: log in with your claude.ai account."
- Long-lived tokens are for the user's own automation: `claude setup-token` exists "For CI pipelines, scripts, or other environments where interactive browser login isn't available". Also: "This token authenticates with your Claude subscription and requires a Pro, Max, Ultra, Team, or Enterprise plan." A LearnByBuilding app must not ask Learners for this token, because "developers may not collect, store, or intermediate Claude.ai credentials or session tokens" (legal-and-compliance page).

## 2. Age requirements

| Source | Quote |
|---|---|
| Consumer Terms (US/global version), https://www.anthropic.com/legal/consumer-terms/US | "You must be at least 18 years old or the minimum age required to consent to use the Services in your location, whichever is higher." |
| Consumer Terms (UK version, served by geolocation), https://www.anthropic.com/legal/consumer-terms | "**Minimum age.** You must be at least 18 years old to use the Services." |
| Age assurance help article, https://support.claude.com/en/articles/15171100-age-assurance-on-claude | "Claude, our consumer product, is only available to people over 18 years." / "You'll need to confirm you're 18 or over while setting up an account." / "When we detect signals that you may be under 18, we'll ask you to verify your age before you can continue using Claude." |
| Minimum age help article (Mar 16, 2026), https://support.claude.com/en/articles/13117299-minimum-age-requirement-access-restriction | "We require all users to be at least 18 years old to create and use a Claude account." The same article also covers app-store age signals: "In certain US states, new laws require app stores to verify users' ages and share that information with app developers." |
| Usage Policy, https://www.anthropic.com/legal/aup | "We define a minor or child to be any individual under the age of 18 years old, regardless of jurisdiction." / "Any specific age eligibility requirements for use of our products will be set out in our Terms of Service." |

The Consumer Terms govern Claude Code for Free, Pro, Max, and Ultra users (legal-and-compliance page, above). So a Learner using LearnByBuilding on their own subscription must be 18+, or older where local consent law requires it.

## 3. Products that serve minors (API route only)

- AUP: products serving minors, "including organizations providing minors with the ability to directly interact with products that incorporate our API(s)", must comply with the "additional guidelines outlined in our Support article" and all applicable laws. https://www.anthropic.com/legal/aup
- Guidelines (Mar 16, 2026): https://support.claude.com/en/articles/9307344-responsible-use-of-anthropic-s-models-guidelines-for-organizations-serving-minors
  - Recommended safeguards include "Age verification systems to ensure only intended users can access the product", "Content moderation and filtering to block inappropriate or harmful content", "Monitoring and reporting mechanisms to identify and address potential issues", and "Educational resources and guidance for minors on safe and responsible use of the product".
  - "It is the responsibility of organizations to comply with all applicable child safety and data privacy regulations." COPPA is named as an example.
  - "Organizations must disclose to their users that they are interacting with an AI system rather than a human."
  - Enforcement: Anthropic audits periodically. Not complying when asked can lead to account suspension or termination (paraphrase of the page).
- AI disclosure, which applies to any consumer-facing agent (AUP): "All consumer-facing chatbots or AI agents that communicate directly with external users" "must disclose to users that they are interacting with AI rather than a human." "This disclosure must be provided at a minimum at the beginning of each chat session or in the product interface." "The disclosure does not need to identify Anthropic, Claude, or the model used."
- The Commercial Terms do not mention minors (checked https://www.anthropic.com/legal/commercial-terms). The AUP and the support article supply the minors rules.

## 4. Other constraints on a public beginner-focused plugin

### Usage Policy "high-risk" areas

Source: https://www.anthropic.com/legal/aup

- "Education and credentials" is a High-risk Area. It covers "admitting, rejecting, or ranking applicants" and "grading an exam or assessment that determines admission, graduation, licensure, or certification." Those uses require "Qualified human-in-the-loop" review and "Disclosure for advice and decisions".
- A Mentor that teaches and gives formative feedback, with no credentialing, does not appear to fall in this category. That is an interpretation, not a quote. Avoid features that certify, grade for credit, or rank Learners.

### Anthropic Software Directory (only if listed there)

Listing in Anthropic's directory is optional. A plugin can also be distributed from our own GitHub marketplace, which Claude Code classifies as "**Third-party**: every other marketplace." (https://code.claude.com/docs/en/plugins/overview). If we submit to the directory:

- Submitting requires a paid plan: "Submitting requires a paid claude.ai plan. On Pro, Max, and Ultra you submit from your own account." https://code.claude.com/docs/en/plugins/publish
- "every plugin in the directory also has to follow the Anthropic Software Directory Policy" https://claude.com/docs/plugins/pre-submission-checklist
- Required: a README of at least 40 words and a LICENSE file ("**License missing**" blocks submission). Names may not use reserved words such as `claude` or `anthropic` as the whole name, and nothing may present the plugin as official. Same checklist page.
- Software Directory Policy (dated October 27, 2026), https://support.claude.com/en/articles/13145358-anthropic-software-directory-policy:
  - "Software must not violate or facilitate violation of our Usage Policy"
  - "Software must not evade or enable users to circumvent Claude's safety guardrails"
  - "Software must only collect data from the user's context that is necessary to perform their function."
  - "Software must not collect extraneous conversation data, even for logging purposes."
  - Software "must not persistently store or use conversation content to build user profiles". This matters for any Learner-progress tracking: keep it local and minimal, and disclose it. Whether local progress files count as "user profiles" is unclear (see open questions).
  - A privacy policy link is required for software that "collects user data or connects to a remote service".
  - Instructional software (Skills) "must not contain hidden, obfuscated, or encoded instructions".
  - Advertising or sponsored content is unsupported (Section 4C).
  - The policy says nothing specific about minors.
- Software Directory Terms (Mar 16, 2026), https://support.claude.com/en/articles/13145338-anthropic-software-directory-terms: Anthropic may "remove or refuse to display any Software or its content from some or all Directories at any time for any reason." There is no rule about minors and no requirement that developers be 18+ or a business.

## 5. Implications for distribution (plugin now, standalone later)

**Plugin now: compliant, with an adult audience.**
- Model: the Learner installs Claude Code, signs in through Anthropic's flow with their own Pro/Max/Ultra (or Free, where Claude Code allows it), then installs the LearnByBuilding plugin. All usage stays within that Learner's own "ordinary, individual usage". The plugin never touches credentials.
- The plugin is MIT, local, and handles no credentials, so it is not "offering Claude.ai login" and not intermediating usage.
- The audience must be 18+. The README and onboarding should say "Learners must be 18+ (Claude account requirement)". Do not market to children or teens.
- Do not ship hooks or scripts that read `CLAUDE_CODE_OAUTH_TOKEN` or `.credentials.json`, or that call `claude -p` in a way that proxies the Learner's subscription to any remote service.
- Branding: do not call the product "Claude Code …" and do not imply Anthropic endorsement.

**Standalone app later: two compliant paths.**
1. *API-key app (Agent SDK or Client SDK).* The Learner brings their own Console API key (bring-your-own-key), or we pay for usage. If we pay, we are reselling under the Commercial Terms, which is our own usage, not resale of theirs. A Claude.ai login button is not allowed without prior approval from Anthropic. This is the only path that could lawfully serve under-18 Learners, and it requires the minors guidelines: age verification, moderation, COPPA and other law, and AI disclosure.
2. *A wrapper that ships the unmodified Claude Code binary.* The Learner signs in with their own subscription through Anthropic's flow. This requires accepting the Commercial Terms, an unmodified binary, and all built-in auth methods left in place, and we must not pay for or intermediate their usage. Learners are still bound by the Consumer Terms, so they must be 18+.
- To ask for permission beyond this (for example claude.ai login in a custom app), the docs point to sales: "For questions about permitted authentication methods for your use case, please contact sales." (legal-and-compliance page)

## 6. Open questions and UNVERIFIED items

- **UNVERIFIED:** Whether Team, Enterprise, or education plans (for example a school-administered org) allow users under 18. No primary source found. The Commercial Terms say nothing about minors, and the age-assurance articles speak of "Claude, our consumer product".
- **UNVERIFIED:** Whether Claude Code is available on the **Free** plan. The legal page lists Free for OAuth and Consumer Terms, but the authentication page lists only "Claude Pro, Max, or Ultra subscription" for individuals. The minimum plan a Learner needs is unconfirmed.
- **Ambiguity:** The help article's line "third-party app usage still draw from your subscription limits" (June 15, 2026 update) seems to conflict with the legal page's ban on third-party apps using subscription credentials. My reading is that it describes billing for already-permitted cases, such as the unmodified Claude Code binary hosted by a platform. It does not grant permission. Anthropic has not clarified this in a primary source I found.
- **UNVERIFIED:** Whether the Commercial Terms effective date "Jun 17, 2025" is the current version. The page header showed it, and no newer version was found.
- **Version drift:** The Consumer Terms page is served by region. A UK visitor sees a UK version ("at least 18"), and `/consumer-terms/US` shows "18 or the minimum age required to consent … whichever is higher". Both are dated Oct 8, 2025.
- **Interpretation, not quoted:** Whether a Mentor plugin's local progress-tracking files count as "user profiles" under Directory Policy 1G. This only matters if we list in Anthropic's directory.
- Anthropic changed this area repeatedly in 2026 (a Feb docs change, an April third-party cutoff per press reports, a May credit announcement later paused). Re-check https://code.claude.com/docs/en/legal-and-compliance before any standalone launch.

## Sources

- https://code.claude.com/docs/en/legal-and-compliance
- https://code.claude.com/docs/en/agent-sdk/overview
- https://code.claude.com/docs/en/authentication
- https://code.claude.com/docs/en/plugins/overview
- https://code.claude.com/docs/en/plugins/publish
- https://www.anthropic.com/legal/consumer-terms and https://www.anthropic.com/legal/consumer-terms/US
- https://www.anthropic.com/legal/commercial-terms
- https://www.anthropic.com/legal/aup
- https://support.claude.com/en/articles/15036540-use-the-claude-agent-sdk-with-your-claude-plan
- https://support.claude.com/en/articles/15171100-age-assurance-on-claude
- https://support.claude.com/en/articles/13117299-minimum-age-requirement-access-restriction
- https://support.claude.com/en/articles/9307344-responsible-use-of-anthropic-s-models-guidelines-for-organizations-serving-minors
- https://support.claude.com/en/articles/13145358-anthropic-software-directory-policy
- https://support.claude.com/en/articles/13145338-anthropic-software-directory-terms
- https://claude.com/docs/plugins/pre-submission-checklist
