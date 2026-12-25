import type { AgeBand, Level, TriageInput, Vitals } from "./types";

// Illustrative sample rules only. Not clinical guidance.
export interface Rule { id: string; when: string; level: Level; short: string; basis: "text" | "vitals" | "both" }
export const RULES: Rule[] = [
  { id: "R1", when: "Chest pain", level: 1, short: "chest pain reported", basis: "text" },
  { id: "R2", when: "SpO2 below 92", level: 1, short: "blood oxygen below 92 percent", basis: "vitals" },
  { id: "R3", when: "Severe breathing difficulty", level: 1, short: "severe breathing difficulty reported", basis: "text" },
  { id: "R4", when: "Fainting or confusion", level: 1, short: "fainting or confusion reported", basis: "text" },
  { id: "R5", when: "Temperature 39.5 C or more", level: 2, short: "temperature 39.5 C or more", basis: "vitals" },
  { id: "R6", when: "Pregnancy with bleeding or severe pain", level: 1, short: "pregnancy with bleeding or severe pain", basis: "text" },
  { id: "R7", when: "Child under 5 with fever 38.5 C or more", level: 2, short: "child under 5 with fever 38.5 C or more", basis: "vitals" },
  { id: "R8", when: "Persistent vomiting", level: 2, short: "persistent vomiting reported", basis: "text" },
  { id: "R9", when: "Age 65 or more with any fever", level: 2, short: "age 65 or more with fever", basis: "both" },
  { id: "R10", when: "Fever 38 to 39.4 C", level: 3, short: "fever between 38 and 39.4 C", basis: "vitals" },
  { id: "R11", when: "Cough, cold or minor pain", level: 3, short: "cough, cold or minor pain reported", basis: "text" },
  { id: "R12", when: "Follow-up or prescription refill", level: 4, short: "follow-up or prescription refill", basis: "text" },
];
export const RULE_BY_ID = new Map(RULES.map((r) => [r.id, r]));

export const AGE_BANDS: { value: AgeBand; label: string }[] = [
  { value: "0-4", label: "Under 5" }, { value: "5-17", label: "5 to 17" },
  { value: "18-64", label: "18 to 64" }, { value: "65+", label: "65 or more" },
];
export const LEVELS: Record<Level, { name: string; bn: string }> = {
  1: { name: "Immediate review", bn: "এখনই দেখা দরকার" }, 2: { name: "Urgent", bn: "জরুরি" },
  3: { name: "Standard", bn: "সাধারণ" }, 4: { name: "Routine", bn: "নিয়মিত" },
};

const rx = (s: string) => new RegExp(s.normalize("NFC"), "giu");
const FEVER = rx("\\bfever(?:ish)?\\b|\\bjor\\b|\\bjwor\\b|জ্বর");
const CHEST_PAIN = rx("\\bchest\\W+(?:\\w+\\W+){0,2}?(?:pain|hurts?|hurting|ache|pressure|tightness)|\\bpain\\W+(?:\\w+\\W+){0,3}?chest\\b|\\bbuke\\W+(?:\\w+\\W+)?b[aey]+tha|বুকে?র?\\s*(?:\\S+\\s+){0,2}?(?:ব্যথা|ব্যাথা|চাপ)");
const BREATH = rx("\\b(?:can'?t|cannot|can not|unable to|struggling to|hard to)\\s+breathe?\\b|\\bnot breathing\\b|\\bgasping\\b|\\b(?:severe|very bad|extreme)\\s+(?:\\w+\\s+)?(?:breath\\w*|shortness of breath)|\\bbreath\\w*\\W+(?:\\w+\\W+){0,3}?severe\\b|(?:তীব্র|খুব|প্রচণ্ড|মারাত্মক)\\s*(?:\\S+\\s+)?শ্বাসকষ্ট|শ্বাসকষ্ট\\s*(?:খুব|তীব্র|প্রচণ্ড)|শ্বাস\\s*নিতে\\s*(?:খুব|অনেক|প্রচণ্ড)\\s*কষ্ট|শ্বাস\\s*নিতে\\s*পারছ|\\b(?:khub|onek)\\s+shash?\\s*kosh?to");
const FAINT = rx("\\bfaint(?:ed|ing|s)\\b|\\bpassed out\\b|\\bunconscious\\b|\\bcollapsed\\b|\\bconfus(?:ed|ion)\\b|\\boggyan\\b|\\bogyan\\b|অজ্ঞান|বেহুঁশ|জ্ঞান\\s*হারি|বিভ্রান্ত|এলোমেলো\\s*কথা");
const PREGNANT = rx("\\bpregnan(?:t|cy)\\b|\\bgorbhoboti\\b|গর্ভবতী|অন্তঃসত্ত্বা");
const BLEED_OR_PAIN = rx("\\bbleed(?:ing|s)?\\b|\\bsevere\\s+(?:\\w+\\s+){0,2}?(?:pain|cramps?)\\b|\\bpain\\W+(?:\\w+\\W+){0,2}?severe\\b|রক্তপাত|রক্তক্ষরণ|রক্ত\\s*(?:যাচ্ছে|পড়ছে)|(?:তীব্র|প্রচণ্ড|খুব)\\s*(?:\\S+\\s+)?(?:ব্যথা|ব্যাথা)");
const VOMIT = rx("\\b(?:persistent|constant|repeated|non-?stop|continuous)\\s+vomit\\w*|\\bkeeps?\\s+(?:on\\s+)?vomiting\\b|\\bvomit(?:ing|ed)\\W+(?:\\w+\\W+){0,3}?(?:times|repeatedly|constantly|nonstop|all (?:day|night)|since|again and again)\\b|\\bbar\\s*bar\\s+bomi\\b|(?:বারবার|বার\\s*বার|অনবরত|ক্রমাগত|লাগাতার)\\s*বমি|বমি\\s*(?:থামছে\\s*না|বন্ধ\\s*হচ্ছে\\s*না)");
const MINOR = rx("\\bcough(?:ing|s)?\\b|\\bcolds?\\b(?!\\s+(?:sweat|hands|feet|water))|\\brunny nose\\b|\\bsore throat\\b|\\b(?:minor|mild|slight|small|little)\\s+(?:\\w+\\s+)?(?:pain|ache|headache|backache|sprain)|\\bkashi\\b|\\bs(?:h)?ordi\\b|কাশি|সর্দি|(?:হালকা|সামান্য|অল্প)\\s*(?:\\S+\\s+)?(?:ব্যথা|ব্যাথা)");
const ROUTINE = rx("\\bfollow[\\s-]?up\\b|\\brefills?\\b|\\bprescription\\b|\\breport\\s+(?:dekhano|review)\\b|ফলো\\s*-?\\s*আপ|প্রেসক্রিপশন|রিফিল|ওষুধ\\s*শেষ|রিপোর্ট\\s*দেখা");

const NEG_BEFORE = /(?:\b(?:no|not having|without|denies|den(?:y|ying)|never had|(?:does not|doesn't|do not|don't) have)\s+(?:any\s+)?(?:(?:\w+\s+){1,2}(?:or|nor)\s+)*)$/iu;
const NEG_AFTER = new RegExp("^\\s*(?:একদম\\s*)?(?:নেই|নাই|হয়নি|ছিল\\s*না|হচ্ছে\\s*না|nei\\b|nai\\b)".normalize("NFC"), "iu");

/** True when the pattern appears at least once and is not directly denied ("no chest pain", "জ্বর নেই"). */
export function mentions(text: string, pattern: RegExp): boolean {
  for (const m of text.matchAll(pattern)) {
    const before = text.slice(Math.max(0, m.index - 60), m.index);
    const after = text.slice(m.index + m[0].length, m.index + m[0].length + 20);
    if (!NEG_BEFORE.test(before) && !NEG_AFTER.test(after)) return true;
  }
  return false;
}

export const roundTemp = (t: number) => Math.round(t * 10) / 10;
export const vitalsMissing = (v: Vitals) => v.tempC === null || v.pulse === null || v.spo2 === null;

/** Every stored rule that matches, most urgent first. This is the retrieval step. */
export function matchRules({ symptomText, ageBand, vitals }: TriageInput): Rule[] {
  const text = symptomText.normalize("NFC").replace(/[’‘]/g, "'");
  const temp = vitals.tempC === null ? null : roundTemp(vitals.tempC);
  const hit: Record<string, boolean> = {
    R1: mentions(text, CHEST_PAIN),
    R2: vitals.spo2 !== null && vitals.spo2 < 92,
    R3: mentions(text, BREATH),
    R4: mentions(text, FAINT),
    R5: temp !== null && temp >= 39.5,
    R6: mentions(text, PREGNANT) && mentions(text, BLEED_OR_PAIN),
    R7: ageBand === "0-4" && temp !== null && temp >= 38.5,
    R8: mentions(text, VOMIT),
    R9: ageBand === "65+" && ((temp !== null && temp >= 38) || mentions(text, FEVER)),
    R10: temp !== null && temp >= 38 && temp <= 39.4,
    R11: mentions(text, MINOR),
    R12: mentions(text, ROUTINE),
  };
  return RULES.filter((r) => hit[r.id]).sort((a, b) => a.level - b.level);
}

/** Rules a model may cite: everything whose measured conditions are not already ruled out. */
export function candidateRules(input: TriageInput): Rule[] {
  const matched = new Set(matchRules(input).map((r) => r.id));
  return RULES.filter((r) => matched.has(r.id) || r.basis === "text" || (r.id === "R9" && input.ageBand === "65+"));
}
