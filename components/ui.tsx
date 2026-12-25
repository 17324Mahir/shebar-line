"use client";
import { useClinic, roleOf } from "@/lib/store";
import type { Level, Role } from "@/lib/types";

export function LevelBadge({ level }: { level: Level | null }) {
  const c = level === 1 ? "bg-danger text-white" : level === 2 ? "bg-ink text-white" : level === null ? "border border-line bg-white text-ink" : "bg-accent-soft text-accent-dark";
  return <span className={`inline-block whitespace-nowrap rounded-md px-2 py-0.5 text-sm font-semibold ${c}`}>{level ? `Level ${level}` : "No level"}</span>;
}
export function Loading() { return <p role="status" className="py-10 text-muted">Loading the demo clinic…</p>; }

const RANK: Record<Role, number> = { User: 0, Approver: 1, Admin: 2 };
export function useCan(need: Role) {
  const { state } = useClinic();
  return !!state && RANK[roleOf(state)] >= RANK[need];
}
/** Explains a disabled action and offers the role that can take it. */
export function RoleNotice({ need, action }: { need: "Approver" | "Admin"; action: string }) {
  const { state, setUser } = useClinic();
  const can = useCan(need);
  if (!state || can) return null;
  const u = state.users.find((x) => x.role === need && x.active)!;
  return (
    <div className="my-3 flex flex-wrap items-center gap-3 rounded-lg border border-line bg-accent-soft p-3 text-sm">
      <p className="mr-auto">You are acting as {roleOf(state)}. Only {need === "Approver" ? "an Approver or Admin" : "an Admin"} can {action}.</p>
      <button className="btn2 text-sm" onClick={() => setUser(u.id)}>Switch to {u.name}</button>
    </div>
  );
}
export const minutesSince = (at: number, now: number) => Math.max(0, Math.floor((now - at) / 60_000));
