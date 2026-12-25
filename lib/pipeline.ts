import { checkQueue, checkTriage, queuePlaces, ruleEngineTriage } from "./engine";
import { candidateRules, vitalsMissing } from "./rules";
import type { QueueItem, Settings, TriageInput, TriageOutput, TriageResponse } from "./types";

const NEW = "new-visit";

/** retrieve rules > Agent A > Agent B > Agent C. `model` is absent when the AI is off or unavailable. */
export async function runPipeline(
  input: TriageInput, queue: QueueItem[], settings: Settings, model?: () => Promise<unknown>, offNote = "",
): Promise<TriageResponse> {
  const candidates = candidateRules(input).map((r) => r.id);
  let result: TriageOutput = ruleEngineTriage(input);
  let source: TriageResponse["source"] = "Rule engine";
  let note = offNote;
  if (model) {
    try {
      const out = await model();
      const problem = checkTriage(out, input);
      if (problem) note = `The checker rejected the AI answer (${problem}), so the rule engine was used.`;
      else {
        const o = out as TriageOutput;
        result = { level: o.level, ruleIds: o.ruleIds, reason: o.reason, confidence: o.confidence };
        source = "AI model";
      }
    } catch (e) {
      console.error("triage model failed:", e instanceof Error ? e.message : "unknown");
      note = "The AI model was not available, so the rule engine was used.";
    }
  }
  if (source === "Rule engine") {
    const problem = checkTriage(result, input);
    if (problem) throw new Error(`Rule engine output rejected: ${problem}`);
  }
  const items = result.level === null ? queue : [...queue, { visitId: NEW, level: result.level, arrivedAt: Date.now(), heldBehind: [] }];
  const places = queuePlaces(items, settings);
  const queueProblem = checkQueue(places, items, settings);
  if (queueProblem) throw new Error(`Queue output rejected: ${queueProblem}`);
  return {
    result, source, note, candidates, vitalsNeeded: vitalsMissing(input.vitals),
    preview: places.find((p) => p.visitId === NEW) ?? null,
  };
}
