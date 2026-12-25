"use client";
import Link from "next/link";
import { useState } from "react";
import { useClinic } from "@/lib/store";
import { AGE_BANDS, vitalsMissing } from "@/lib/rules";
import { SAMPLES } from "@/lib/seed";
import { MAX_TEXT, textError, vitalsError } from "@/lib/validate";
import type { AgeBand, Language } from "@/lib/types";
import { Loading } from "@/components/ui";
import { toText, toVitals, VitalsFields } from "@/components/vitals-fields";

const EMPTY = { text: "", age: "18-64" as AgeBand, language: "bn" as Language, vitals: { tempC: "", pulse: "", spo2: "" } };

export default function Page() {
  const { state, addPatient } = useClinic();
  const [sample, setSample] = useState("");
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [added, setAdded] = useState<{ serial: number; alias: string; id: string; vitalsNeeded: boolean } | null>(null);
  if (!state) return <Loading />;
  const choose = (n: string) => {
    setSample(n); setError(""); setAdded(null);
    const s = SAMPLES.find((x) => String(x.n) === n);
    setForm(s ? { text: s.text, age: s.age, language: s.lang, vitals: toText(s.vitals) } : EMPTY);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const vitals = toVitals(form.vitals);
    const problem = textError(form.text) ?? vitalsError(vitals);
    setError(problem ?? "");
    if (problem) return setAdded(null);
    setAdded({ ...addPatient({ text: form.text.trim(), age: form.age, language: form.language, vitals }), vitalsNeeded: vitalsMissing(vitals) });
    setForm(EMPTY); setSample("");
  };
  return (
    <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
      <form onSubmit={submit} noValidate className="space-y-5">
        <h1>Patient intake</h1>
        <div>
          <label className="label" htmlFor="sample">Sample patient (optional)</label>
          <select id="sample" className="field" value={sample} onChange={(e) => choose(e.target.value)}>
            <option value="">None, fill in the form</option>
            {SAMPLES.map((s) => <option key={s.n} value={s.n}>Sample patient {s.n}: {s.shows}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="symptoms">Symptoms or reason for visit</label>
          <textarea id="symptoms" className="field" rows={3} maxLength={MAX_TEXT} value={form.text} aria-describedby="symptoms-help" onChange={(e) => setForm({ ...form, text: e.target.value })} />
          <p id="symptoms-help" className="mt-1 text-sm text-muted">In the patient's words, in Bangla, English or a mix. Do not type a real name or phone number.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="age">Age band</label>
            <select id="age" className="field" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value as AgeBand })}>
              {AGE_BANDS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="lang">Language</label>
            <select id="lang" className="field" value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value as Language })}>
              <option value="bn">Bangla</option><option value="en">English</option><option value="mixed">Mixed</option>
            </select>
          </div>
        </div>
        <fieldset>
          <legend className="mb-2 font-semibold">Vitals</legend>
          <VitalsFields idPrefix="intake" value={form.vitals} onChange={(vitals) => setForm({ ...form, vitals })} />
          <p className="mt-1 text-sm text-muted">Leave a box empty if it is not measured yet. The patient is then marked "Vitals needed".</p>
        </fieldset>
        {error && <p role="alert" className="rounded-lg bg-danger-soft p-3 text-danger">{error}</p>}
        <button className="btn w-full sm:w-auto" type="submit">Add to queue</button>
      </form>
      <section aria-live="polite" aria-label="Result">
        {added ? (
          <div className="rounded-xl border-2 border-accent bg-white p-5">
            <p className="text-muted">{added.alias}</p>
            <p className="mt-1 text-4xl font-semibold">Serial {added.serial}</p>
            <p className="mt-3 flex flex-wrap gap-2"><span className="tag">Awaiting triage</span>{added.vitalsNeeded && <span className="tag">Vitals needed</span>}</p>
            <Link className="btn mt-5 w-full" href={`/app/triage?visit=${added.id}`}>Go to triage</Link>
          </div>
        ) : <p className="rounded-xl border border-dashed border-line p-5 text-muted">The new serial number appears here after you add a patient.</p>}
      </section>
    </div>
  );
}
