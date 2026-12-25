import { roundTemp } from "./rules";
import type { AgeBand, QueueItem, Settings, TriageInput, Vitals } from "./types";

export const MAX_TEXT = 500;
type Num = number | null;
const num = (v: unknown): Num | undefined =>
  v === null || v === undefined || v === "" ? null : typeof v === "number" && Number.isFinite(v) ? v : undefined;

export function vitalsError(v: { tempC?: unknown; pulse?: unknown; spo2?: unknown }): string | null {
  const t = num(v.tempC), p = num(v.pulse), s = num(v.spo2);
  if (t === undefined || (t !== null && (t < 30 || t > 45))) return "Temperature must be between 30 and 45 C. Check the reading.";
  if (p === undefined || (p !== null && (p < 20 || p > 250))) return "Pulse must be between 20 and 250. Check the reading.";
  if (s === undefined || (s !== null && (s < 0 || s > 100))) return "SpO2 must be between 0 and 100 percent. Check the reading.";
  return null;
}
export function textError(t: unknown): string | null {
  if (typeof t !== "string" || !t.trim()) return "Describe the symptoms or the reason for the visit.";
  if (t.length > MAX_TEXT) return `Keep the description under ${MAX_TEXT} characters.`;
  return null;
}
const AGES = ["0-4", "5-17", "18-64", "65+"];

export function parseTriageInput(b: unknown): { input: TriageInput } | { error: string } {
  if (!b || typeof b !== "object") return { error: "Send a JSON object." };
  const o = b as Record<string, unknown>;
  const e = textError(o.symptomText);
  if (e) return { error: e };
  if (!AGES.includes(o.ageBand as string)) return { error: "Choose an age band." };
  const v = (o.vitals && typeof o.vitals === "object" ? o.vitals : {}) as Record<string, unknown>;
  const ve = vitalsError(v);
  if (ve) return { error: ve };
  const t = num(v.tempC)!;
  const vitals: Vitals = { tempC: t === null ? null : roundTemp(t), pulse: num(v.pulse)!, spo2: num(v.spo2)! };
  return { input: { symptomText: (o.symptomText as string).trim(), ageBand: o.ageBand as AgeBand, vitals } };
}
export function parseQueue(b: unknown): QueueItem[] | null {
  if (b === undefined) return [];
  if (!Array.isArray(b) || b.length > 300) return null;
  const ok = b.every((q) => q && typeof q.visitId === "string" && q.visitId.length < 40 && [1, 2, 3, 4].includes(q.level)
    && Number.isFinite(q.arrivedAt) && Array.isArray(q.heldBehind) && q.heldBehind.length <= 3 && q.heldBehind.every((h: unknown) => typeof h === "string"));
  return ok ? b.map((q) => ({ visitId: q.visitId, level: q.level, arrivedAt: q.arrivedAt, heldBehind: q.heldBehind })) : null;
}
export function parseSettings(b: unknown): Settings | null {
  const s = (b ?? { activeDoctors: 2, consultMinutes: 8, aiOn: true }) as Settings;
  if (!Number.isInteger(s.activeDoctors) || s.activeDoctors < 0 || s.activeDoctors > 3) return null;
  if (!Number.isInteger(s.consultMinutes) || s.consultMinutes < 1 || s.consultMinutes > 60) return null;
  return { activeDoctors: s.activeDoctors, consultMinutes: s.consultMinutes, aiOn: s.aiOn !== false };
}
