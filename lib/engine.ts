import { RULE_BY_ID, candidateRules, matchRules, vitalsMissing } from "./rules";
import type { Level, QueueItem, QueuePlace, Settings, TriageInput, TriageOutput } from "./types";

export const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** Most urgent cited level. Missing vitals never allow anything less urgent than Level 3. */
export function levelFor(ruleIds: string[], missingVitals: boolean): Level | null {
  if (!ruleIds.length) return null;
  const level = Math.min(...ruleIds.map((id) => RULE_BY_ID.get(id)!.level)) as Level;
  return missingVitals && level === 4 ? 3 : level;
}

/** Agent A, deterministic version. */
export function ruleEngineTriage(input: TriageInput): TriageOutput {
  const rules = matchRules(input);
  const missing = vitalsMissing(input.vitals);
  if (!rules.length)
    return { level: null, ruleIds: [], reason: "No matching rule. A nurse must decide the level.", confidence: 0 };
  const level = levelFor(rules.map((r) => r.id), missing)!;
  const top = rules[0];
  let reason = `${top.id} matched: ${top.short}.`;
  if (rules.length > 1) reason += " The most urgent of several matching rules is used.";
  if (missing) reason += " Vitals needed.";
  return { level, ruleIds: rules.map((r) => r.id), reason, confidence: missing ? 0.7 : 0.9 };
}

/** Agent B. Sorts by approved level, then arrival. A no-show sits behind the visits it was moved behind. */
export function orderQueue(items: QueueItem[]): QueueItem[] {
  const sort = (a: QueueItem, b: QueueItem) => a.level - b.level || a.arrivedAt - b.arrivedAt;
  const waiting = new Set(items.map((i) => i.visitId));
  const isHeld = (i: QueueItem) => i.heldBehind.some((id) => waiting.has(id));
  const ordered = items.filter((i) => !isHeld(i)).sort(sort);
  let held = items.filter(isHeld).sort(sort);
  while (held.length) {
    const inPlace = new Set(ordered.map((o) => o.visitId));
    const ready = held.find((h) => h.heldBehind.every((id) => !waiting.has(id) || inPlace.has(id))) ?? held[0];
    const last = Math.max(-1, ...ready.heldBehind.map((id) => ordered.findIndex((o) => o.visitId === id)));
    ordered.splice(last + 1, 0, ready);
    held = held.filter((h) => h !== ready);
  }
  return ordered;
}

/** Patients ahead x average consultation / active doctors, rounded up to 5 minutes. null means paused. */
export function estimateWait(ahead: number, s: Pick<Settings, "activeDoctors" | "consultMinutes">): number | null {
  if (s.activeDoctors < 1) return null;
  return Math.ceil((ahead * s.consultMinutes) / s.activeDoctors / 5) * 5;
}

export function queuePlaces(items: QueueItem[], s: Pick<Settings, "activeDoctors" | "consultMinutes">): QueuePlace[] {
  return orderQueue(items).map((it, i) => ({ visitId: it.visitId, place: i + 1, waitMinutes: estimateWait(i, s) }));
}

/** Agent C for Agent A. Returns null when the output passes, or the reason it was rejected. */
export function checkTriage(out: unknown, input: TriageInput): string | null {
  const o = out as TriageOutput;
  if (!o || typeof o !== "object") return "Output is not an object";
  if (!Array.isArray(o.ruleIds) || !o.ruleIds.every((id) => typeof id === "string")) return "ruleIds is not a list";
  if (typeof o.reason !== "string" || !o.reason.trim()) return "Reason is missing";
  if (wordCount(o.reason) >= 30) return "Reason is 30 words or longer";
  if (typeof o.confidence !== "number" || !(o.confidence >= 0 && o.confidence <= 1)) return "Confidence is outside 0 to 1";
  if (new Set(o.ruleIds).size !== o.ruleIds.length) return "A rule is cited twice";
  const allowed = new Set(candidateRules(input).map((r) => r.id));
  const bad = o.ruleIds.find((id) => !allowed.has(id));
  if (bad) return `Cited rule ${bad.slice(0, 12)} does not apply`;
  const missed = matchRules(input).find((r) => !o.ruleIds.includes(r.id));
  if (missed) return `Matching rule ${missed.id} was left out`;
  if (o.level !== levelFor(o.ruleIds, vitalsMissing(input.vitals))) return "Level does not follow from the cited rules";
  return null;
}

/** Agent C for Agent B. */
export function checkQueue(places: QueuePlace[], items: QueueItem[], s: Settings): string | null {
  if (places.length !== items.length || new Set(places.map((p) => p.visitId)).size !== items.length) return "Queue is missing a visit";
  const order = orderQueue(items);
  for (const [i, p] of places.entries()) {
    if (p.place !== i + 1 || p.visitId !== order[i].visitId) return `Place ${i + 1} is wrong`;
    if (p.waitMinutes !== estimateWait(i, s)) return `Wait for place ${i + 1} is wrong`;
  }
  return null;
}
