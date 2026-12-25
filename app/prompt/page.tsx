import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Build prompt | Shebar Line" };
export const dynamic = "force-static";
export default function Page() {
  const text = fs.readFileSync(path.join(process.cwd(), "PROMPT.md"), "utf8");
  return (
    <>
      <h1>The prompt that built this app</h1>
      <p className="mt-2 text-muted">Copied by script from the build session, word for word.</p>
      <pre className="mt-6 whitespace-pre-wrap break-words rounded-xl border border-line bg-white p-5 font-sans text-sm leading-relaxed">{text}</pre>
    </>
  );
}
