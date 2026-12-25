export type Level = 1 | 2 | 3 | 4;
export type AgeBand = "0-4" | "5-17" | "18-64" | "65+";
export type Language = "en" | "bn" | "mixed";
export type Status = "awaiting" | "waiting" | "with_doctor" | "done" | "closed";
export type Source = "AI model" | "Rule engine" | "Nurse";
export type Role = "User" | "Approver" | "Admin";

export interface Vitals { tempC: number | null; pulse: number | null; spo2: number | null }
export interface Patient { id: string; alias: string; ageBand: AgeBand; language: Language }
export interface Visit {
  id: string; patientId: string; serial: number; arrivedAt: number; symptomText: string; status: Status;
  /** Times this patient was called and not present since they were last moved to a doctor. */
  missedCalls: number;
  /** How many full no-shows (two missed calls) have been recorded. */
  noShows: number;
  /** Visits a no-show was moved behind. */
  heldBehind: string[];
}
export interface TriageInput { symptomText: string; ageBand: AgeBand; vitals: Vitals }
export interface TriageOutput { level: Level | null; ruleIds: string[]; reason: string; confidence: number }
export interface Triage extends TriageOutput {
  visitId: string; source: Source; vitalsNeeded: boolean; approvedBy: string | null; suggestedAt: number; approvedAt: number | null;
}
export interface Settings { activeDoctors: number; consultMinutes: number; aiOn: boolean }
export interface AuditEntry { id: string; at: number; role: string; action: string; ruleId: string; result: string }
export interface DemoUser { id: string; name: string; role: Role; active: boolean }
export interface QueueItem { visitId: string; level: Level; arrivedAt: number; heldBehind: string[] }
export interface QueuePlace { visitId: string; place: number; waitMinutes: number | null }
export interface ClinicState {
  version: number; seededAt: number;
  patients: Patient[]; visits: Visit[]; vitals: Record<string, Vitals>; triage: Record<string, Triage>;
  settings: Settings; auditLog: AuditEntry[]; users: DemoUser[]; currentUserId: string;
  tour: { kind: "user" | "admin"; step: number } | null;
}
export interface TriageResponse {
  result: TriageOutput; source: "AI model" | "Rule engine"; vitalsNeeded: boolean;
  preview: QueuePlace | null; note: string; candidates: string[];
}
