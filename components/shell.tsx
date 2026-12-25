"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ROUTE_GROUPS } from "@/lib/routes";
import { ClinicProvider, useClinic } from "@/lib/store";

const MAIN = ["/app/intake", "/app/triage", "/app/queue", "/app/status", "/admin", "/audit"];
const PRODUCT = (p: string) => p.startsWith("/app") || p === "/admin" || p === "/audit";

function Header() {
  const path = usePathname();
  const { state, setUser, reset } = useClinic();
  const menu = useRef<HTMLDetailsElement>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => { menu.current?.removeAttribute("open"); }, [path]);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(""), 4000); return () => clearTimeout(t); }, [msg]);
  const product = ROUTE_GROUPS[0].links.filter((l) => MAIN.includes(l.href));
  return (
    <header className="border-b border-line bg-white">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-2">
        <Link href="/" className="mr-auto text-lg font-semibold tracking-tight text-accent-dark">Shebar Line</Link>
        <nav aria-label="Product" className="hidden gap-1 lg:flex">
          {product.map((l) => (
            <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined}
              className={`rounded-md px-3 py-2 text-sm font-medium ${path === l.href ? "bg-accent-soft text-accent-dark" : "text-muted hover:text-ink"}`}>{l.label}</Link>
          ))}
        </nav>
        <details ref={menu} className="relative" onKeyDown={(e) => { if (e.key === "Escape") menu.current?.removeAttribute("open"); }}>
          <summary className="btn2 list-none text-sm [&::-webkit-details-marker]:hidden">Menu</summary>
          <nav aria-label="All pages" className="absolute right-0 z-40 mt-2 grid w-[min(92vw,40rem)] grid-cols-2 gap-5 rounded-xl border border-line bg-white p-5 shadow-lg sm:grid-cols-4">
            {ROUTE_GROUPS.map((g) => (
              <div key={g.title}>
                <p className="mb-1 text-sm text-muted">{g.title}</p>
                <ul>{g.links.map((l) => (
                  <li key={l.href}><Link href={l.href} aria-current={path === l.href ? "page" : undefined} className="block rounded py-2 text-sm font-medium hover:text-accent aria-[current=page]:text-accent">{l.label}</Link></li>
                ))}</ul>
              </div>
            ))}
          </nav>
        </details>
      </div>
      {PRODUCT(path) && (
        <div className="border-t border-line bg-paper">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 text-sm">
            <span className="mr-auto basis-full text-muted sm:basis-auto">Synthetic data. Sample rules, not clinical guidance.</span>
            <label className="flex min-w-0 flex-1 items-center gap-2 sm:flex-none"><span className="shrink-0">Acting as</span>
              <select className="min-h-11 w-full min-w-0 rounded-lg border border-[#8a9a96] bg-white px-2" value={state?.currentUserId ?? ""} disabled={!state} onChange={(e) => setUser(e.target.value)}>
                {state ? state.users.filter((u) => u.active).map((u) => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>) : <option value="">Loading</option>}
              </select>
            </label>
            <button className="btn2 text-sm" disabled={!state} onClick={() => { reset(); setMsg("Demo reset. The sample data is loaded."); }}>Reset demo</button>
            <span role="status" className="basis-full text-accent-dark empty:hidden">{msg}</span>
          </div>
        </div>
      )}
    </header>
  );
}

const TOURS = {
  user: [
    { href: "/app/intake", title: "Add an arriving patient", text: "Choose a sample patient, then click Add to queue. The patient gets a serial number." },
    { href: "/app/triage", title: "Get a suggested level", text: "Choose a patient and click Suggest level. You see the rule and the reason. Only an Approver can approve it." },
    { href: "/app/queue", title: "Call the next patient", text: "The most urgent patient is always first. Click Call next." },
    { href: "/app/status", title: "Show the patient their place", text: "Patients see their serial, place and wait in English or Bangla." },
  ],
  admin: [
    { href: "/admin", title: "Set tonight's capacity", text: "Change the number of active doctors. Every estimated wait changes with it." },
    { href: "/app/triage", title: "Approve a level", text: "Click Suggest level, then Approve. Nothing enters the queue without a person." },
    { href: "/app/queue", title: "Watch the queue", text: "Approved patients appear by urgency, then arrival time." },
    { href: "/audit", title: "Check the record", text: "Every action is logged. Click Run audit for a pass or fail report." },
  ],
};

function Tour() {
  const { state, setTour } = useClinic();
  const router = useRouter();
  const path = usePathname();
  const tour = state?.tour;
  if (!tour || !PRODUCT(path)) return null;
  const steps = TOURS[tour.kind];
  const step = steps[tour.step];
  const go = (n: number) => { setTour(n); router.push(steps[n].href); };
  return (
    <aside aria-label="Guided tour" className="sticky bottom-3 z-30 mx-auto mb-3 w-[min(94vw,34rem)] rounded-xl border-2 border-accent bg-white p-4 shadow-lg">
      <p className="text-sm text-muted">Step {tour.step + 1} of {steps.length}</p>
      <p className="font-semibold">{step.title}</p>
      <p className="mt-1 text-sm">{step.text}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {path !== step.href && <button className="btn2 text-sm" onClick={() => router.push(step.href)}>Show this page</button>}
        {tour.step < steps.length - 1
          ? <button className="btn text-sm" onClick={() => go(tour.step + 1)}>Next step</button>
          : <button className="btn text-sm" onClick={() => setTour(null)}>Finish tour</button>}
        {tour.step < steps.length - 1 && <button className="btn2 text-sm" onClick={() => setTour(null)}>Skip tour</button>}
      </div>
    </aside>
  );
}

function SaveWarning() {
  const { saveError } = useClinic();
  return saveError ? <p role="alert" className="bg-danger-soft px-4 py-2 text-center text-sm text-danger">This browser is not saving changes. They will be lost when you close the page.</p> : null;
}

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <ClinicProvider>
      <Header />
      <SaveWarning />
      <main id="main" className="mx-auto min-h-[70vh] max-w-6xl px-4 py-8">{children}</main>
      <Tour />
      <footer className="border-t border-line px-4 py-6 text-center text-sm text-muted">
        Shebar Line. A demo with synthetic data and sample rules. Not clinical guidance. Build {(process.env.NEXT_PUBLIC_COMMIT ?? "local").slice(0, 7)}
      </footer>
    </ClinicProvider>
  );
}
