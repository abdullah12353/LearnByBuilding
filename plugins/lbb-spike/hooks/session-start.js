// SessionStart: proves a Node hook runs and can inject context.
let input = "";
process.stdin.on("data", (d) => (input += d));
process.stdin.on("end", () => {
  let source = "unknown";
  try { source = JSON.parse(input).source || source; } catch {}
  const msg = `SPIKE-NODE: the first secret word is lighthouse (session source: ${source}, platform: ${process.platform}, node ${process.version})`;
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: msg } }));
});
