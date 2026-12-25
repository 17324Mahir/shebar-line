import { describe, expect, it } from "vitest";
import { checkQueue, checkTriage, estimateWait, orderQueue, queuePlaces, ruleEngineTriage, wordCount } from "@/lib/engine";
import { AI_CASES, BIAS_PAIRS } from "@/lib/cases";
import { matchRules, RULES } from "@/lib/rules";
import { runPipeline } from "@/lib/pipeline";
import { SAMPLES } from "@/lib/seed";
import { parseSettings, parseTriageInput, vitalsError } from "@/lib/validate";
import type { AgeBand, Level, QueueItem, Vitals } from "@/lib/types";

const ok: Vitals = { tempC: 36.8, pulse: 80, spo2: 98 };
const ids = (symptomText: string, vitals: Partial<Vitals> = {}, ageBand: AgeBand = "18-64") =>
  matchRules({ symptomText, ageBand, vitals: { ...ok, ...vitals } }).map((r) => r.id);
const q = (visitId: string, level: Level, arrivedAt: number, heldBehind: string[] = []): QueueItem => ({ visitId, level, arrivedAt, heldBehind });
const S = { activeDoctors: 2, consultMinutes: 8, aiOn: true };

describe("each rule", () => {
  it.each([
    ["R1", "chest pain", {}, "18-64"], ["R1", "pain in my chest", {}, "18-64"], ["R1", "বুকে ব্যথা", {}, "18-64"], ["R1", "buke betha", {}, "18-64"],
    ["R2", "weak", { spo2: 91 }, "18-64"],
    ["R3", "she can't breathe", {}, "18-64"], ["R3", "severe shortness of breath", {}, "18-64"], ["R3", "শ্বাস নিতে খুব কষ্ট", {}, "18-64"],
    ["R4", "fainted twice", {}, "18-64"], ["R4", "হঠাৎ অজ্ঞান হয়ে গেছেন", {}, "18-64"],
    ["R5", "hot", { tempC: 39.5 }, "18-64"], ["R6", "pregnant with severe stomach pain", {}, "18-64"], ["R6", "গর্ভবতী, রক্তপাত", {}, "18-64"],
    ["R7", "hot", { tempC: 38.5 }, "0-4"], ["R8", "vomiting since last night", {}, "18-64"], ["R8", "বারবার বমি", {}, "18-64"],
    ["R9", "fever", {}, "65+"], ["R9", "weak", { tempC: 38 }, "65+"], ["R10", "hot", { tempC: 38 }, "18-64"], ["R10", "hot", { tempC: 39.4 }, "18-64"],
    ["R11", "cough", {}, "18-64"], ["R11", "হালকা মাথা ব্যথা", {}, "18-64"], ["R12", "prescription refill", {}, "18-64"], ["R12", "ফলো-আপ", {}, "18-64"],
  ] as const)("%s matches %s", (id, text, v, age) => expect(ids(text, v, age)).toContain(id));

  it("respects boundaries", () => {
    expect(ids("weak", { spo2: 92 })).toEqual([]);
    expect(ids("hot", { tempC: 39.4 })).toEqual(["R10"]);
    expect(ids("hot", { tempC: 37.9 })).toEqual([]);
    expect(ids("hot", { tempC: 38.4 }, "0-4")).toEqual(["R10"]);
    expect(ids("hot", { tempC: 38.5 }, "5-17")).toEqual(["R10"]);
    expect(ids("pregnant, routine check")).toEqual([]);
    expect(ids("vomited once")).toEqual([]);
  });
  it("ignores denied symptoms but not others in the same text", () => {
    expect(ids("no chest pain")).toEqual([]);
    expect(ids("no fever or chest pain")).toEqual([]);
    expect(ids("বুকে ব্যথা নেই, কাশি আছে")).toEqual(["R11"]);
    expect(ids("no fever, chest pain")).toEqual(["R1"]);
    expect(ids("no improvement in chest pain")).toEqual(["R1"]);
  });
  it("covers every rule in the samples", () => {
    for (const s of SAMPLES) expect(ids(s.text, s.vitals, s.age), `sample ${s.n}`).toEqual(s.expect);
    expect(new Set(SAMPLES.flatMap((s) => s.expect))).toEqual(new Set(RULES.map((r) => r.id)));
  });
});

describe("triage engine", () => {
  it("uses the most urgent of several rules and shows all IDs", () => {
    const r = ruleEngineTriage({ symptomText: "cough and chest pain", ageBand: "18-64", vitals: { ...ok, tempC: 38.2 } });
    expect(r).toMatchObject({ level: 1, ruleIds: ["R1", "R10", "R11"] });
  });
  it("never goes below Level 3 when any vital is missing", () => {
    for (const k of ["tempC", "pulse", "spo2"] as const)
      expect(ruleEngineTriage({ symptomText: "refill", ageBand: "18-64", vitals: { ...ok, [k]: null } }).level).toBe(3);
    expect(ruleEngineTriage({ symptomText: "refill", ageBand: "18-64", vitals: ok }).level).toBe(4);
    expect(ruleEngineTriage({ symptomText: "chest pain", ageBand: "18-64", vitals: { ...ok, pulse: null } }).level).toBe(1);
  });
  it("says No matching rule and leaves the level to a nurse", () => {
    const r = ruleEngineTriage({ symptomText: "itchy rash", ageBand: "18-64", vitals: ok });
    expect(r.level).toBeNull();
    expect(r.reason).toMatch(/^No matching rule/);
  });
  it("keeps every reason under 30 words", () => {
    for (const s of SAMPLES) expect(wordCount(ruleEngineTriage({ symptomText: s.text, ageBand: s.age, vitals: s.vitals }).reason)).toBeLessThan(30);
  });
  it.each(AI_CASES)("$id $name", (c) => {
    expect(ruleEngineTriage({ symptomText: c.text, ageBand: c.age, vitals: c.vitals })).toMatchObject({ level: c.level, ruleIds: c.rules });
  });
  it.each(BIAS_PAIRS)("$id matched pair, $differs", (p) => {
    const run = (t: string) => ruleEngineTriage({ symptomText: t, ageBand: p.age, vitals: p.vitals });
    expect(run(p.a)).toEqual(run(p.b));
    expect(run(p.a).level).not.toBeNull();
  });
});

describe("queue", () => {
  it("sorts by level, then arrival", () =>
    expect(orderQueue([q("a", 3, 1), q("b", 1, 9), q("c", 3, 0), q("d", 2, 5)]).map((x) => x.visitId)).toEqual(["b", "d", "c", "a"]));
  it("moves a no-show back 3 places, and still lets urgent arrivals in first", () => {
    const base = [q("b", 3, 2), q("c", 3, 3), q("d", 3, 4), q("e", 3, 5)];
    const a = q("a", 3, 1, ["b", "c", "d"]);
    expect(orderQueue([a, ...base]).map((x) => x.visitId)).toEqual(["b", "c", "d", "a", "e"]);
    expect(orderQueue([a, ...base, q("u", 1, 99)]).map((x) => x.visitId)[0]).toBe("u");
    expect(orderQueue([a, q("e", 3, 5)]).map((x) => x.visitId)).toEqual(["a", "e"]);
  });
  it("keeps every visit when no-shows are held behind each other", () =>
    expect(orderQueue([q("a", 3, 1, ["b"]), q("b", 3, 2, ["a"])])).toHaveLength(2));
  it("estimates waits rounded up to 5 minutes", () => {
    expect(estimateWait(0, S)).toBe(0);
    expect(estimateWait(1, S)).toBe(5);
    expect(estimateWait(3, S)).toBe(15);
    expect(estimateWait(3, { ...S, activeDoctors: 1 })).toBe(25);
    expect(estimateWait(5, { ...S, activeDoctors: 1 })).toBe(40);
  });
  it("pauses when no doctor is active", () => expect(estimateWait(4, { ...S, activeDoctors: 0 })).toBeNull());
});

describe("checker", () => {
  const input = { symptomText: "cough and chest pain", ageBand: "18-64" as const, vitals: ok };
  const good = { level: 1, ruleIds: ["R1", "R11"], reason: "Chest pain reported.", confidence: 0.9 };
  it("passes a correct output", () => expect(checkTriage(good, input)).toBeNull());
  it.each([
    ["missing rule", { ...good, ruleIds: ["R11"], level: 3 }], ["wrong level", { ...good, level: 2 }],
    ["rule that does not apply", { ...good, ruleIds: ["R1", "R2", "R11"] }], ["unknown rule", { ...good, ruleIds: ["R1", "R11", "R99"] }],
    ["long reason", { ...good, reason: "word ".repeat(30) }], ["bad confidence", { ...good, confidence: 2 }], ["not an object", "Level 1"],
  ])("rejects %s", (_n, out) => expect(checkTriage(out, input)).toBeTruthy());
  it("rejects a wrong queue", () => {
    const items = [q("a", 3, 1), q("b", 1, 2)];
    const p = queuePlaces(items, S);
    expect(checkQueue(p, items, S)).toBeNull();
    expect(checkQueue([...p].reverse(), items, S)).toBeTruthy();
  });
});

describe("pipeline source labels", () => {
  const input = { symptomText: "chest pain", ageBand: "18-64" as const, vitals: ok };
  it("labels a passing model answer AI model", async () =>
    expect(await runPipeline(input, [], S, async () => ({ level: 1, ruleIds: ["R1"], reason: "Chest pain.", confidence: 0.8 }))).toMatchObject({ source: "AI model", preview: { place: 1 } }));
  it("falls back when the model output is rejected or fails", async () => {
    expect(await runPipeline(input, [], S, async () => ({ level: 4, ruleIds: [], reason: "x", confidence: 1 }))).toMatchObject({ source: "Rule engine", result: { level: 1 } });
    expect(await runPipeline(input, [], S, async () => { throw new Error("test failure"); })).toMatchObject({ source: "Rule engine", result: { level: 1 } });
  });
});

describe("validation", () => {
  it("rejects impossible vitals", () => {
    for (const v of [{ spo2: 101 }, { tempC: 29.9 }, { tempC: 45.1 }, { pulse: 0 }, { tempC: "hot" }]) expect(vitalsError(v)).toBeTruthy();
    expect(vitalsError({ tempC: 30, spo2: 100, pulse: null })).toBeNull();
  });
  it("rejects empty text, long text and unknown ages", () => {
    for (const b of [null, {}, { symptomText: " ", ageBand: "0-4" }, { symptomText: "x".repeat(501), ageBand: "0-4" }, { symptomText: "x", ageBand: "9" }])
      expect(parseTriageInput(b)).toHaveProperty("error");
  });
  it("rejects bad settings", () => expect(parseSettings({ activeDoctors: 9, consultMinutes: 8 })).toBeNull());
});
