"use client";
import { useRouter } from "next/navigation";
import { useClinic } from "@/lib/store";
export function DemoEntry({ kind }: { kind: "user" | "admin" }) {
  const { state, startDemo } = useClinic();
  const router = useRouter();
  const admin = kind === "admin";
  return (
    <div className="mx-auto max-w-xl py-8">
      <h1>{admin ? "Admin demo" : "User demo"}</h1>
      <p className="mt-3 text-lg">{admin ? "Set doctor capacity, approve levels and check the audit trail as the clinic manager." : "Add patients, ask for a triage level and follow the queue as the front desk."}</p>
      <p className="mt-3 text-muted">20 synthetic patients are loaded. No login. A short tour of 4 steps starts, and you can skip it.</p>
      <button className="btn mt-6 w-full text-lg sm:w-auto" disabled={!state} onClick={() => { startDemo(kind); router.push(admin ? "/admin" : "/app"); }}>{admin ? "Enter as Admin" : "Enter as User"}</button>
      {!admin && <p className="mt-6 text-sm text-muted">The User role cannot approve levels. The app explains this and lets you switch role.</p>}
    </div>
  );
}
