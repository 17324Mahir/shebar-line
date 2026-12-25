import Link from "next/link";
const line = [
  { p: "Patient 05", l: 1, w: "Next", t: "Arrived 12 min ago, low oxygen" },
  { p: "Patient 08", l: 2, w: "5 min", t: "Arrived 38 min ago, high fever" },
  { p: "Patient 12", l: 3, w: "10 min", t: "Arrived 58 min ago, fever" },
  { p: "Patient 03", l: 4, w: "15 min", t: "Arrived 96 min ago, follow-up" },
];
export default function Page() {
  return (
    <>
      <section className="grid items-center gap-10 py-6 lg:grid-cols-[1.1fr_1fr] lg:py-12">
        <div>
          <h1 className="text-4xl sm:text-5xl">The most urgent patient is never lost in the line.</h1>
          <p className="mt-5 max-w-xl text-lg text-muted">Shebar Line helps a clinic nurse sort arriving patients by urgency, and shows each patient a fair place in the queue, in Bangla or English.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link className="btn text-lg" href="/demo-user">Try the user demo</Link>
            <Link className="btn2 text-lg" href="/demo-admin">Try the admin demo</Link>
          </div>
          <p className="mt-4 text-sm text-muted">No login. Synthetic patients only. Sample rules, not clinical guidance.</p>
        </div>
        <figure className="card">
          <ol className="divide-y divide-line">
            {line.map((r, i) => (
              <li key={r.p} className="flex items-center gap-4 py-3">
                <span className="w-6 text-2xl font-semibold text-accent-dark">{i + 1}</span>
                <span className="flex-1"><span className="font-medium">{r.p}</span><span className="block text-sm text-muted">{r.t}</span></span>
                <span className="text-right text-sm"><span className={`block font-semibold ${r.l === 1 ? "text-danger" : ""}`}>Level {r.l}</span>{r.w}</span>
              </li>))}
          </ol>
          <figcaption className="mt-3 text-sm text-muted">Example with synthetic data: the last to arrive is seen first, because the need is greatest.</figcaption>
        </figure>
      </section>
      <div className="grid gap-8 border-t border-line pt-10 md:grid-cols-3">
        <section><h2>Who it is for</h2><p className="mt-2">The intake nurse at a small outpatient clinic in Dhaka with 1 to 3 doctors, busiest from 5 PM to 9 PM.</p></section>
        <section><h2>The problem</h2><p className="mt-2">Patients are seen in paper-serial order. An urgent patient can sit behind routine visits, and nobody notices until late.</p></section>
        <section><h2>What changes</h2><p className="mt-2">The app reads the patient's own words and vitals, suggests a level with the rule behind it, and a nurse approves. The queue then sorts itself.</p></section>
      </div>
      <p className="mt-10 text-lg">Target: time from arrival to an approved urgency level falls from 25 minutes to 5 minutes. <Link className="link" href="/features">See the 8 features and how to check each one</Link>.</p>
    </>
  );
}
