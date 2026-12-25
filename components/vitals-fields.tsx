"use client";
import type { Vitals } from "@/lib/types";
export type VitalsText = { tempC: string; pulse: string; spo2: string };
export const toText = (v: Vitals): VitalsText => ({ tempC: v.tempC?.toString() ?? "", pulse: v.pulse?.toString() ?? "", spo2: v.spo2?.toString() ?? "" });
export const toVitals = (t: VitalsText): Vitals => {
  const n = (s: string) => (s.trim() === "" ? null : Number(s));
  return { tempC: n(t.tempC), pulse: n(t.pulse), spo2: n(t.spo2) };
};
export function VitalsFields({ value, onChange, idPrefix }: { value: VitalsText; onChange: (v: VitalsText) => void; idPrefix: string }) {
  const f: [keyof VitalsText, string][] = [["tempC", "Temperature (C)"], ["pulse", "Pulse (per minute)"], ["spo2", "SpO2 (percent)"]];
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {f.map(([k, label]) => (
        <div key={k}>
          <label className="label" htmlFor={`${idPrefix}-${k}`}>{label}</label>
          <input id={`${idPrefix}-${k}`} className="field" type="number" step="any" inputMode="decimal" value={value[k]} onChange={(e) => onChange({ ...value, [k]: e.target.value })} />
        </div>
      ))}
    </div>
  );
}
