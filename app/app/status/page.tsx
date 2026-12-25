"use client";
import { useState } from "react";
import { aliasOf, useClinic } from "@/lib/store";
import { Loading } from "@/components/ui";

const T = {
  en: { title: "Your place in the queue", choose: "Choose your serial", serial: "Serial", place: "Your place", wait: "Estimated wait", min: "minutes", next: "You are next", paused: "Paused. No doctor is available right now.", awaiting: "A nurse will check you soon.", doctor: "The doctor is ready for you.", worse: "If you feel worse, tell the nurse at once.", note: "The wait is an estimate. Urgent patients may be seen first.", none: "No patients are in the queue.", bg: "About" },
  bn: { title: "সারিতে আপনার অবস্থান", choose: "আপনার সিরিয়াল বেছে নিন", serial: "সিরিয়াল", place: "আপনার অবস্থান", wait: "আনুমানিক অপেক্ষা", min: "মিনিট", next: "এরপর আপনার পালা", paused: "সাময়িক বন্ধ। এখন কোনো ডাক্তার নেই।", awaiting: "একজন নার্স শিগগিরই আপনাকে দেখবেন।", doctor: "ডাক্তার আপনার জন্য প্রস্তুত।", worse: "বেশি খারাপ লাগলে সঙ্গে সঙ্গে নার্সকে জানান।", note: "সময়টি আনুমানিক। জরুরি রোগীকে আগে দেখা হতে পারে।", none: "সারিতে কোনো রোগী নেই।", bg: "প্রায়" },
};
type L = keyof typeof T;

export default function Page() {
  const { state, places } = useClinic();
  const [lang, setLang] = useState<L>("en");
  const [picked, setPicked] = useState("");
  if (!state) return <Loading />;
  const t = T[lang];
  const n = (x: number) => (lang === "bn" ? x.toLocaleString("bn-BD") : String(x));
  const active = state.visits.filter((v) => ["awaiting", "waiting", "with_doctor"].includes(v.status)).sort((a, b) => a.serial - b.serial);
  const visit = active.find((v) => v.id === picked) ?? active.find((v) => v.id === (places[1] ?? places[0])?.visitId) ?? active[0];
  const p = places.find((x) => x.visitId === visit?.id);
  return (
    <div lang={lang} className="mx-auto max-w-md">
      <div className="mb-6 flex gap-2" role="group" aria-label="Language">
        <button className={lang === "en" ? "btn" : "btn2"} aria-pressed={lang === "en"} lang="en" onClick={() => setLang("en")}>English</button>
        <button className={lang === "bn" ? "btn" : "btn2"} aria-pressed={lang === "bn"} lang="bn" onClick={() => setLang("bn")}>বাংলা</button>
      </div>
      <h1>{t.title}</h1>
      {!visit ? <p className="mt-6 text-muted">{t.none}</p> : (
        <>
          <label className="label mt-6" htmlFor="serial">{t.choose}</label>
          <select id="serial" className="field" value={visit.id} onChange={(e) => setPicked(e.target.value)}>
            {active.map((v) => <option key={v.id} value={v.id}>{t.serial} {n(v.serial)}{lang === "en" ? ` (${aliasOf(state, v.id)})` : ""}</option>)}
          </select>
          <section data-testid="ticket" aria-live="polite" className="mt-5 rounded-xl border-2 border-accent bg-white p-6 text-center">
            <p className="text-lg">{t.serial} <strong>{n(visit.serial)}</strong></p>
            {p ? (
              <>
                <p className="mt-4 text-muted">{t.place}</p>
                <p className="text-7xl font-semibold text-accent-dark">{n(p.place)}</p>
                <p className="mt-4 text-muted">{t.wait}</p>
                <p className="text-2xl font-semibold">{p.waitMinutes === null ? t.paused : p.waitMinutes === 0 ? t.next : `${t.bg} ${n(p.waitMinutes)} ${t.min}`}</p>
              </>
            ) : <p className="mt-4 text-2xl font-semibold">{visit.status === "with_doctor" ? t.doctor : t.awaiting}</p>}
          </section>
          <p className="mt-5 font-semibold">{t.worse}</p>
          <p className="mt-1 text-muted">{t.note}</p>
        </>
      )}
    </div>
  );
}
