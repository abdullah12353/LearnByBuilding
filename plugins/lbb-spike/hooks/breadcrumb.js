// Stop: proves a Node hook can write into the Studio's Learning Record folder after every turn.
const fs = require("fs");
const path = require("path");
let input = "";
process.stdin.on("data", (d) => (input += d));
process.stdin.on("end", () => {
  let cwd = process.cwd();
  try { cwd = JSON.parse(input).cwd || cwd; } catch {}
  const root = process.env.CLAUDE_PROJECT_DIR || cwd;
  const dir = path.join(root, "Learning Record");
  fs.mkdirSync(dir, { recursive: true });
  fs.appendFileSync(path.join(dir, "spike-breadcrumb.txt"), `turn ended ${new Date().toISOString()} (${process.platform})\n`);
});
