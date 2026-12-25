import { RESULTS } from "@/lib/results";
const P = ({ ok }: { ok: boolean }) => <strong className={ok ? "text-accent" : "text-danger"}>{ok ? "Pass" : "Fail"}</strong>;
export function TestResults() {
  const { ai, builds } = RESULTS;
  return (
    <>
      <section className="mt-10" aria-label="AI test results">
        <h2>AI test results</h2>
        {!ai ? <p className="mt-2 text-muted">Not run yet for this build.</p> : (<>
          <p className="mt-1 text-sm text-muted">Recorded {ai.ranAt} against {ai.target}. Model: {ai.model}. {ai.rows.filter((r) => r.pass).length} of {ai.rows.length} cases passed. {ai.rows.filter((r) => r.source === "AI model").length} were answered by the AI model, the rest by the rule engine.</p>
          <div className="mt-3 overflow-x-auto rounded-xl border border-line bg-white" tabIndex={0} role="region" aria-label="AI test table"><table className="tbl min-w-[44rem]">
            <thead><tr><th>Case</th><th>Expected</th><th>Result</th><th>Source</th><th>Time</th><th>Check</th></tr></thead>
            <tbody>{ai.rows.map((r) => <tr key={r.id}><td>{r.id}. {r.name}</td><td>{r.expected}</td><td>{r.got}</td><td>{r.source}</td><td>{(r.ms / 1000).toFixed(1)} s</td><td><P ok={r.pass} /></td></tr>)}</tbody></table></div>
          <h3 className="mt-6">Bias check</h3>
          <p className="text-sm text-muted">Each pair differs in one thing that no rule uses. Both must get the same level and rules.</p>
          <div className="mt-3 overflow-x-auto rounded-xl border border-line bg-white" tabIndex={0} role="region" aria-label="Bias check table"><table className="tbl min-w-[36rem]">
            <thead><tr><th>Pair</th><th>First</th><th>Second</th><th>Check</th></tr></thead>
            <tbody>{ai.bias.map((r) => <tr key={r.id}><td>{r.id}. {r.differs}</td><td>{r.a}</td><td>{r.b}</td><td><P ok={r.pass} /></td></tr>)}</tbody></table></div>
        </>)}
      </section>
      <section className="mt-10" aria-label="Build test results">
        <h2>Build test results</h2>
        {builds.length === 0 ? <p className="mt-2 text-muted">Not run yet for this build.</p> : (
          <div className="mt-3 overflow-x-auto rounded-xl border border-line bg-white" tabIndex={0} role="region" aria-label="Build test table"><table className="tbl min-w-[36rem]"><thead><tr><th>Test</th><th>Result</th><th>Time (Dhaka)</th></tr></thead>
            <tbody>{builds.map((b) => <tr key={b.name}><td>{b.name}</td><td>{b.result}</td><td className="whitespace-nowrap">{b.at}</td></tr>)}</tbody></table></div>
        )}
      </section>
    </>
  );
}
