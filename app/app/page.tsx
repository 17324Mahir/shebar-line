"use client";
import Link from "next/link";
import { useClinic, longWait, waitingItems } from "@/lib/store";
import { Loading } from "@/components/ui";

export default function Page() {
  const { state, now, places } = useClinic();
  if (!state) return <Loading />;
  const awaiting = state.visits.filter((v) => v.status === "awaiting").length;
  const flagged = waitingItems(state).filter((q) => longWait(state, q.visitId, now)).length;
  const items = [
    { href: "/app/triage", title: "Triage", stat: `${awaiting} awaiting a level`, text: "Suggest a level, check the reason, approve it." },
    { href: "/app/queue", title: "Live queue", stat: `${places.length} waiting${flagged ? `, ${flagged} to review` : ""}`, text: "Call the most urgent patient next." },
    { href: "/app/intake", title: "Intake", stat: "Add an arrival", text: "Record symptoms and vitals, and give a serial." },
    { href: "/app/status", title: "Patient view", stat: "English and বাংলা", text: "Show a patient their place and wait." },
  ];
  return (
    <>
      <h1>This evening at the clinic</h1>
      <p className="mt-2 text-muted">Active doctors: {state.settings.activeDoctors}. {state.settings.activeDoctors ? `Average consultation: ${state.settings.consultMinutes} minutes.` : "The queue is paused."}</p>
      <ul className="mt-6 divide-y divide-line rounded-xl border border-line bg-white">
        {items.map((i) => (
          <li key={i.href}>
            <Link href={i.href} className="flex flex-wrap items-baseline gap-x-6 gap-y-1 px-5 py-4 hover:bg-accent-soft">
              <span className="w-32 text-lg font-semibold text-accent-dark">{i.title}</span>
              <span className="font-medium sm:w-56">{i.stat}</span>
              <span className="basis-full text-muted sm:basis-auto">{i.text}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6">Also here: <Link className="link" href="/admin">Admin settings</Link> and the <Link className="link" href="/audit">audit trail</Link>.</p>
    </>
  );
}
