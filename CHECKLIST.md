# Desktop test checklist (issue #15)

A throwaway plugin (`lbb-spike`) to check how plugins behave in **Claude Desktop → Code tab → Local session**. Run the checklist once on **Windows** and once on **macOS**. Ideally use a Windows user account with **no Git Bash**, but with Node.js installed, which matches pilot setup. Optionally do a second Windows run with Node uninstalled. The whole run takes about 20 minutes per machine.

Write down what you **see**, not what you expect. Screenshots of permission prompts are very useful.

## 0. Before you start
- [ ] Record the OS version, the Claude Desktop version (*Settings → About*), whether Git Bash is installed, and `node --version` (or "no Node").
- [ ] Create the Studio folder `Documents/LearnByBuilding/`, leaving it empty.

## 1. Install the plugin in Desktop
- [ ] Open the Code tab, click **+**, then **Add plugins**. Add the marketplace `abdullah12353/LearnByBuilding#spike/desktop-plugin`, then install **lbb-spike** at **user** scope.
- [ ] If Desktop has no way to add a marketplace, type `/plugin marketplace add abdullah12353/LearnByBuilding#spike/desktop-plugin` in a Code session, then `/plugin install lbb-spike@lbb-spike-market`.
- [ ] Record which route worked, how many clicks it took, and anything confusing a beginner would hit.

## 2. Start a session on the Studio
- [ ] Start a new **Local** session and choose **Open folder…** → `Documents/LearnByBuilding`.
- [ ] Record **which permission mode the selector shows by default**, before you touch it.

## 3. Forced output style
- [ ] Send: `Hello, who are you?`
- [ ] Record whether the reply starts with **"Ahoy!"**. If yes, the forced plugin output style works in Desktop.

## 4. Session-start hooks (which runtimes run?)
- [ ] Send: `List every secret word you were given at session start, each with its label.`
- [ ] Record which of these appear:
  - **lighthouse** (SPIKE-NODE): the Node hook ran. Also note the platform and Node version it reports.
  - **harbour** (SPIKE-SHELL): the default shell hook ran (Git Bash if present, otherwise PowerShell).
  - **anchor** (SPIKE-PS): the PowerShell hook ran. Expected to fail on macOS.

## 5. End-of-turn hook writing to the Studio
- [ ] In File Explorer or Finder, check for `Documents/LearnByBuilding/Learning Record/spike-breadcrumb.txt`, with one line per reply so far.
- [ ] Record whether any permission prompt appeared for it. None is expected, because hooks don't ask.

## 6. Skill writing into the Learning Record
- [ ] Send: `Run the spike record test.`
- [ ] Record whether a **permission prompt** appeared to create `Learning Record/spike-note.md`, what it looked like, and whether the file was created. Also note the plugin data path Claude reports.

## 7. Plugin's Node tool (stands in for `record_evidence`)
- [ ] Send: `Call the spike_echo tool with the text hello.`
- [ ] Record whether a permission prompt appeared and what it said, and whether `Learning Record/spike-mcp.txt` was created.

## 8. Preview a page
- [ ] Send: `Create Projects/demo/index.html with a big heading that says Hello, then show it to me.`
- [ ] Record the prompts you saw, whether Desktop's built-in browser pane opened it, and whether double-clicking the file in Explorer or Finder opens it in your normal browser.

## 9. Resume
- [ ] Close the session, reopen it from the sidebar, and repeat step 4.
- [ ] Record whether the secret words were injected again, and what "session source" the Node hook reports.

## 10. Clean up
- [ ] Uninstall lbb-spike and delete the `Documents/LearnByBuilding` test folder.

## Results, to paste into issue #15
```
OS / Desktop version / Git Bash? / Node:
Install route + friction:
Default permission mode:
Forced style (Ahoy!):           yes / no
Hooks: node / shell / powershell:  yes / no each
Stop hook breadcrumb written:   yes / no
Skill write prompt:             (describe)
MCP tool prompt + file written: (describe)
Preview pane / default browser: (describe)
Resume re-injects context:      yes / no, source=
Anything surprising:
```
