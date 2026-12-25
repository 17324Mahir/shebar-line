# Build log

Built by Claude Code from [PROMPT.md](PROMPT.md) on 25 December 2026. Times are Dhaka time, read from the `date` command. Budget: 28 minutes.

- Live demo: https://shebar-line.vercel.app
- Start: 12:53:28

## Timeline

| Time | Step |
| --- | --- |
| 12:53 | Checked Node, git, GitHub CLI and Vercel CLI. All present and signed in |
| 12:55 | Installed packages and Chromium, copied the prompt by script, created every route in simple form |
| 12:56 | First production build passed |
| 12:57 | First commit and first deployment failed (see Failures) |
| 12:58 | Rules, engine, checker, server route written. 65 unit tests passed |
| 13:00 | Repository public and first version live, confirmed by a live request at 13:01 |
| 13:02 | Intake, triage, queue, patient view, admin, audit, features and demo pages written |
| 13:03 | Written pages done, production build passed |
| 13:04 | 64 browser tests passed on the local production build |
| 13:05 | Full version deployed. 64 browser tests passed on the live site. Screens checked by eye at 375px and 1280px |
| 13:06 | Agents reordered to A, B, C, phone toolbar tidied, redeployed |
| 13:07 | Live tests repeated and recorded for /audit and /features |

## Decisions

- **Rule engine first.** It runs on the server and in the browser, so triage still works if the server cannot be reached.
- **Agent A is a model with a rule-engine backup. Agents B and C are ordinary code.** Sorting and checking must give the same answer every time.
- **The checker also rejects an AI answer that leaves out a rule the engine matched.** This stops a model from lowering an urgent case.
- **Denied symptoms are ignored.** "No chest pain" and "জ্বর নেই" do not match a rule. Unclear wording leans to the more urgent level.
- **First-time visitors start as Admin** so every feature can be checked at once. /demo-user starts as User, where approval is disabled and explained.
- **No-show:** two missed calls move a patient behind the next 3 patients. A second no-show closes the visit.
- **Call next** is disabled while every active doctor is busy, and says why.
- **Model:** `anthropic/claude-haiku-5.5`, chosen as a small, current model in the Gateway list.

## Tests

| Test | Result |
| --- | --- |
| Type check | Passed |
| Production build | Passed |
| Unit tests: every rule, boundaries, queue, waits, edge cases, checker, fallback | 65 of 65 passed |
| Browser tests on the live site at 375px and 1280px: 19 routes, F1 to F8 and edge cases, failing on console errors | 64 of 64 passed |
| 10 triage cases on the live site | 10 of 10 passed, all answered by the rule engine |
| Bias check, 5 matched pairs on the live site | 5 of 5 matched |
| 19 routes requested without cookies | 19 of 19 returned HTTP 200 and the app |
| Dependency audit | 0 known vulnerabilities |

Two browser tests expect one browser network error each, because they cause it on purpose: the audit sends an impossible reading to prove the server rejects it, and the offline test blocks the server. Any other console error fails them.

## Failures and fixes

1. **First commit blocked.** The safety check mistook `.vercelignore` for the excluded `.vercel` folder. Fixed the pattern.
2. **First deployment failed.** The new Vercel project had no framework set and looked for a `public` folder. Added `vercel.json` with the framework.
3. **AI model unavailable. Not fixed.** AI Gateway returned status 403 and asks the account owner to add a payment card. The app falls back to the rule engine and says so on every result. The live model path is therefore untested. Unit tests cover it with stand-in answers only.

## Not done

- No answer from a live AI model has been tested, for the reason above.
- The targets and projections have not been tested with a clinic.
