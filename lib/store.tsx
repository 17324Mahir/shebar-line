"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { queuePlaces, orderQueue } from "./engine";
import { runPipeline } from "./pipeline";
import { vitalsMissing } from "./rules";
import { STATE_VERSION, pad, seedState } from "./seed";
import type { AgeBand, ClinicState, Language, Level, QueueItem, Role, Settings, TriageResponse, Vitals } from "./types";

const KEY = "shebar-line";
const uid = () => Math.random().toString(36).slice(2, 10);
type Mutator = (s: ClinicState) => void;

export function waitingItems(s: ClinicState): QueueItem[] {
  return s.visits.filter((v) => v.status === "waiting" && s.triage[v.id]?.level)
    .map((v) => ({ visitId: v.id, level: s.triage[v.id].level as Level, arrivedAt: v.arrivedAt, heldBehind: v.heldBehind }));
}
export const LONG_WAIT_MS = 90 * 60_000;
export const longWait = (s: ClinicState, visitId: string, now: number) => {
  const v = s.visits.find((x) => x.id === visitId);
  return !!v && v.status === "waiting" && s.triage[visitId]?.level === 4 && now - v.arrivedAt > LONG_WAIT_MS;
};
export const roleOf = (s: ClinicState): Role => s.users.find((u) => u.id === s.currentUserId)?.role ?? "User";
export const aliasOf = (s: ClinicState, visitId: string) => {
  const v = s.visits.find((x) => x.id === visitId);
  return s.patients.find((p) => p.id === v?.patientId)?.alias ?? "Unknown patient";
};
const log = (s: ClinicState, action: string, result: string, ruleId = "", role: string = roleOf(s)) =>
  s.auditLog.unshift({ id: uid(), at: Date.now(), role, action, ruleId, result });

function load(): ClinicState {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "") as ClinicState;
    if (s.version === STATE_VERSION && Array.isArray(s.visits) && s.settings && s.users?.length) return s;
  } catch { /* first visit, or a damaged copy: start from the sample data */ }
  return seedState();
}

function useClinicValue() {
  const [state, setState] = useState<ClinicState | null>(null);
  const [saveError, setSaveError] = useState(false);
  const [now, setNow] = useState(0);
  const ref = useRef<ClinicState | null>(null);

  const commit = useCallback((next: ClinicState) => {
    ref.current = next;
    setState(next);
    setNow(Date.now());
    try { localStorage.setItem(KEY, JSON.stringify(next)); setSaveError(false); } catch { setSaveError(true); }
  }, []);
  const update = useCallback((fn: Mutator) => {
    if (!ref.current) return;
    const next = structuredClone(ref.current);
    fn(next);
    commit(next);
  }, [commit]);

  useEffect(() => {
    commit(load());
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY || e.key === null) { const s = load(); ref.current = s; setState(s); }
    };
    window.addEventListener("storage", onStorage);
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => { window.removeEventListener("storage", onStorage); clearInterval(t); };
  }, [commit]);

  const actions = useMemo(() => ({
    reset() { const u = ref.current?.currentUserId; const s = seedState(); if (u && s.users.some((x) => x.id === u)) s.currentUserId = u; log(s, "Reset demo", "Sample data loaded"); commit(s); },
    deleteData() { const s = seedState(); s.patients = []; s.visits = []; s.vitals = {}; s.triage = {}; s.auditLog = []; log(s, "Deleted all demo data", "This browser copy is empty"); commit(s); },
    setUser(id: string) { update((s) => { const u = s.users.find((x) => x.id === id && x.active); if (u) { s.currentUserId = id; log(s, "Changed demo role", `Now acting as ${u.name} (${u.role})`); } }); },
    startDemo(kind: "user" | "admin") {
      const s = structuredClone(ref.current ?? seedState());
      const want: Role = kind === "admin" ? "Admin" : "User";
      s.currentUserId = s.users.find((u) => u.role === want && u.active)!.id;
      s.tour = { kind, step: 0 };
      if (!s.visits.length) { const f = seedState(); Object.assign(s, { patients: f.patients, visits: f.visits, vitals: f.vitals, triage: f.triage }); }
      log(s, `Opened the ${kind} demo`, `Acting as ${want}`);
      commit(s);
    },
    setTour(step: number | null) { update((s) => { if (step === null) s.tour = null; else if (s.tour) s.tour.step = step; }); },
    addPatient(d: { text: string; age: AgeBand; language: Language; vitals: Vitals }): { serial: number; alias: string; id: string } {
      const s = ref.current!;
      const serial = Math.max(0, ...s.visits.map((v) => v.serial)) + 1;
      const id = `v${uid()}`, pid = `p${uid()}`, alias = `Patient ${pad(serial)}`;
      update((n) => {
        n.patients.push({ id: pid, alias, ageBand: d.age, language: d.language });
        n.visits.push({ id, patientId: pid, serial, arrivedAt: Date.now(), symptomText: d.text, status: "awaiting", missedCalls: 0, noShows: 0, heldBehind: [] });
        n.vitals[id] = d.vitals;
        log(n, `Added ${alias} to the queue`, `Serial ${serial}, awaiting triage`);
      });
      return { serial, alias, id };
    },
    setVitals(visitId: string, v: Vitals) {
      update((s) => {
        s.vitals[visitId] = v;
        const visit = s.visits.find((x) => x.id === visitId);
        if (visit?.status === "awaiting") delete s.triage[visitId];
        log(s, `Saved vitals for ${aliasOf(s, visitId)}`, vitalsMissing(v) ? "Vitals still needed" : "Vitals complete");
      });
    },
    async suggest(visitId: string): Promise<{ error?: string; note?: string; preview?: TriageResponse["preview"] }> {
      const s = ref.current!;
      const visit = s.visits.find((v) => v.id === visitId)!;
      const patient = s.patients.find((p) => p.id === visit.patientId)!;
      const input = { symptomText: visit.symptomText, ageBand: patient.ageBand, vitals: s.vitals[visitId] };
      const queue = waitingItems(s);
      let r: TriageResponse;
      try {
        const res = await fetch("/api/triage", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...input, queue, settings: s.settings }), signal: AbortSignal.timeout(12_000) });
        if (res.status === 400) return { error: (await res.json()).error };
        if (!res.ok) throw new Error(String(res.status));
        r = await res.json();
      } catch {
        r = await runPipeline(input, queue, s.settings, undefined, "The server could not be reached, so the rule engine in this browser was used.");
      }
      if (ref.current?.visits.find((v) => v.id === visitId)?.status !== "awaiting") return { error: "This patient is no longer awaiting triage." };
      update((n) => {
        n.triage[visitId] = { ...r.result, visitId, source: r.source, vitalsNeeded: r.vitalsNeeded, approvedBy: null, suggestedAt: Date.now(), approvedAt: null };
        log(n, `Suggested a level for ${aliasOf(n, visitId)}`, `${r.result.level ? `Level ${r.result.level}` : "No matching rule"}, source: ${r.source}`, r.result.ruleIds.join(", "), "Agent A");
      });
      return { note: r.note, preview: r.preview };
    },
    approve(visitId: string, level: Level): string | null {
      const cur = ref.current!;
      if (roleOf(cur) === "User") return "Only an Approver or Admin can approve a level.";
      if (level === 4 && vitalsMissing(cur.vitals[visitId])) return "Vitals needed. Level 4 is not allowed until temperature, pulse and SpO2 are recorded.";
      if (cur.visits.find((v) => v.id === visitId)?.status !== "awaiting") return "This patient is no longer awaiting triage.";
      update((s) => {
        const visit = s.visits.find((v) => v.id === visitId)!;
        const t = s.triage[visitId];
        const override = !t || t.level !== level;
        const at = Date.now();
        s.triage[visitId] = override
          ? { visitId, level, ruleIds: t?.ruleIds ?? [], reason: t ? `Nurse chose Level ${level}. Suggestion was ${t.level ? `Level ${t.level}` : "no matching rule"}.` : `Nurse chose Level ${level} without a suggestion.`, confidence: 1, source: "Nurse", vitalsNeeded: vitalsMissing(s.vitals[visitId]), approvedBy: "Nurse", suggestedAt: t?.suggestedAt ?? at, approvedAt: at }
          : { ...t, approvedBy: "Nurse", approvedAt: at };
        visit.status = "waiting";
        log(s, `${override ? "Set own level for" : "Approved level for"} ${aliasOf(s, visitId)}`, `Level ${level}, Approved by Nurse, source: ${s.triage[visitId].source}`, s.triage[visitId].ruleIds.join(", "));
      });
      return null;
    },
    callNext(): string | null {
      const s = ref.current!;
      const next = orderQueue(waitingItems(s))[0];
      if (!next || s.visits.filter((v) => v.status === "with_doctor").length >= s.settings.activeDoctors) return null;
      update((n) => {
        const v = n.visits.find((x) => x.id === next.visitId)!;
        v.status = "with_doctor"; v.missedCalls = 0; v.heldBehind = [];
        log(n, `Called ${aliasOf(n, v.id)}`, `Level ${next.level}, with doctor`, n.triage[v.id].ruleIds.join(", "));
      });
      return aliasOf(s, next.visitId);
    },
    retriage(visitId: string) {
      update((s) => {
        const v = s.visits.find((x) => x.id === visitId)!;
        v.status = "awaiting"; v.heldBehind = []; delete s.triage[visitId];
        log(s, `Returned ${aliasOf(s, visitId)} to triage`, "Awaiting triage");
      });
    },
    finish(visitId: string) { update((s) => { s.visits.find((v) => v.id === visitId)!.status = "done"; log(s, `Finished visit for ${aliasOf(s, visitId)}`, "Done"); }); },
    notPresent(visitId: string): string {
      let msg = "";
      update((s) => {
        const v = s.visits.find((x) => x.id === visitId)!;
        const name = aliasOf(s, visitId);
        v.missedCalls += 1;
        if (v.missedCalls < 2) msg = `${name} was called once and is not present. Call once more.`;
        else if (v.noShows >= 1) { v.status = "closed"; v.noShows += 1; msg = `${name} missed a second turn. The visit is closed.`; }
        else {
          v.heldBehind = orderQueue(waitingItems(s)).slice(0, 3).map((q) => q.visitId);
          v.status = "waiting"; v.noShows = 1; v.missedCalls = 0;
          msg = `${name} was called twice and is not present. Moved back 3 places.`;
        }
        log(s, `Marked ${name} not present`, msg);
      });
      return msg;
    },
    setSettings(p: Partial<Settings>) {
      update((s) => {
        const names: Record<keyof Settings, string> = { activeDoctors: "active doctors", consultMinutes: "average consultation minutes", aiOn: "AI agent" };
        for (const k of Object.keys(p) as (keyof Settings)[]) {
          const show = (v: unknown) => (typeof v === "boolean" ? (v ? "on" : "off") : String(v));
          if (s.settings[k] === p[k]) continue;
          log(s, `Changed ${names[k]}`, `${show(s.settings[k])} to ${show(p[k])}`);
        }
        Object.assign(s.settings, p);
      });
    },
    saveUser(id: string | null, p: { name?: string; role?: Role; active?: boolean }): string | null {
      const next = structuredClone(ref.current!.users);
      if (id) Object.assign(next.find((u) => u.id === id)!, p);
      else next.push({ id: uid(), name: p.name!.trim(), role: p.role ?? "User", active: true });
      if (id === ref.current!.currentUserId && (p.role || p.active === false)) return "You are acting as this person. Switch to someone else first.";
      if (!(["User", "Approver", "Admin"] as Role[]).every((r) => next.some((u) => u.role === r && u.active))) return "Each role needs at least one active person.";
      update((s) => {
        s.users = next;
        const u = id ? next.find((x) => x.id === id)! : next[next.length - 1];
        log(s, id ? `Changed user ${u.name}` : `Added user ${u.name}`, `${u.role}, ${u.active ? "active" : "inactive"}`);
      });
      return null;
    },
    logAudit(result: string) { update((s) => log(s, "Ran audit", result)); },
  }), [commit, update]);

  const places = useMemo(() => (state ? queuePlaces(waitingItems(state), state.settings) : []), [state]);
  return { state, now, places, saveError, ...actions };
}
type Ctx = ReturnType<typeof useClinicValue>;
const ClinicContext = createContext<Ctx | null>(null);
export function ClinicProvider({ children }: { children: React.ReactNode }) {
  return <ClinicContext.Provider value={useClinicValue()}>{children}</ClinicContext.Provider>;
}
/** state is null until the browser copy has loaded. */
export function useClinic(): Ctx {
  const c = useContext(ClinicContext);
  if (!c) throw new Error("ClinicProvider is missing");
  return c;
}
