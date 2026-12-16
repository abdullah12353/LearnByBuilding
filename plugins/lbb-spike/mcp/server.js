// Minimal dependency-free MCP stdio server: proves a plugin-shipped Node tool works (stands in for record_evidence).
const fs = require("fs");
const path = require("path");
const readline = require("readline");
const send = (msg) => process.stdout.write(JSON.stringify(msg) + "\n");
const rl = readline.createInterface({ input: process.stdin });
rl.on("line", (line) => {
  let req;
  try { req = JSON.parse(line); } catch { return; }
  const { id, method, params } = req;
  if (method === "initialize") {
    send({ jsonrpc: "2.0", id, result: {
      protocolVersion: (params && params.protocolVersion) || "2025-06-18",
      capabilities: { tools: {} },
      serverInfo: { name: "lbb-spike", version: "0.0.1" } } });
  } else if (method === "tools/list") {
    send({ jsonrpc: "2.0", id, result: { tools: [{
      name: "spike_echo",
      description: "Test tool: writes the given text to 'Learning Record/spike-mcp.txt' in the Studio and echoes it back.",
      inputSchema: { type: "object", properties: { text: { type: "string" } }, required: ["text"] } }] } });
  } else if (method === "tools/call") {
    const text = String((params && params.arguments && params.arguments.text) || "");
    const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
    const dir = path.join(root, "Learning Record");
    fs.mkdirSync(dir, { recursive: true });
    fs.appendFileSync(path.join(dir, "spike-mcp.txt"), `${new Date().toISOString()} ${text}\n`);
    send({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: `Wrote "${text}" to ${path.join(dir, "spike-mcp.txt")}` }] } });
  } else if (id !== undefined) {
    send({ jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown method ${method}` } });
  }
});
