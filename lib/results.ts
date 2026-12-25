import data from "./results.json";
export interface AiRow { id: string; name: string; expected: string; got: string; source: string; pass: boolean; ms: number }
export interface Results {
  ai: { ranAt: string; target: string; model: string; rows: AiRow[]; bias: { id: string; differs: string; a: string; b: string; pass: boolean }[] } | null;
  builds: { name: string; result: string; at: string }[];
  claims: { ranAt: string; target: string; status: Record<string, "Working" | "Not built"> } | null;
}
export const RESULTS = data as unknown as Results;
