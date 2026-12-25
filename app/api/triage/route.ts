import { modelTriage } from "@/lib/ai";
import { runPipeline } from "@/lib/pipeline";
import { parseQueue, parseSettings, parseTriageInput } from "@/lib/validate";

export const maxDuration = 15;
const LIMIT = 40, WINDOW = 60_000;
const hits = new Map<string, { n: number; reset: number }>();

function limited(ip: string) {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, h] of hits) if (h.reset < now) hits.delete(k);
  const h = hits.get(ip);
  if (!h || h.reset < now) { hits.set(ip, { n: 1, reset: now + WINDOW }); return false; }
  return ++h.n > LIMIT;
}
const fail = (error: string, status: number) => Response.json({ error }, { status, headers: { "cache-control": "no-store" } });

export async function POST(req: Request) {
  if (limited(req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local"))
    return fail("Too many requests. Wait a minute and try again.", 429);
  const raw = await req.text();
  if (raw.length > 60_000) return fail("The request is too large.", 413);
  let body: Record<string, unknown>;
  try { body = JSON.parse(raw); } catch { return fail("Send valid JSON.", 400); }
  const parsed = parseTriageInput(body);
  if ("error" in parsed) return fail(parsed.error, 400);
  const queue = parseQueue(body.queue);
  const settings = parseSettings(body.settings);
  if (!queue || !settings) return fail("The queue or settings are not valid.", 400);

  const token = req.headers.get("x-vercel-oidc-token") ?? process.env.VERCEL_OIDC_TOKEN;
  const model = settings.aiOn && token ? () => modelTriage(parsed.input, token) : undefined;
  const note = !settings.aiOn ? "The AI agent is switched off, so the rule engine was used."
    : !token ? "The AI model was not available, so the rule engine was used." : "";
  try {
    return Response.json(await runPipeline(parsed.input, queue, settings, model, note), { headers: { "cache-control": "no-store" } });
  } catch (e) {
    console.error("pipeline failed:", e instanceof Error ? e.message : "unknown");
    return fail("The suggestion could not be checked. Decide the level by hand.", 500);
  }
}
