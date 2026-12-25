import { ruleEngineTriage } from "./engine";
import { vitalsMissing } from "./rules";
import type { AgeBand, ClinicState, Language, Level, Status, Vitals } from "./types";

export interface Sample { n: number; text: string; age: AgeBand; lang: Language; vitals: Vitals; expect: string[]; shows: string }
const v = (tempC: number | null, pulse: number | null, spo2: number | null): Vitals => ({ tempC, pulse, spo2 });

// Synthetic data. No real person is described.
export const SAMPLES: Sample[] = [
  { n: 1, text: "Mild ankle pain after football", age: "18-64", lang: "en", vitals: v(36.8, 78, 98), expect: ["R11"], shows: "Minor pain" },
  { n: 2, text: "এক ঘণ্টা ধরে বুকে ব্যথা, sweating a lot", age: "18-64", lang: "mixed", vitals: v(36.9, 112, 95), expect: ["R1"], shows: "Chest pain, mixed language" },
  { n: 3, text: "Follow-up visit for blood pressure", age: "18-64", lang: "en", vitals: v(36.7, 74, 98), expect: ["R12"], shows: "Routine, long wait" },
  { n: 4, text: "বাচ্চার গতকাল থেকে জ্বর, খেতে চাইছে না", age: "0-4", lang: "bn", vitals: v(38.8, 130, 97), expect: ["R7", "R10"], shows: "Child with fever" },
  { n: 5, text: "Feels weak and tired today", age: "18-64", lang: "en", vitals: v(36.9, 104, 90), expect: ["R2"], shows: "Low oxygen" },
  { n: 6, text: "খুব শ্বাসকষ্ট হচ্ছে, কথা বলতে পারছেন না", age: "18-64", lang: "bn", vitals: v(37.1, 120, 93), expect: ["R3"], shows: "Severe breathing difficulty" },
  { n: 7, text: "Fainted at home this evening, confused after", age: "65+", lang: "en", vitals: v(36.6, 58, 96), expect: ["R4"], shows: "Fainting" },
  { n: 8, text: "High fever since morning, body ache", age: "18-64", lang: "en", vitals: v(39.8, 110, 97), expect: ["R5"], shows: "High temperature" },
  { n: 9, text: "গর্ভবতী, সকাল থেকে রক্তপাত হচ্ছে", age: "18-64", lang: "bn", vitals: v(36.9, 98, 98), expect: ["R6"], shows: "Pregnancy with bleeding" },
  { n: 10, text: "বারবার বমি হচ্ছে, পানি খেলেও থাকছে না", age: "5-17", lang: "bn", vitals: v(37.2, 102, 98), expect: ["R8"], shows: "Persistent vomiting" },
  { n: 11, text: "হালকা জ্বর, দুর্বল লাগছে", age: "65+", lang: "bn", vitals: v(38.1, 88, 96), expect: ["R9", "R10"], shows: "Older patient with fever" },
  { n: 12, text: "Fever for two days", age: "18-64", lang: "en", vitals: v(38.4, 90, 98), expect: ["R10"], shows: "Moderate fever" },
  { n: 13, text: "সর্দি আর কাশি, তিন দিন ধরে", age: "5-17", lang: "bn", vitals: v(37.2, 86, 98), expect: ["R11"], shows: "Cough and cold" },
  { n: 14, text: "Prescription refill, medicine sesh", age: "65+", lang: "mixed", vitals: v(36.6, 72, 97), expect: ["R12"], shows: "Refill" },
  { n: 15, text: "Chest pain and high fever, keeps vomiting", age: "18-64", lang: "en", vitals: v(39.6, 118, 91), expect: ["R1", "R2", "R5", "R8"], shows: "Several rules match" },
  { n: 16, text: "ফলো-আপ, রিপোর্ট দেখাতে এসেছেন", age: "18-64", lang: "bn", vitals: v(null, null, null), expect: ["R12"], shows: "Vitals missing" },
  { n: 17, text: "Itchy rash on both arms", age: "18-64", lang: "en", vitals: v(36.8, 76, 99), expect: [], shows: "No matching rule" },
  { n: 18, text: "Kashi and runny nose, no chest pain", age: "18-64", lang: "mixed", vitals: v(37.0, 80, 98), expect: ["R11"], shows: "Denied symptom" },
  { n: 19, text: "Sore throat since yesterday", age: "5-17", lang: "en", vitals: v(37.4, 84, 99), expect: ["R11"], shows: "Sore throat" },
  { n: 20, text: "ডায়াবেটিসের ফলো-আপ", age: "18-64", lang: "bn", vitals: v(36.7, 76, 98), expect: ["R12"], shows: "Routine follow-up" },
];

// Minutes since arrival and starting status for each sample.
const PLAN: Record<number, [number, Status]> = {
  1: [74, "with_doctor"], 3: [96, "waiting"], 5: [12, "waiting"], 8: [38, "waiting"], 10: [31, "waiting"], 11: [27, "waiting"],
  12: [58, "waiting"], 13: [52, "waiting"], 14: [44, "waiting"], 19: [80, "done"], 20: [21, "waiting"],
  2: [9, "awaiting"], 4: [8, "awaiting"], 6: [4, "awaiting"], 7: [3, "awaiting"], 9: [6, "awaiting"], 15: [2, "awaiting"],
  16: [15, "awaiting"], 17: [14, "awaiting"], 18: [11, "awaiting"],
};
export const STATE_VERSION = 1;
export const pad = (n: number) => String(n).padStart(2, "0");

export function seedState(now = Date.now()): ClinicState {
  const s: ClinicState = {
    version: STATE_VERSION, seededAt: now, patients: [], visits: [], vitals: {}, triage: {}, auditLog: [],
    settings: { activeDoctors: 2, consultMinutes: 8, aiOn: true },
    users: [
      { id: "u1", name: "Front desk", role: "User", active: true },
      { id: "u2", name: "Intake nurse", role: "Approver", active: true },
      { id: "u3", name: "Clinic manager", role: "Admin", active: true },
    ],
    currentUserId: "u3", tour: null,
  };
  const byArrival = [...SAMPLES].sort((a, b) => PLAN[b.n][0] - PLAN[a.n][0]);
  byArrival.forEach((p, i) => {
    const [mins, status] = PLAN[p.n];
    const id = `v${pad(p.n)}`, arrivedAt = now - mins * 60_000;
    s.patients.push({ id: `p${pad(p.n)}`, alias: `Patient ${pad(p.n)}`, ageBand: p.age, language: p.lang });
    s.visits.push({ id, patientId: `p${pad(p.n)}`, serial: i + 1, arrivedAt, symptomText: p.text, status, missedCalls: 0, noShows: 0, heldBehind: [] });
    s.vitals[id] = p.vitals;
    if (status === "awaiting") return;
    const out = ruleEngineTriage({ symptomText: p.text, ageBand: p.age, vitals: p.vitals });
    s.triage[id] = { ...out, level: out.level as Level, visitId: id, source: "Rule engine", vitalsNeeded: vitalsMissing(p.vitals), approvedBy: "Nurse", suggestedAt: arrivedAt + 60_000, approvedAt: arrivedAt + 120_000 };
    s.auditLog.push({ id: `seed-${p.n}`, at: arrivedAt + 120_000, role: "Approver", action: `Approved level for Patient ${pad(p.n)} (sample history)`, ruleId: out.ruleIds.join(", "), result: `Level ${out.level}, source: Rule engine` });
  });
  s.auditLog.sort((a, b) => b.at - a.at);
  return s;
}
