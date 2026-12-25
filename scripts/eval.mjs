// Runs the 10 AI cases and the bias pairs against a deployment and records what really happened.
// Usage: node scripts/eval.mjs https://host
import fs from "node:fs";
import { AI_CASES, BIAS_PAIRS } from "../lib/cases.ts";
import { MODEL } from "../lib/ai.ts";
const base = process.argv[2];
const show = (r) => `${r.level ? `Level ${r.level}` : "No matching rule"}${r.ruleIds.length ? ` (${r.ruleIds.join(", ")})` : ""}`;
const ask = async (symptomText, ageBand, vitals) => {
  const t = Date.now();
  const res = await fetch(`${base}/api/triage`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ symptomText, ageBand, vitals }) });
  if (!res.ok) throw new Error(`status ${res.status}`);
  return { ...(await res.json()), ms: Date.now() - t };
};
const rows = await Promise.all(AI_CASES.map(async (c) => {
  const r = await ask(c.text, c.age, c.vitals);
  const pass = r.result.level === c.level && [...r.result.ruleIds].sort().join() === [...c.rules].sort().join();
  return { id: c.id, name: c.name, expected: show({ level: c.level, ruleIds: c.rules }), got: show(r.result), source: r.source, pass, ms: r.ms };
}));
const bias = await Promise.all(BIAS_PAIRS.map(async (p) => {
  const [a, b] = await Promise.all([ask(p.a, p.age, p.vitals), ask(p.b, p.age, p.vitals)]);
  return { id: p.id, differs: p.differs, a: show(a.result), b: show(b.result), pass: show(a.result) === show(b.result) };
}));
const file = new URL("../lib/results.json", import.meta.url);
const data = JSON.parse(fs.readFileSync(file, "utf8"));
const answered = rows.some((r) => r.source === "AI model");
data.ai = { ranAt: new Date().toLocaleString("en-GB", { timeZone: "Asia/Dhaka" }) + " (Dhaka)", target: base, model: answered ? MODEL : `${MODEL}, not available`, rows, bias };
fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
console.log(`cases ${rows.filter((r) => r.pass).length}/${rows.length}, bias ${bias.filter((b) => b.pass).length}/${bias.length}, AI answers ${rows.filter((r) => r.source === "AI model").length}`);
if (![...rows, ...bias].every((r) => r.pass)) process.exit(1);
