"use client";
import Link from "next/link";
import { useState } from "react";
import { aliasOf, useClinic } from "@/lib/store";
import { AGE_BANDS, LEVELS, RULE_BY_ID, vitalsMissing } from "@/lib/rules";
import { vitalsError } from "@/lib/validate";
import type { Level, TriageResponse } from "@/lib/types";
import { LevelBadge, RoleNotice, useCan } from "./ui";
import { toText, toVitals, VitalsFields } from "./vitals-fields";

export function DoctorBanner({ alias }: { alias: string }) {
  return <p role="alert" className="rounded-xl bg-danger p-4 text-lg font-semibold text-white">Call the doctor now. {alias} has a suggested Level 1.</p>;
}

export function TriagePanel({ visitId, onApproved }: { visitId: string; onApproved: (visitId: string) => void }) {
  const { state, suggest, approve, setVitals } = useClinic();
  const canApprove = useCan("Approver");
  const visit = state!.visits.find((v) => v.id === visitId)!;
  const patient = state!.patients.find((p) => p.id === visit.patientId)!;
  const vitals = state!.vitals[visitId];
  const t = state!.triage[visitId];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState<{ note?: string; preview?: TriageResponse["preview"] }>({});
  const [vt, setVt] = useState(toText(vitals));
  const missing = vitalsMissing(vitals);
  const alias = aliasOf(state!, visitId);

  const run = async () => {
    setBusy(true); setError(""); setInfo({});
    const r = await suggest(visitId);
    setBusy(false); setError(r.error ?? ""); setInfo(r);
  };
  const decide = (level: Level) => { const e = approve(visitId, level); if (e) setError(e); else onApproved(visitId); };
  const saveVitals = () => {
    const v = toVitals(vt), e = vitalsError(v);
    setError(e ?? "");
    if (!e) { setVitals(visitId, v); setInfo({}); }
  };

  return (
    <section aria-label={`Triage for ${alias}`} className="card space-y-5">
      {t?.level === 1 && <DoctorBanner alias={alias} />}
      <div>
        <h2>{alias}, serial {visit.serial}</h2>
        <p className="mt-1 text-muted">Age {AGE_BANDS.find((a) => a.value === patient.ageBand)!.label.toLowerCase()}</p>
        <blockquote className="mt-3 border-l-4 border-line pl-4 text-lg">{visit.symptomText}</blockquote>
        {missing ? (
          <details className="mt-3 rounded-lg border border-line p-3" open>
            <summary className="font-medium">Vitals needed</summary>
            <div className="mt-3 space-y-3">
              <VitalsFields idPrefix="triage" value={vt} onChange={setVt} />
              <button className="btn2" onClick={saveVitals}>Save vitals</button>
            </div>
          </details>
        ) : <p className="mt-3">Temperature {vitals.tempC} C, pulse {vitals.pulse}, SpO2 {vitals.spo2}%</p>}
      </div>
      <button className={t ? "btn2" : "btn"} onClick={run} disabled={busy}>{busy ? "Checking the rules…" : t ? "Suggest again" : "Suggest level"}</button>
      {error && <p role="alert" className="rounded-lg bg-danger-soft p-3 text-danger">{error}</p>}
      {t && !busy && (
        <div data-testid="suggestion" className="space-y-3 border-t border-line pt-5">
          <p className="flex flex-wrap items-center gap-2">
            <LevelBadge level={t.level} />
            <span className="font-semibold">{t.level ? LEVELS[t.level].name : "No matching rule"}</span>
            {t.vitalsNeeded && <span className="tag">Vitals needed</span>}
          </p>
          <p data-testid="reason">{t.reason}</p>
          {t.ruleIds.length > 0 && <ul className="text-sm">{t.ruleIds.map((id) => <li key={id}><strong>{id}</strong> {RULE_BY_ID.get(id)?.when}, Level {RULE_BY_ID.get(id)?.level}</li>)}</ul>}
          <dl className="flex flex-wrap gap-x-8 gap-y-1 text-sm">
            <div className="flex gap-2"><dt className="text-muted">Source</dt><dd data-testid="source" className="font-medium">{t.source}</dd></div>
            <div className="flex gap-2"><dt className="text-muted">Confidence</dt><dd className="font-medium">{Math.round(t.confidence * 100)}%</dd></div>
            {info.preview && <div className="flex gap-2"><dt className="text-muted">Place if approved</dt><dd className="font-medium">{info.preview.place}, {info.preview.waitMinutes === null ? "paused" : `about ${info.preview.waitMinutes} min`}</dd></div>}
          </dl>
          {info.note && <p className="text-sm text-muted">{info.note}</p>}
          <p className="text-sm text-muted">AI can be wrong. A person must approve every level.</p>
          {t.level && <button className="btn w-full sm:w-auto" disabled={!canApprove} onClick={() => decide(t.level!)}>Approve Level {t.level}</button>}
        </div>
      )}
      <fieldset disabled={!canApprove} className="border-t border-line pt-4">
        <legend className="sr-only">Choose your own level</legend>
        <p className="mb-2 font-medium">{t ? "Or choose a different level" : "Or choose a level yourself"}</p>
        <div className="flex flex-wrap gap-2">
          {([1, 2, 3, 4] as Level[]).filter((l) => l !== t?.level).map((l) => (
            <button key={l} className="btn2" disabled={!canApprove || (l === 4 && missing)} onClick={() => decide(l)}>Set Level {l}</button>
          ))}
        </div>
        {missing && <p className="mt-2 text-sm text-muted">Level 4 is not available until all vitals are recorded.</p>}
      </fieldset>
      <RoleNotice need="Approver" action="approve or set a level" />
      <p className="text-sm">See <Link className="link" href="/docs">all sample rules and limits</Link>.</p>
    </section>
  );
}
