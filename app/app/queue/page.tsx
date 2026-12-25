"use client";
import Link from "next/link";
import { useState } from "react";
import { aliasOf, longWait, useClinic } from "@/lib/store";
import { DoctorBanner } from "@/components/triage-panel";
import { LevelBadge, Loading, minutesSince } from "@/components/ui";

export default function Page() {
  const { state, now, places, callNext, finish, notPresent, retriage } = useClinic();
  const [msg, setMsg] = useState("");
  if (!state) return <Loading />;
  const { activeDoctors } = state.settings;
  const withDoctor = state.visits.filter((v) => v.status === "with_doctor");
  const awaiting = state.visits.filter((v) => v.status === "awaiting");
  const paused = activeDoctors === 0;
  const full = withDoctor.length >= activeDoctors;
  const why = paused ? "Paused. No doctor is active. Change this in Admin." : !places.length ? "No approved patients are waiting." : full ? `${activeDoctors === 1 ? "The doctor is" : `All ${activeDoctors} doctors are`} busy. Finish a visit to call the next patient.` : "";
  return (
    <>
      <div className="flex flex-wrap items-end gap-4">
        <div className="mr-auto"><h1>Live queue</h1>
          <p className="mt-2 text-muted">Sorted by approved level, then arrival time. {activeDoctors} active {activeDoctors === 1 ? "doctor" : "doctors"}.</p></div>
        <button className="btn w-full sm:w-auto" disabled={!!why} aria-describedby="call-why" onClick={() => { const a = callNext(); if (a) setMsg(`${a} is now with the doctor.`); }}>Call next</button>
      </div>
      <p id="call-why" className="mt-2 text-sm text-muted">{why}</p>
      <p role="status" className="mt-2 font-medium text-accent-dark empty:hidden">{msg}</p>
      {awaiting.filter((v) => state.triage[v.id]?.level === 1).map((v) => <div key={v.id} className="mt-3"><DoctorBanner alias={aliasOf(state, v.id)} /></div>)}
      <section className="mt-6" aria-label="With doctor">
        <h2 className="mb-3">With doctors now</h2>
        {withDoctor.length === 0 ? <p className="text-muted">No patient is with a doctor.</p> : (
          <ul className="space-y-2">{withDoctor.map((v) => (
            <li key={v.id} data-testid="with-doctor" className="card flex flex-wrap items-center gap-3 !py-3">
              <span className="font-semibold">{aliasOf(state, v.id)}</span><LevelBadge level={state.triage[v.id].level} /><span className="tag">With doctor</span>
              <span className="flex flex-wrap gap-2 sm:ml-auto">
                <button className="btn2 text-sm" aria-label={`Finish visit for ${aliasOf(state, v.id)}`} onClick={() => { finish(v.id); setMsg(`${aliasOf(state, v.id)} is done.`); }}>Finish visit</button>
                <button className="btn2 text-sm" aria-label={`${aliasOf(state, v.id)} not present, call ${v.missedCalls + 1} of 2`} onClick={() => setMsg(notPresent(v.id))}>Not present (call {v.missedCalls + 1} of 2)</button>
              </span>
            </li>))}</ul>
        )}
      </section>
      <section className="mt-8" aria-label="Waiting">
        <h2 className="mb-3">Waiting ({places.length})</h2>
        {places.length === 0 ? <p className="rounded-xl border border-dashed border-line p-5 text-muted">No approved patients are waiting. <Link className="link" href="/app/triage">Go to triage</Link>.</p> : (
          <ol className="divide-y divide-line rounded-xl border border-line bg-white">
            {places.map((p) => {
              const v = state.visits.find((x) => x.id === p.visitId)!, t = state.triage[p.visitId];
              return (
                <li key={p.visitId} data-testid="queue-row" data-level={t.level} className="grid grid-cols-[2.5rem_1fr_auto] items-center gap-x-3 px-4 py-3 sm:grid-cols-[2.5rem_14rem_1fr_auto_auto]">
                  <span className="text-2xl font-semibold tabular-nums text-accent-dark">{p.place}</span>
                  <span className="flex flex-wrap items-center gap-2"><span className="font-medium">{aliasOf(state, v.id)}</span><LevelBadge level={t.level} /></span>
                  <span className="order-last col-span-3 mt-1 text-sm text-muted sm:order-none sm:col-span-1 sm:mt-0">
                    Serial {v.serial}, arrived {minutesSince(v.arrivedAt, now)} min ago{t.ruleIds.length ? `, ${t.ruleIds.join(" and ")}` : ""}. Approved by {t.approvedBy}.
                    {longWait(state, v.id, now) && <strong className="block text-danger">Waiting over 90 minutes. Review this patient.</strong>}
                    {t.vitalsNeeded && <strong className="block text-ink">Vitals needed</strong>}
                    {v.noShows > 0 && <span className="block">Missed one turn, moved back 3 places</span>}
                  </span>
                  <span data-testid="wait" className="text-right font-medium tabular-nums">{p.waitMinutes === null ? "Paused" : p.waitMinutes === 0 ? "Next" : `${p.waitMinutes} min`}</span>
                  <button className="link order-last col-span-3 min-h-11 justify-self-start text-sm sm:order-none sm:col-span-1" aria-label={`Return ${aliasOf(state, v.id)} to triage`} onClick={() => { retriage(v.id); setMsg(`${aliasOf(state, v.id)} is back in triage.`); }}>Triage again</button>
                </li>);
            })}
          </ol>
        )}
        {awaiting.length > 0 && <p className="mt-4">{awaiting.length} more {awaiting.length === 1 ? "patient has" : "patients have"} no approved level yet. <Link className="link" href="/app/triage">Go to triage</Link>.</p>}
      </section>
    </>
  );
}
