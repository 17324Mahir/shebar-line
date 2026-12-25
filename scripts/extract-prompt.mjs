// Copies the build prompt (first user message only) out of the Claude Code session file into PROMPT.md.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const dir = path.join(os.homedir(), ".claude/projects", process.cwd().replace(/[^a-zA-Z0-9]/g, "-"));
const file = fs.readdirSync(dir).filter((f) => f.endsWith(".jsonl"))
  .map((f) => path.join(dir, f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
for (const line of fs.readFileSync(file, "utf8").split("\n").filter(Boolean)) {
  const entry = JSON.parse(line);
  if (entry.type !== "user" || entry.isMeta) continue;
  const c = entry.message.content;
  let text = typeof c === "string" ? c : c.filter((p) => p.type === "text").map((p) => p.text).join("\n");
  if (!text.includes("ROLE AND GOAL")) continue;
  text = text.replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, "").replace(/<\/?pasted_content[^>]*>/g, "").trim();
  fs.writeFileSync("PROMPT.md", text + "\n");
  console.log("PROMPT.md written,", text.length, "characters");
  break;
}
