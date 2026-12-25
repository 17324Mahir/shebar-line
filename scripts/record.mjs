// Writes real Playwright outcomes into lib/results.json. A claim is "Working" only if every test naming it passed.
// Usage: node scripts/record.mjs <target> <typecheck> <build> <unit> <phone.json> <desktop.json>
import fs from "node:fs";
const [target, types, build, unit, ...files] = process.argv.slice(2);
const at = new Date().toLocaleString("en-GB", { timeZone: "Asia/Dhaka" });
const file = new URL("../lib/results.json", import.meta.url);
const data = JSON.parse(fs.readFileSync(file, "utf8"));
const tests = [];
const walk = (s, width) => { for (const x of s.specs ?? []) tests.push({ title: x.title, ok: x.ok, width }); for (const c of s.suites ?? []) walk(c, width); };
for (const f of files) for (const s of JSON.parse(fs.readFileSync(f, "utf8")).suites) walk(s, f.includes("phone") ? "375px" : "1280px");
const tally = (l) => `${l.filter((t) => t.ok).length} of ${l.length} passed`;
const status = {};
for (let i = 1; i <= 8; i++) { const l = tests.filter((t) => new RegExp(`^F[^ ]*.*\\bF${i}\\b`).test(t.title) || t.title.startsWith(`F${i} `)); status[`F${i}`] = l.length && l.every((t) => t.ok) ? "Working" : "Not built"; }
data.claims = { ranAt: `${at} (Dhaka)`, target, status };
data.builds = [
  { name: "Type check", result: types, at }, { name: "Production build", result: build, at }, { name: "Unit tests", result: unit, at },
  ...["375px", "1280px"].flatMap((w) => [
    { name: `Routes on the live site, ${w} wide`, result: tally(tests.filter((t) => t.width === w && t.title.startsWith("route "))), at },
    { name: `Features on the live site, ${w} wide`, result: tally(tests.filter((t) => t.width === w && !t.title.startsWith("route "))), at },
  ]),
];
fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
console.log(tally(tests), JSON.stringify(status));
