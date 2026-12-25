import type { Metadata } from "next";
import Link from "next/link";
import { CLAIMS } from "@/lib/claims";
import { RESULTS } from "@/lib/results";
export const metadata: Metadata = { title: "Features | Shebar Line" };
export default function Page() {
  const r = RESULTS.claims;
  return (
    <>
      <h1>Features you can check yourself</h1>
      <p className="mt-2 max-w-2xl text-muted">Each one helps a nurse find the urgent patient sooner or shows a patient a fair place. {r ? `Last tested ${r.ranAt} on ${r.target}.` : "Test results are added after the first full test run."}</p>
      <ol className="mt-6 divide-y divide-line rounded-xl border border-line bg-white">
        {CLAIMS.map((c) => {
          const status = r?.status[c.id] ?? "Not built";
          return (
            <li key={c.id} className="grid gap-x-6 gap-y-2 p-5 md:grid-cols-[14rem_1fr_auto]">
              <div><h2 className="text-lg">{c.id}. {c.name}</h2><p className="mt-1 text-sm">{c.links.map((l) => <Link key={l} className="link mr-3" href={l}>{l}</Link>)}</p></div>
              <dl className="grid grid-cols-[3rem_1fr] gap-y-1"><dt className="text-muted">Do</dt><dd>{c.do}</dd><dt className="text-muted">See</dt><dd>{c.see}</dd></dl>
              <p className={`font-semibold ${status === "Working" ? "text-accent" : "text-danger"}`}>{status}</p>
            </li>);
        })}
      </ol>
      <p className="mt-5 text-muted">Triage suggestions on this site come from the rule engine today, because the AI model is not switched on for this account yet. Each suggestion shows its source.</p>
      <p className="mt-2 text-muted">Start from fresh sample data at any time with Reset demo at the top of the product pages.</p>
    </>
  );
}
