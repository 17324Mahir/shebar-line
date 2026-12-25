# Shebar Line

The most urgent patient is never lost in the line.

A clinic nurse can sort arriving patients by urgency, and each patient can see a fair place in the queue, in Bangla or English.

- Live demo: https://shebar-line.vercel.app
- Features and how to check each one: https://shebar-line.vercel.app/features
- Build log: [BUILD_LOG.md](BUILD_LOG.md)
- Build prompt: [PROMPT.md](PROMPT.md)

**This is a demo.** All patients are synthetic. The 12 rules are illustrative samples, not clinical guidance. Do not use it for real patients.

## How it works

One Next.js app. Clinic data stays in the visitor's browser (local storage). `POST /api/triage` runs in this order: validate input, retrieve rules, Agent A (suggest a level), Agent B (place and wait), Agent C (check both). A person approves every level.

Agent A tries a small model through Vercel AI Gateway with the project's OIDC identity. If the model is unavailable or the checker rejects its answer, a rule engine applies the same stored rules. Every result is labelled "AI model" or "Rule engine".

**Current state:** AI Gateway asks the Vercel account owner to add a payment card before it answers, so today every suggestion on the live site comes from the rule engine. The live model path is untested. Adding a card turns it on with no code change.

## Run it

Needs Node.js 22 or later.

```
npm install
npm run dev
```

## Test it

```
npm run typecheck
npm test
npx playwright install chromium
npm run build && npm run test:e2e
BASE_URL=https://shebar-line.vercel.app npm run test:e2e
node scripts/eval.mjs https://shebar-line.vercel.app
```

## Where things are

| Path | What |
| --- | --- |
| `lib/rules.ts` | The 12 rules and Bangla, English and mixed text matching |
| `lib/engine.ts` | Rule engine, queue order, wait formula, checker |
| `lib/pipeline.ts`, `lib/ai.ts` | Agent order, model call and fallback |
| `lib/store.tsx` | Browser copy of the clinic and every action |
| `lib/content.ts` | Text of the written pages |
| `lib/results.json` | Recorded test results shown at /audit and /features |

## Known limits

Demo roles are simulated, not real authentication. The rule engine knows a fixed set of words and phrases, so unusual wording can give "No matching rule" and a nurse must decide. See /security and /docs.
