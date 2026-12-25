"use client";
import Link from "next/link";
import { useState } from "react";
import { aliasOf, useClinic } from "@/lib/store";
import { LevelBadge, Loading, RoleNotice, useCan } from "@/components/ui";
import type { Role } from "@/lib/types";

const ROLES: Role[] = ["User", "Approver", "Admin"];

export default function Page() {
  const { state, setSettings, saveUser, approve } = useClinic();
  const can = useCan("Admin");
  const canApprove = useCan("Approver");
  const [consult, setConsult] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("User");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (!state) return <Loading />;
  const s = state.settings;
  const pending = state.visits.filter((v) => v.status === "awaiting" && state.triage[v.id]);
  const tell = (e: string | null, ok: string) => setMsg({ ok: !e, text: e ?? ok });
  const saveConsult = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(consult ?? s.consultMinutes);
    if (!Number.isInteger(n) || n < 1 || n > 60) return tell("Average consultation must be a whole number from 1 to 60 minutes.", "");
    setSettings({ consultMinutes: n }); setConsult(null); tell(null, `Average consultation is now ${n} minutes.`);
  };
  const addUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || name.length > 40) return tell("Enter a name of 1 to 40 characters.", "");
    tell(saveUser(null, { name, role }), `${name.trim()} added.`); setName("");
  };
  return (
    <>
      <h1>Admin</h1>
      <p className="mt-2 text-muted">Every change here is written to the <Link className="link" href="/audit">audit trail</Link>.</p>
      <RoleNotice need="Admin" action="change settings and users" />
      {msg && <p role={msg.ok ? "status" : "alert"} className={`my-3 rounded-lg p-3 ${msg.ok ? "bg-accent-soft text-accent-dark" : "bg-danger-soft text-danger"}`}>{msg.text}</p>}
      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <section className="card space-y-5" aria-label="Settings">
          <h2>Settings</h2>
          <div>
            <label className="label" htmlFor="doctors">Active doctors</label>
            <select id="doctors" className="field" disabled={!can} value={s.activeDoctors} onChange={(e) => { const n = Number(e.target.value); setSettings({ activeDoctors: n }); tell(null, n ? `Active doctors: ${n}. Waits are recalculated.` : "The queue is paused."); }}>
              {[0, 1, 2, 3].map((n) => <option key={n} value={n}>{n === 0 ? "0 (queue paused)" : n}</option>)}
            </select>
          </div>
          <form onSubmit={saveConsult} noValidate>
            <label className="label" htmlFor="consult">Average consultation (minutes)</label>
            <div className="flex gap-2">
              <input id="consult" className="field" type="number" min={1} max={60} disabled={!can} value={consult ?? s.consultMinutes} onChange={(e) => setConsult(e.target.value)} />
              <button className="btn2" disabled={!can}>Save</button>
            </div>
          </form>
          <div className="flex items-center justify-between gap-4">
            <div><p className="font-medium" id="ai-label">AI agent</p><p className="text-sm text-muted">{s.aiOn ? "On. The AI model is tried first, then the rule engine." : "Off. Only the rule engine suggests levels."}</p></div>
            <button role="switch" aria-checked={s.aiOn} aria-labelledby="ai-label" className={s.aiOn ? "btn" : "btn2"} disabled={!can} onClick={() => { setSettings({ aiOn: !s.aiOn }); tell(null, `AI agent is ${s.aiOn ? "off" : "on"}.`); }}>{s.aiOn ? "On" : "Off"}</button>
          </div>
          <Link className="link inline-block" href="/app/queue">See the waits in the live queue</Link>
        </section>
        <section className="card" aria-label="Pending approvals">
          <h2>Pending approvals ({pending.length})</h2>
          {pending.length === 0 ? <p className="mt-3 text-muted">No suggestion is waiting for approval. Suggested levels from <Link className="link" href="/app/triage">Triage</Link> appear here.</p> : (
            <ul className="mt-3 divide-y divide-line">{pending.map((v) => {
              const t = state.triage[v.id];
              return (
                <li key={v.id} className="space-y-2 py-3">
                  <p className="flex flex-wrap items-center gap-2"><strong>{aliasOf(state, v.id)}</strong><LevelBadge level={t.level} /><span className="text-sm text-muted">{t.ruleIds.join(", ") || "No matching rule"}. {t.source}, {Math.round(t.confidence * 100)}%</span></p>
                  <p className="text-sm">{t.reason}</p>
                  <div className="flex flex-wrap gap-2">
                    {t.level && <button className="btn text-sm" disabled={!canApprove} onClick={() => tell(approve(v.id, t.level!), `${aliasOf(state, v.id)} is approved at Level ${t.level}.`)}>Approve Level {t.level}</button>}
                    <Link className="btn2 text-sm" href={`/app/triage?visit=${v.id}`}>Review or change</Link>
                  </div>
                </li>);
            })}</ul>
          )}
        </section>
      </div>
      <section className="card mt-8" aria-label="Users and roles">
        <h2>Users and roles</h2>
        <p className="mt-1 text-sm text-muted">Demo people only. Active people appear in the "Acting as" list. This is not real sign-in.</p>
        <ul className="mt-4 divide-y divide-line">
          {state.users.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center gap-3 py-3">
              <span className="basis-full font-medium sm:mr-auto sm:basis-auto">{u.name}{u.id === state.currentUserId && <span className="font-normal text-muted"> (you)</span>}</span>
              <select aria-label={`Role for ${u.name}`} className="field !w-36" disabled={!can} value={u.role} onChange={(e) => tell(saveUser(u.id, { role: e.target.value as Role }), `${u.name} is now ${e.target.value}.`)}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select>
              <button className="btn2 w-32 text-sm" disabled={!can} aria-label={`${u.active ? "Deactivate" : "Activate"} ${u.name}`} onClick={() => tell(saveUser(u.id, { active: !u.active }), `${u.name} is ${u.active ? "inactive" : "active"}.`)}>{u.active ? "Deactivate" : "Activate"}</button>
            </li>
          ))}
        </ul>
        <form onSubmit={addUser} className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-48 flex-1"><label className="label" htmlFor="new-name">New person (job title or alias)</label><input id="new-name" className="field" maxLength={40} disabled={!can} value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div><label className="label" htmlFor="new-role">Role</label><select id="new-role" className="field" disabled={!can} value={role} onChange={(e) => setRole(e.target.value as Role)}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select></div>
          <button className="btn2" disabled={!can}>Add person</button>
        </form>
        <div className="mt-6 overflow-x-auto"><table className="tbl min-w-96"><thead><tr><th>Role</th><th>Can do</th></tr></thead><tbody>
          <tr><td>User</td><td>Intake, vitals, suggest a level, call the queue</td></tr>
          <tr><td>Approver</td><td>All of User, and approve or set a level</td></tr>
          <tr><td>Admin</td><td>All of Approver, and change settings and users</td></tr>
        </tbody></table></div>
      </section>
    </>
  );
}
