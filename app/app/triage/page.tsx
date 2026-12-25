"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { aliasOf, useClinic } from "@/lib/store";
import { DoctorBanner, TriagePanel } from "@/components/triage-panel";
import { LevelBadge, Loading, minutesSince } from "@/components/ui";

export default function Page() {
  const { state, now, places } = useClinic();
  const [picked, setPicked] = useState<string | null>(null);
  const [approved, setApproved] = useState<string | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => setPicked(new URLSearchParams(window.location.search).get("visit")), []);
  if (!state) return <Loading />;
  const list = state.visits.filter((v) => v.status === "awaiting").sort((a, b) => a.arrivedAt - b.arrivedAt);
  const selected = list.find((v) => v.id === picked);
  const urgent = list.filter((v) => state.triage[v.id]?.level === 1 && v.id !== selected?.id);
  const done = approved && state.triage[approved]?.approvedBy ? state.triage[approved] : null;
  const place = places.find((p) => p.visitId === approved);
  const pick = (id: string) => {
    setPicked(id); setApproved(null);
    if (window.innerWidth < 1024) requestAnimationFrame(() => panel.current?.scrollIntoView({ block: "start" }));
  };
  return (
    <>
      <h1>Triage</h1>
      <p className="mt-2 text-muted">Choose a patient, then ask for a suggested level. A nurse approves every level.</p>
      {urgent.length > 0 && <div className="mt-4 space-y-2">{urgent.map((v) => <DoctorBanner key={v.id} alias={aliasOf(state, v.id)} />)}</div>}
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.6fr]">
        <section aria-label="Awaiting triage">
          <h2 className="mb-3">Awaiting triage ({list.length})</h2>
          {list.length === 0 ? <p className="rounded-xl border border-dashed border-line p-5 text-muted">Everyone has a level. <Link className="link" href="/app/intake">Add a patient</Link> to see them here.</p> : (
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
              {list.map((v) => (
                <li key={v.id}>
                  <button aria-pressed={v.id === selected?.id} onClick={() => pick(v.id)} className="block w-full px-4 py-3 text-left hover:bg-accent-soft focus-visible:-outline-offset-3 aria-pressed:bg-accent-soft">
                    <span className="flex items-center gap-2 font-medium">{aliasOf(state, v.id)}{state.triage[v.id] && <LevelBadge level={state.triage[v.id].level} />}
                      <span className="ml-auto text-sm font-normal text-muted">{minutesSince(v.arrivedAt, now)} min</span></span>
                    <span className="mt-0.5 block truncate text-sm text-muted">{v.symptomText}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <div ref={panel} className="scroll-mt-4">
          {done && approved ? (
            <section role="status" className="rounded-xl border-2 border-accent bg-white p-5">
              <h2>Approved by Nurse</h2>
              <p className="mt-2 flex flex-wrap items-center gap-2">{aliasOf(state, approved)} <LevelBadge level={done.level} /> {place && <span>is number {place.place} in the live queue.</span>}</p>
              <Link className="btn mt-4" href="/app/queue">Open live queue</Link>
            </section>
          ) : selected ? <TriagePanel key={selected.id} visitId={selected.id} onApproved={setApproved} />
            : <p className="rounded-xl border border-dashed border-line p-5 text-muted">Choose a patient from the list to start.</p>}
        </div>
      </div>
    </>
  );
}
