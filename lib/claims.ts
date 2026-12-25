export interface Claim { id: string; name: string; where: string; links: string[]; do: string; see: string }
export const CLAIMS: Claim[] = [
  { id: "F1", name: "Patient intake", where: "/app/intake", links: ["/app/intake"], do: "choose sample patient 4, click Add to queue", see: "a new serial number and \"Awaiting triage\"" },
  { id: "F2", name: "Fair live queue", where: "/app/queue", links: ["/app/queue"], do: "click Call next", see: "the most urgent patient moves to \"With doctor\" and waits recalculate" },
  { id: "F3", name: "Triage suggestion", where: "/app/triage", links: ["/app/triage"], do: "choose sample patient 2, click Suggest level", see: "a level, rule ID and reason under 30 words" },
  { id: "F4", name: "Nurse approval", where: "/app/triage", links: ["/app/triage"], do: "click Approve on a suggestion", see: "\"Approved by Nurse\" and the patient in the live queue" },
  { id: "F5", name: "Bangla patient view", where: "/app/status", links: ["/app/status"], do: "click বাংলা", see: "serial, place and estimated wait in Bangla" },
  { id: "F6", name: "Doctor capacity control", where: "/admin", links: ["/admin", "/app/queue"], do: "change active doctors from 2 to 1, then open /app/queue", see: "longer estimated waits" },
  { id: "F7", name: "Audit trail", where: "/audit", links: ["/audit"], do: "complete F4, then open /audit", see: "a new entry with time, role, action, rule ID and result" },
  { id: "F8", name: "One-click audit report", where: "/audit", links: ["/audit"], do: "click Run audit", see: "a pass or fail result for each check, with evidence" },
];
