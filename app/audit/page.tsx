"use client";
import { useState } from "react";
import { useClinic } from "@/lib/store";
import { runAudit, type Check } from "@/lib/audit";
import { Loading } from "@/components/ui";
import { TestResults } from "@/components/test-results";
import { download } from "@/lib/download";

const time = (t: number) => new Date(t).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" });

export default function Page() {
  const { state, logAudit } = useClinic();
  const [report, setReport] = useState<{ at: number; checks: Check[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [all, setAll] = useState(false);
  if (!state) return <Loading />;
  const run = async () => {
    setBusy(true);
    const checks = await runAudit(state);
    setReport({ at: Date.now(), checks }); setBusy(false);
    logAudit(`${checks.filter((c) => c.pass).length} of ${checks.length} checks passed`);
  };
  const rows = all ? state.auditLog : state.auditLog.slice(0, 15);
  const passed = report?.checks.filter((c) => c.pass).length ?? 0;
  return (
    <>
      <div className="flex flex-wrap items-end gap-4">
        <div className="mr-auto"><h1>Audit</h1><p className="mt-2 text-muted">Who did what, when, and under which rule. The log covers this browser only.</p></div>
        <button className="btn w-full sm:w-auto" disabled={busy} onClick={run}>{busy ? "Running checks…" : "Run audit"}</button>
      </div>
      <section aria-live="polite" aria-label="Audit report" className="mt-6">
        {report && (
          <div className="card" data-testid="audit-report">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="mr-auto">{passed} of {report.checks.length} checks passed</h2>
              <button className="btn2 text-sm" onClick={() => download("shebar-line-audit.json", { ranAt: new Date(report.at).toISOString(), data: "synthetic", ...report })}>Download report</button>
            </div>
            <p className="text-sm text-muted">Run at {time(report.at)}</p>
            <ul className="mt-3 divide-y divide-line">{report.checks.map((c) => (
              <li key={c.name} className="grid grid-cols-[3.5rem_1fr] gap-x-3 py-3">
                <strong className={c.pass ? "text-accent" : "text-danger"}>{c.pass ? "Pass" : "Fail"}</strong>
                <div><p className="font-medium">{c.name}</p><p className="break-words text-sm text-muted">{c.evidence}</p></div>
              </li>))}</ul>
          </div>
        )}
      </section>
      <section className="mt-8" aria-label="Activity log">
        <h2 className="mb-3">Activity log ({state.auditLog.length})</h2>
        {rows.length === 0 ? <p className="rounded-xl border border-dashed border-line p-5 text-muted">No activity yet. Actions in the app and admin pages appear here.</p> : (
          <div className="overflow-x-auto rounded-xl border border-line bg-white" tabIndex={0} role="region" aria-label="Activity log table">
            <table className="tbl min-w-[44rem]"><thead><tr><th>Time</th><th>Role</th><th>Action</th><th>Rule ID</th><th>Result</th></tr></thead>
              <tbody>{rows.map((l) => <tr key={l.id} data-testid="log-row"><td className="whitespace-nowrap">{time(l.at)}</td><td>{l.role}</td><td>{l.action}</td><td>{l.ruleId || "None"}</td><td>{l.result}</td></tr>)}</tbody></table>
          </div>
        )}
        {state.auditLog.length > 15 && <button className="btn2 mt-3 text-sm" onClick={() => setAll(!all)}>{all ? "Show the latest 15" : `Show all ${state.auditLog.length}`}</button>}
      </section>
      <TestResults />
    </>
  );
}
