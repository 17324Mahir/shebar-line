"use client";
import { useState } from "react";
import { download } from "@/lib/download";
import { useClinic } from "@/lib/store";
export function DataActions() {
  const { state, deleteData, reset } = useClinic();
  const [ask, setAsk] = useState(false);
  const [msg, setMsg] = useState("");
  return (
    <div className="mt-4">
      <p className="mb-3 text-sm text-muted">{state ? `This browser holds ${state.visits.length} visits and ${state.auditLog.length} log entries.` : "Loading your demo copy…"}</p>
      <div className="flex flex-wrap gap-2">
        <button className="btn" disabled={!state} onClick={() => { download("shebar-line-demo-data.json", state); setMsg("Export downloaded."); }}>Export my demo data</button>
        {!ask ? <button className="btn2" disabled={!state} onClick={() => setAsk(true)}>Delete my demo data</button> : (<>
          <button className="btn2 !border-danger text-danger" onClick={() => { deleteData(); setAsk(false); setMsg("Demo data deleted from this browser."); }}>Yes, delete it</button>
          <button className="btn2" onClick={() => setAsk(false)}>Keep it</button></>)}
        <button className="btn2" disabled={!state} onClick={() => { reset(); setMsg("The sample patients are loaded."); }}>Reset demo</button>
      </div>
      <p role="status" className="mt-3 font-medium text-accent-dark">{msg}</p>
    </div>
  );
}
