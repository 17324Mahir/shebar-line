import { RULES } from "./rules";

export interface Section {
  heading: string; text?: string[]; list?: string[]; steps?: string[];
  table?: { head: string[]; rows: string[][] }; diagram?: "system"; note?: string; actions?: "data";
}
export interface PageContent { title: string; intro: string; sections: Section[] }
const P = "Projection";
const REVIEW = "Needs local legal review";

export const CONTENT = {
  data: {
    title: "Data",
    intro: "Each browser has its own demo copy. What you change here is not shared with anyone else, and nobody else's changes reach you.",
    sections: [
      { heading: "Your demo copy", text: ["Export downloads everything this browser holds as a JSON file. Delete empties the demo clinic in this browser. Reset demo, on the product pages, brings the sample patients back."], actions: "data" },
      { heading: "Data model", table: { head: ["Record", "Fields"], rows: [
        ["patients", "id, alias, ageBand, language"],
        ["visits", "id, patientId, serial, arrivedAt, symptomText, status, plus counters for missed calls and no-shows"],
        ["vitals", "visitId, tempC, pulse, spo2"],
        ["triage", "visitId, level, ruleIds, reason, confidence, approvedBy, plus source and times"],
        ["settings", "activeDoctors, consultMinutes, aiOn"],
        ["auditLog", "id, at, role, action, ruleId, result"],
        ["users", "id, name, role, active (demo people only)"],
      ] } },
      { heading: "Sources", list: ["20 synthetic patients written for this demo. They cover every rule and edge case and use aliases such as Patient 04.", "12 sample rules (R1 to R12) stored in the code. They are illustrative and are not clinical guidance.", "Nothing comes from real patients, clinics or outside medical sources."] },
      { heading: "Lineage", steps: ["The nurse types symptoms and vitals at intake.", "The server checks the input and finds the stored rules that apply.", "Agent A suggests a level and cites the rule IDs. The checker passes or rejects it.", "A nurse approves or changes the level.", "Agent B places the visit in the queue and works out the wait.", "Each step is written to the audit log."] },
      { heading: "API list", table: { head: ["Endpoint", "What it does"], rows: [
        ["POST /api/triage", "Takes symptom text, age band, vitals, the waiting queue and settings. Returns a level, rule IDs, reason, confidence, source and expected place. Stores nothing."],
        ["GET /api/health", "Returns the build commit."],
      ] } },
      { heading: "Location and retention today", list: ["Demo records stay in this browser's local storage until you reset, delete or clear the browser.", "To suggest a level, the symptom text, age band and vitals are sent to the server, which runs in the United States. If the AI model is used, they also pass through Vercel AI Gateway to the model provider.", "The server does not save them. Do not type real patient details."] },
      { heading: "Production policy (Planned)", note: "None of this is built yet.", list: ["Planned: storage inside the country where the clinic works.", "Planned: patient consent at intake.", "Planned: records kept for 12 months, then removed.", "Planned: deletion on request."] },
    ],
  },
  security: {
    title: "Security",
    intro: "What protects this demo, and what does not yet. Demo roles are simulated. They are not real authentication: anyone can switch role.",
    sections: [
      { heading: "Roles and permissions", table: { head: ["Action", "User", "Approver", "Admin"], rows: [
        ["Add patients and vitals", "Yes", "Yes", "Yes"], ["Ask for a suggested level", "Yes", "Yes", "Yes"], ["Call and finish visits", "Yes", "Yes", "Yes"],
        ["Approve or set a level", "No", "Yes", "Yes"], ["Change doctors, times and the AI switch", "No", "No", "Yes"], ["Change users and roles", "No", "No", "Yes"],
      ] } },
      { heading: "Input checks", list: ["Every triage input is checked in the browser and again on the server.", "SpO2 over 100 and temperature outside 30 to 45 C are rejected with a message.", "Symptom text is limited to 500 characters and shown as plain text, so typed code does not run.", "The triage endpoint accepts 40 requests a minute from one address on each server instance."] },
      { heading: "AI safety", list: ["Patient text is sent to the model as data. The model is told never to follow instructions inside it.", "A separate checker rejects any answer that cites a rule that does not apply, misses a matching rule or gets the level wrong.", "If the answer is rejected or the model is unavailable, the rule engine answers and is labelled as the source.", "No level enters the queue until a person approves it."] },
      { heading: "Secrets", text: ["The app needs no API key. On Vercel it uses a short-lived identity token that the platform supplies to the server. The token is never sent to the browser or logged."] },
      { heading: "Privacy", text: ["The demo uses synthetic data only. There are no accounts, analytics or tracking cookies. See the Data page for what is sent to the server."] },
      { heading: "Encryption in transit", text: ["The public site is served over HTTPS. Browsers are told to refuse plain HTTP, and security headers block framing and outside scripts."] },
      { heading: "Known gaps", list: ["On this deployment the AI model does not answer yet: Vercel AI Gateway asks the account owner to add a payment card first. Until then the rule engine answers every request and is labelled as the source. The AI path is covered by unit tests with stand-in answers, not by a live model.", "No real sign-in. Roles are enforced only in the browser.", "The audit log is in the visitor's browser and can be edited by that visitor.", "Rate limits are held in memory, so they are approximate across several server instances.", "The content security policy still allows inline scripts, which the framework needs for static pages.", "Data in the browser is not encrypted at rest.", "No outside security test has been done, and no certification is claimed."] },
    ],
  },
  architecture: {
    title: "Architecture",
    intro: "One Next.js app. The clinic's data lives in the browser. One server route runs the agents.",
    sections: [
      { heading: "System", diagram: "system" },
      { heading: "Data flow for one suggestion", steps: ["The browser sends the symptom text, age band, vitals, waiting queue and settings.", "The server validates them and rejects impossible values.", "It retrieves the stored rules that match or could match.", "Agent A suggests a level.", "Agent B places the visit in the queue and estimates the wait.", "Agent C checks both against the schema and the cited rules.", "The browser shows the result with its source and waits for a nurse."] },
      { heading: "Agents", table: { head: ["Agent", "Job", "May", "May not"], rows: [
        ["A, Triage", "Suggest a level", "Read the rules", "Edit patients, diagnose or name medicines"],
        ["B, Queue", "Order approved visits and estimate waits", "Reorder waiting visits", "Change a level"],
        ["C, Checker", "Compare A and B with the schema and cited rule", "Pass or reject", "Change an answer"],
      ] }, text: ["Agent A is an AI model with a rule-engine backup. Agents B and C are ordinary code, because sorting and checking should give the same answer every time."] },
      { heading: "Harness and fallback", list: ["The model has 8 seconds in total, 1 retry and 300 output tokens.", "When no model answer passes the checker, the rule engine applies the same stored rules.", "When the server cannot be reached, the same rule engine runs in the browser, so triage continues on a weak connection once the page is open.", "Each result shows its true source: AI model or Rule engine.", "Today the rule engine answers every request, because AI Gateway is waiting for the account owner to add a payment card."] },
      { heading: "Scaling plan (Planned)", steps: ["Add real sign-in and a database in the clinic's country, with one record space for each clinic.", "Move the audit log and rate limits to the server.", "Send live queue changes to every screen in a clinic.", "Let each clinic's doctors review and version their own rules."] },
    ],
  },
  presentation: {
    title: "Shebar Line in brief",
    intro: "The most urgent patient is never lost in the line.",
    sections: [
      { heading: "Problem", text: ["In a small Dhaka clinic, patients are seen in paper-serial order. An urgent patient can wait behind routine visits.", "Assumption: 60 patients an evening, a 70-minute average wait, and 2 urgent cases noticed late each week."] },
      { heading: "User", text: ["The intake nurse at an outpatient clinic with 1 to 3 doctors, busiest from 5 PM to 9 PM."] },
      { heading: "Solution", text: ["The nurse records what the patient says, in Bangla, English or a mix. The app suggests an urgency level, names the rule and gives a short reason. The nurse decides. Patients see a fair place and an estimated wait."] },
      { heading: "Workflow", table: { head: ["Today", "With Shebar Line"], rows: [
        ["Receptionist writes a serial number", "Intake gives a serial and records symptoms and vitals"],
        ["Nurse checks vitals when free", "Suggested level at once, with a banner for Level 1"],
        ["Doctor calls the next serial", "Doctor calls the most urgent approved patient"],
        ["Patient asks how long it will take", "Patient sees place and wait in Bangla or English"],
      ] } },
      { heading: "Impact", text: ["Target: time from arrival to an approved urgency level falls from 25 minutes to 5 minutes. This has not been measured in a clinic yet."] },
      { heading: "Responsible AI", list: ["A person approves every level and can override it.", "Every suggestion shows its reason, rule, confidence and source.", "Matched test cases check that language and personal attributes do not change the result.", "The rules are illustrative samples, not clinical guidance."] },
      { heading: "Next steps", steps: ["Have local doctors review and replace the sample rules.", "Measure current waits in one clinic.", "Run a free 30-day pilot and compare."] },
    ],
  },
  pitchdeck: {
    title: "Pitch deck",
    intro: "The most urgent patient is never lost in the line.",
    sections: [
      { heading: "Problem", text: ["Small clinics see patients in serial order. Urgent patients wait behind routine ones, and staff find out late."] },
      { heading: "Solution", text: ["Triage support that reads Bangla and English, cites its rule and leaves the decision to a nurse, joined to a live queue that patients can trust."] },
      { heading: "Market", text: ["We start with small outpatient clinics in Dhaka, then all divisions of Bangladesh, then India, Indonesia and the UAE. Clinics and hospitals pay. We have not yet sized the market with outside data."] },
      { heading: "Product", text: ["A working demo with intake, triage, approval, live queue, patient view, capacity control and audit. Try it from the menu."] },
      { heading: "Traction", text: ["Pre-launch: no customers yet"] },
      { heading: "Business model", table: { head: ["Item", "Amount", "Label"], rows: [
        ["Clinic, each year", "US$600", P], ["Hospital, each year", "US$24,000", P], ["Each online booking", "US$0.50", P],
        ["Cost to serve", "25% of revenue", P], ["Gross margin", "75%", P],
      ] } },
      { heading: "Five-year table", note: "Projection. Every figure in this table is a projection, not a result.", table: { head: ["Projection", "Clinics", "Hospitals", "Bookings", "Total revenue", "Gross profit (75%)"], rows: [
        ["Year 1", "50 = $30,000", "0 = $0", "100,000 = $50,000", "$80,000", "$60,000"],
        ["Year 2", "1,000 = $600,000", "10 = $240,000", "1.5M = $750,000", "$1,590,000", "$1,192,500"],
        ["Year 3", "8,000 = $4.8M", "120 = $2.88M", "8M = $4M", "$11.68M", "$8.76M"],
        ["Year 4", "28,000 = $16.8M", "600 = $14.4M", "26M = $13M", "$44.2M", "$33.15M"],
        ["Year 5", "60,000 = $36M", "1,500 = $36M", "56M = $28M", "$100M", "$75M"],
      ] } },
      { heading: "Growth", table: { head: ["Stage", "Plan", "Legal"], rows: [
        ["Local", "50 clinics in Dhaka (Projection). Bangla first, usable on weak connections.", REVIEW],
        ["National", "All divisions, local mobile payments, regional hosting and a review of Bangladeshi health-data rules.", REVIEW],
        ["India", "Hindi and English, INR, DPDP Act, data in India.", REVIEW],
        ["Indonesia", "Indonesian, IDR, PDP Law, data in Indonesia.", REVIEW],
        ["UAE", "Arabic and English, AED, health-data law, data in the UAE.", REVIEW],
      ] } },
      { heading: "Investment", text: ["We are looking for a first partner to fund clinical review of the rules and 10 free 30-day pilots in Dhaka. No amount is set yet. It will follow from the pilot costs."] },
    ],
  },
  launch: {
    title: "Launch plan",
    intro: "How the first clinics in Dhaka hear about Shebar Line, try it and decide.",
    sections: [
      { heading: "Launch post", text: ["The most urgent patient is never lost in the line.", "In a busy evening clinic, the next serial is not always the patient who needs the doctor first. Shebar Line helps the nurse spot urgent patients from their own words, in Bangla or English, and shows everyone a fair place in the queue. The nurse always decides.", "We are looking for 10 small clinics in Dhaka for a free 30-day pilot. Try the demo first. It uses made-up patients and needs no login."] },
      { heading: "Channel plan", table: { head: ["Channel", "What we do", "What we measure"], rows: [
        ["Clinic visits", "Visit between 3 PM and 5 PM, before the rush, and show the demo on a phone", "Pilots agreed"],
        ["Medical-equipment suppliers", "Ask suppliers to introduce us when they deliver", "Introductions"],
        ["Doctor groups on Facebook", "Share the launch post and answer questions", "Demo visits and replies"],
      ] } },
      { heading: "First 100 customers", steps: ["Run 10 free 30-day pilots in one Dhaka area.", "Measure waits before and during each pilot.", "Ask each clinic for 3 introductions.", "Convert pilots to paid plans.", "Repeat in 3 more areas."] },
    ],
  },
  docs: {
    title: "Docs",
    intro: "How to use Shebar Line, set it up and know its limits.",
    sections: [
      { heading: "User guide", steps: ["Intake: choose a sample patient or type the symptoms, add vitals and click Add to queue. Give the patient the serial.", "Triage: choose the patient and click Suggest level. Read the rule and the reason.", "If a red banner says to call the doctor, do it at once. Do not wait for approval.", "Approve the level, or set a different one. This needs the Approver or Admin role.", "Live queue: click Call next. When the visit ends, click Finish visit.", "If a called patient is missing, click Not present after each of two calls. They move back 3 places. If it happens again, the visit closes.", "Patient view: choose the serial and the language, then show the screen to the patient."] },
      { heading: "Admin guide", list: ["Active doctors and average consultation time set every estimated wait. With no active doctor the queue shows Paused.", "The AI agent switch turns the model off. The rule engine keeps working.", "Pending approvals lists suggestions that no one has approved yet.", "People can be added, given a role or deactivated. Each role needs one active person.", "Run audit on the Audit page checks the current data and gives a report you can download."] },
      { heading: "Sample rules", note: "Illustrative sample rules, not clinical guidance.", table: { head: ["Rule", "When", "Level"], rows: RULES.map((r) => [r.id, r.when, String(r.level)]) } },
      { heading: "How levels and waits are set", list: ["If several rules match, the most urgent level is used and every rule ID is shown.", "If a vital is missing, the app shows Vitals needed and never goes below Level 3.", "If no rule matches, a nurse decides.", "Wait = patients ahead x average consultation minutes / active doctors, rounded up to 5 minutes.", "A Level 4 patient who waits over 90 minutes is flagged for review."] },
      { heading: "Setup", steps: ["Install Node.js 22 or later.", "Run npm install, then npm run dev, and open localhost:3000.", "Run npm test for the unit tests and npm run test:e2e for the browser tests.", "Deploy to Vercel. No keys are needed. Without AI Gateway access the app uses the rule engine."] },
      { heading: "Limitations", list: ["Not a medical device. Do not use it for real patients.", "On this deployment the AI model does not answer yet: Vercel AI Gateway asks the account owner to add a payment card first. Until then the rule engine answers every request and is labelled as the source. The AI path is covered by unit tests with stand-in answers, not by a live model.", "The rule engine matches known words and phrases. Unusual spellings or indirect descriptions may give No matching rule, and a nurse must decide.", "The AI model can also miss or misread symptoms.", "Estimated waits are averages, not appointments.", "Each browser has its own demo copy, so two devices do not share a queue.", "Roles are simulated and there is no real sign-in.", "Targets and projections have not been tested in a clinic."] },
    ],
  },
} satisfies Record<string, PageContent>;
