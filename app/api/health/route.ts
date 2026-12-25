export const dynamic = "force-static";
export function GET() {
  return Response.json({ ok: true, commit: process.env.NEXT_PUBLIC_COMMIT });
}
