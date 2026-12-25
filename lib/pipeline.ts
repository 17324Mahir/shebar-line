import { checkQueue, checkTriage, queuePlaces, ruleEngineTriage } from "./engine";
import { candidateRules, vitalsMissing } from "./rules";
import type { QueueItem, QueuePlace, Settings, TriageInput, TriageOutput, TriageResponse } from "./types";

const NEW = "new-visit";

/** Agent B places the suggested visit, then Agent C checks both outputs. */
function placeAndCheck(out: unknown, input: TriageInput, queue: QueueItem[], settings: Settings): { places: QueuePlace[]; problem: string | null } {
  const level = (out as TriageOutput | null)?.level;
  const items = level === 1 || level === 2 || level === 3 || level === 4
    ? [...queue, { visitId: NEW, level, arrivedAt: Date.now(), heldBehind: [] }] : queue;
  const places = queuePlaces(items, settings);
  return { places, problem: checkTriage(out, input) ?? checkQueue(places, items, settings) };
}

/** retrieve rules > Agent A > Agent B > Agent C. `model` is absent when the AI is off or unavailable. */
export async function runPipeline(
  input: TriageInput, queue: QueueItem[], settings: Settings, model?: () => Promise<unknown>, offNote = "",
): Promise<TriageResponse> {
  const candidates = candidateRules(input).map((r) => r.id);
  const respond = (o: TriageOutput, places: QueuePlace[], source: TriageResponse["source"], note: string): TriageResponse => ({
    result: { level: o.level, ruleIds: o.ruleIds, reason: o.reason, confidence: o.confidence },
    source, note, candidates, vitalsNeeded: vitalsMissing(input.vitals), preview: places.find((p) => p.visitId === NEW) ?? null,
  });
  let note = offNote;
  if (model) {
    try {
      const out = await model();
      const { places, problem } = placeAndCheck(out, input, queue, settings);
      if (!problem) return respond(out as TriageOutput, places, "AI model", "");
      note = `The checker rejected the AI answer (${problem}), so the rule engine was used.`;
    } catch (e) {
      console.error("triage model failed:", e instanceof Error ? e.message : "unknown");
      note = "The AI model was not available, so the rule engine was used.";
    }
  }
  const out = ruleEngineTriage(input);
  const { places, problem } = placeAndCheck(out, input, queue, settings);
  if (problem) throw new Error(`Rule engine output rejected: ${problem}`);
  return respond(out, places, "Rule engine", note);
}
