import type { PageContent, Section } from "@/lib/content";
import { DataActions } from "./data-actions";

function SystemDiagram() {
  const Box = ({ t, d, strong }: { t: string; d: string; strong?: boolean }) => <div className={`rounded-lg border p-3 ${strong ? "border-accent bg-accent-soft" : "border-line bg-white"}`}><p className="font-semibold">{t}</p><p className="text-sm text-muted">{d}</p></div>;
  const Arrow = ({ label }: { label: string }) => <p className="py-2 text-center text-sm text-muted"><span aria-hidden className="mr-2 text-accent">↓</span>{label}</p>;
  return (
    <figure className="max-w-3xl">
      <div className="rounded-xl border border-line p-4"><p className="mb-3 text-sm font-medium text-muted">Browser</p>
        <div className="grid gap-3 sm:grid-cols-3"><Box t="App, Admin and Audit" d="Pages for staff and patients" /><Box t="Local storage" d="Patients, queue, settings, log" /><Box t="Rule engine copy" d="Used if the server is unreachable" /></div></div>
      <Arrow label="Symptoms, vitals and queue over HTTPS" />
      <div className="rounded-xl border border-line p-4"><p className="mb-3 text-sm font-medium text-muted">Server route on Vercel, in this order</p>
        <ol className="grid gap-3 sm:grid-cols-5">{[["1. Validate", "Reject bad input"], ["2. Retrieve", "Find stored rules"], ["3. Agent A", "Suggest a level"], ["4. Agent B", "Place and wait"], ["5. Agent C", "Pass or reject"]].map(([t, d]) => <li key={t}><Box t={t} d={d} strong={t.includes("Agent")} /></li>)}</ol>
        <p className="mt-3 text-sm text-muted">Agent A calls a small model through Vercel AI Gateway. If that fails or is rejected, the rule engine answers.</p></div>
      <Arrow label="Level, rule IDs, reason, confidence and source" />
      <Box strong t="Nurse" d="Approves or changes the level. Only then does the patient enter the live queue." />
      <figcaption className="sr-only">The browser sends data to one server route, which validates, retrieves rules, runs three agents and returns a suggestion for a nurse to approve.</figcaption>
    </figure>
  );
}

function Block({ s }: { s: Section }) {
  return (
    <section className="border-t border-line pt-6">
      <h2>{s.heading}</h2>
      {s.note && <p className="mt-2 font-medium text-accent-dark">{s.note}</p>}
      {s.diagram && <div className="mt-4"><SystemDiagram /></div>}
      {s.table && (
        <div className="mt-3 overflow-x-auto rounded-xl border border-line bg-white" tabIndex={0} role="region" aria-label={`${s.heading} table`}>
          <table className={`tbl ${s.table.head.length > 2 ? "min-w-[38rem]" : ""}`}><thead><tr>{s.table.head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
            <tbody>{s.table.rows.map((r) => <tr key={r.join()}>{r.map((c, i) => <td key={i} className={i === 0 ? "font-medium" : ""}>{c}</td>)}</tr>)}</tbody></table>
        </div>
      )}
      <div className="max-w-2xl">
        {s.text?.map((t) => <p key={t} className="mt-3">{t}</p>)}
        {s.list && <ul className="mt-3 list-disc space-y-1.5 pl-5">{s.list.map((t) => <li key={t}>{t}</li>)}</ul>}
        {s.steps && <ol className="mt-3 list-decimal space-y-1.5 pl-5">{s.steps.map((t) => <li key={t}>{t}</li>)}</ol>}
      </div>
      {s.actions === "data" && <DataActions />}
    </section>
  );
}

export function ContentPage({ content }: { content: PageContent }) {
  return (
    <article>
      <h1>{content.title}</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">{content.intro}</p>
      <div className="mt-8 space-y-8">{content.sections.map((s) => <Block key={s.heading} s={s} />)}</div>
    </article>
  );
}
