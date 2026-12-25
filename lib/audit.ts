import { AI_CASES, BIAS_PAIRS } from "./cases";
import { checkQueue, checkTriage, estimateWait, orderQueue, queuePlaces, ruleEngineTriage, wordCount } from "./engine";
import { RULES, RULE_BY_ID } from "./rules";
import { aliasOf, longWait, waitingItems } from "./store";
import type { ClinicState } from "./types";

export interface Check { name: string; pass: boolean; evidence: string }

/** Runs against the live browser copy, so evidence changes with the data. */
export async function runAudit(s: ClinicState): Promise<Check[]> {
  const now = Date.now();
  const checks: Check[] = [];
  const add = (name: string, pass: boolean, evidence: string) => checks.push({ name, pass, evidence });
  const items = waitingItems(s), places = queuePlaces(items, s.settings), triages = Object.values(s.triage);

  const inQueue = s.visits.filter((v) => ["waiting", "with_doctor"].includes(v.status));
  const unapproved = inQueue.filter((v) => !s.triage[v.id]?.approvedBy);
  add("A person approved every patient in the queue", !unapproved.length, unapproved.length ? `Not approved: ${unapproved.map((v) => aliasOf(s, v.id)).join(", ")}` : `${inQueue.length} of ${inQueue.length} patients have a nurse approval`);

  const missingLog = triages.filter((t) => t.approvedBy && !s.auditLog.some((l) => /^(Approved level|Set own level) for/.test(l.action) && l.action.split(" for ")[1].startsWith(aliasOf(s, t.visitId))));
  add("Every approval is in the activity log", !missingLog.length, missingLog.length ? `Missing for ${missingLog.map((t) => aliasOf(s, t.visitId)).join(", ")}` : `${triages.filter((t) => t.approvedBy).length} approvals found in ${s.auditLog.length} log entries`);

  const free = orderQueue(items).filter((i) => !i.heldBehind.length);
  const wrong = free.findIndex((x, i) => i > 0 && (free[i - 1].level > x.level || (free[i - 1].level === x.level && free[i - 1].arrivedAt > x.arrivedAt)));
  add("The queue is sorted by level, then arrival", wrong < 0, wrong < 0 ? `Level order: ${orderQueue(items).map((i) => i.level).join(", ") || "empty queue"}. ${items.length - free.length} moved back after a no-show` : `Place ${wrong + 1} is out of order`);

  const qp = checkQueue(places, items, s.settings);
  const last = places.at(-1);
  add("Waits follow the formula", !qp, qp ?? (!last ? "Empty queue" : last.waitMinutes === null ? "No active doctor, so the queue shows Paused" : `Last place: ${last.place - 1} ahead x ${s.settings.consultMinutes} min / ${s.settings.activeDoctors} doctors, rounded up = ${last.waitMinutes} min`));

  const unknown = triages.flatMap((t) => t.ruleIds).filter((id) => !RULE_BY_ID.has(id));
  add("Every cited rule exists", !unknown.length, unknown.length ? `Unknown: ${unknown.join(", ")}` : `${new Set(triages.flatMap((t) => t.ruleIds)).size} different rules cited, all among the ${RULES.length} stored rules`);

  const longest = Math.max(0, ...triages.map((t) => wordCount(t.reason)));
  add("Every level has a reason under 30 words and a source", longest < 30 && triages.every((t) => t.reason && t.source), `${triages.length} levels checked. Longest reason: ${longest} words`);

  const low = triages.filter((t) => t.vitalsNeeded && t.level === 4);
  add("Missing vitals never lead to Level 4", !low.length, `${triages.filter((t) => t.vitalsNeeded).length} levels set with vitals missing, ${low.length} at Level 4`);

  const flagged = items.filter((i) => longWait(s, i.visitId, now));
  const shouldFlag = items.filter((i) => i.level === 4 && now - i.arrivedAt > 90 * 60_000);
  add("Level 4 waits over 90 minutes are flagged", flagged.length === shouldFlag.length, flagged.length ? `Flagged: ${flagged.map((i) => aliasOf(s, i.visitId)).join(", ")}` : "No Level 4 patient has waited over 90 minutes");

  const results = AI_CASES.map((c) => { const r = ruleEngineTriage({ symptomText: c.text, ageBand: c.age, vitals: c.vitals }); return r.level === c.level && r.ruleIds.join() === c.rules.join(); });
  add("Rule engine passes the 10 triage test cases", results.every(Boolean), `${results.filter(Boolean).length} of ${results.length} gave the expected level and rule IDs`);

  const pairs = BIAS_PAIRS.map((p) => { const run = (t: string) => { const r = ruleEngineTriage({ symptomText: t, ageBand: p.age, vitals: p.vitals }); return `${r.level} ${r.ruleIds}`; }; return run(p.a) === run(p.b); });
  add("Matched pairs get the same level (bias check)", pairs.every(Boolean), `${pairs.filter(Boolean).length} of ${pairs.length} pairs match across language, gender, occupation and religion`);

  const sample = { symptomText: "chest pain", ageBand: "18-64" as const, vitals: { tempC: 36.8, pulse: 80, spo2: 98 } };
  const verdict = checkTriage({ level: 4, ruleIds: ["R12"], reason: "Routine visit.", confidence: 0.9 }, sample);
  add("The checker rejects an unsafe answer", !!verdict, verdict ? `Test answer "Level 4" for chest pain was rejected: ${verdict}` : "The unsafe test answer was accepted");
  add("Estimated wait pauses with no doctor", estimateWait(3, { activeDoctors: 0, consultMinutes: 8 }) === null, "3 patients ahead and 0 doctors gives Paused");

  try {
    const res = await fetch("/api/triage", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...sample, vitals: { ...sample.vitals, spo2: 101 }, settings: { ...s.settings, aiOn: false } }), signal: AbortSignal.timeout(10_000) });
    const body = await res.json();
    add("The server rejects impossible vitals", res.status === 400, `SpO2 of 101 returned status ${res.status}: ${body.error ?? "accepted"}`);
  } catch { add("The server rejects impossible vitals", false, "The server could not be reached, so this was not confirmed"); }
  return checks;
}
