import { expect, test as base, type Page } from "@playwright/test";
import { ALL_ROUTES } from "../../lib/routes";

const test = base.extend<{ errors: string[] }>({
  errors: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    page.on("pageerror", (e) => errors.push(e.message));
    await use(errors);
    expect(errors, "console errors").toEqual([]);
  }, { auto: true }],
});
const waits = async (page: Page) => (await page.getByTestId("wait").allTextContents()).map((t) => (t === "Next" ? 0 : parseInt(t)));
const suggest = async (page: Page, n: string) => {
  await page.goto("/app/triage");
  await page.getByRole("button", { name: new RegExp(`Patient ${n}`) }).click();
  await page.getByRole("button", { name: "Suggest level" }).click();
  await expect(page.getByTestId("suggestion")).toBeVisible({ timeout: 15_000 });
};

for (const route of ALL_ROUTES) {
  test(`route ${route}`, async ({ page }) => {
    const res = await page.goto(route);
    expect(res!.status()).toBe(200);
    await expect(page.locator("h1")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), "sideways scroll").toBeLessThanOrEqual(0);
    await page.getByText("Menu", { exact: true }).click();
    const hrefs = await page.getByRole("navigation", { name: "All pages" }).getByRole("link").evaluateAll((a) => a.map((x) => x.getAttribute("href")));
    expect(new Set(hrefs)).toEqual(new Set(ALL_ROUTES));
  });
}

test("F1 intake gives a serial and Awaiting triage", async ({ page }) => {
  await page.goto("/app/intake");
  await page.getByLabel("Sample patient").selectOption("4");
  await page.getByRole("button", { name: "Add to queue" }).click();
  const r = page.getByRole("region", { name: "Result" });
  await expect(r).toContainText("Serial 21");
  await expect(r).toContainText("Awaiting triage");
});
test("F2 Call next takes the most urgent patient and recalculates waits", async ({ page }) => {
  await page.goto("/app/queue");
  const first = page.getByTestId("queue-row").first();
  await expect(first).toHaveAttribute("data-level", "1");
  await expect(first).toContainText("Patient 05");
  const before = await waits(page);
  await page.getByRole("button", { name: "Call next" }).click();
  await expect(page.getByTestId("with-doctor").filter({ hasText: "Patient 05" })).toContainText("With doctor");
  const after = await waits(page);
  expect(after).toEqual(before.slice(0, -1));
  await expect(page.getByRole("button", { name: "Call next" })).toBeDisabled();
});
test("F3 suggestion shows level, rule and short reason", async ({ page }) => {
  await suggest(page, "02");
  const s = page.getByTestId("suggestion");
  await expect(s).toContainText("Level 1");
  await expect(s).toContainText("R1");
  await expect(page.getByTestId("source")).toHaveText(/^(AI model|Rule engine)$/);
  expect((await page.getByTestId("reason").textContent())!.trim().split(/\s+/).length).toBeLessThan(30);
  await expect(page.getByRole("alert").filter({ hasText: "Call the doctor now" })).toBeVisible();
});
test("F4 and F7 approval enters the queue and the audit trail", async ({ page }) => {
  await suggest(page, "02");
  await page.getByRole("button", { name: "Approve Level 1" }).click();
  await expect(page.getByRole("heading", { name: "Approved by Nurse" })).toBeVisible();
  await page.getByRole("link", { name: "Open live queue" }).click();
  await expect(page.getByTestId("queue-row").filter({ hasText: "Patient 02" })).toContainText("Approved by Nurse");
  await page.goto("/audit");
  const row = page.getByTestId("log-row").first();
  await expect(row).toContainText("Approved level for Patient 02");
  await expect(row.locator("td").nth(0)).toHaveText(/\d{2}:\d{2}:\d{2}/);
  await expect(row.locator("td").nth(1)).toHaveText("Admin");
  await expect(row.locator("td").nth(3)).toHaveText("R1");
  await expect(row.locator("td").nth(4)).toContainText("Level 1, Approved by Nurse");
});
test("F5 patient view in Bangla", async ({ page }) => {
  await page.goto("/app/status");
  await page.getByRole("button", { name: "বাংলা" }).click();
  const t = page.getByTestId("ticket");
  for (const s of ["সিরিয়াল", "আপনার অবস্থান", "আনুমানিক অপেক্ষা", "মিনিট"]) await expect(t).toContainText(s);
  await expect(t).toHaveText(/[০-৯]/);
  expect(await t.textContent()).not.toMatch(/[A-Za-z0-9]/);
});
test("F6 fewer doctors means longer waits", async ({ page }) => {
  await page.goto("/app/queue");
  await expect(page.getByTestId("wait").first()).toBeVisible();
  const before = await waits(page);
  await page.goto("/admin");
  await page.getByLabel("Active doctors").selectOption("1");
  await page.goto("/app/queue");
  await expect(page.getByTestId("wait").first()).toBeVisible();
  const after = await waits(page);
  expect(after.length).toBe(before.length);
  for (let i = 1; i < after.length; i++) expect(after[i]).toBeGreaterThan(before[i]);
  await page.goto("/admin");
  await page.getByLabel("Active doctors").selectOption("0");
  await page.goto("/app/queue");
  await expect(page.getByTestId("wait").first()).toHaveText("Paused");
});
test("F8 Run audit reports every check with evidence", async ({ page, errors }) => {
  // The audit sends one impossible reading on purpose and Chromium logs the 400, so only that line is allowed.
  await page.goto("/audit");
  await page.getByRole("button", { name: "Run audit" }).click();
  const r = page.getByTestId("audit-report");
  await expect(r).toContainText("13 of 13 checks passed", { timeout: 15_000 });
  for (const li of await r.locator("li").all()) expect((await li.locator("p").nth(1).textContent())!.length).toBeGreaterThan(5);
  expect(errors.filter((e) => !e.includes("status of 400"))).toEqual([]);
  expect(errors.length).toBeLessThanOrEqual(1);
  errors.length = 0;
});

test("User role cannot approve and is told why; demo entry and tour work", async ({ page }) => {
  await page.goto("/demo-user");
  await page.getByRole("button", { name: "Enter as User" }).click();
  await expect(page).toHaveURL(/\/app$/);
  const tour = page.getByRole("complementary", { name: "Guided tour" });
  await expect(tour).toContainText("Step 1 of 4");
  await tour.getByRole("button", { name: "Next step" }).click();
  await expect(page).toHaveURL(/triage/);
  await tour.getByRole("button", { name: "Skip tour" }).click();
  await expect(tour).toBeHidden();
  await suggest(page, "02");
  await expect(page.getByRole("button", { name: "Approve Level 1" })).toBeDisabled();
  await expect(page.getByText("Only an Approver or Admin can approve or set a level.")).toBeVisible();
  await page.goto("/admin");
  await expect(page.getByLabel("Active doctors")).toBeDisabled();
  await page.getByRole("button", { name: "Switch to Clinic manager" }).click();
  await expect(page.getByLabel("Active doctors")).toBeEnabled();
});
test("admin demo, AI switch and users are logged", async ({ page }) => {
  await page.goto("/demo-admin");
  await page.getByRole("button", { name: "Enter as Admin" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await page.getByRole("switch", { name: "AI agent" }).click();
  await expect(page.getByRole("switch", { name: "AI agent" })).toHaveAttribute("aria-checked", "false");
  await page.getByLabel("New person (job title or alias)").fill("Evening nurse");
  await page.getByRole("button", { name: "Add person" }).click();
  await expect(page.getByLabel("Role for Evening nurse")).toBeVisible();
  await page.getByRole("button", { name: "Deactivate Intake nurse" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Each role needs" })).toBeVisible();
  await page.goto("/audit");
  await expect(page.getByTestId("log-row").nth(0)).toContainText("Added user Evening nurse");
  await expect(page.getByTestId("log-row").nth(1)).toContainText("on to off");
});
test("no-show moves back 3 places, then closes", async ({ page }) => {
  await page.goto("/app/queue");
  await page.getByRole("button", { name: "Call next" }).click();
  const miss = page.getByRole("button", { name: /Patient 05 not present/ });
  await miss.click(); await miss.click();
  await expect(page.getByTestId("queue-row").nth(3)).toContainText("Patient 05");
  await expect(page.getByText("Waiting over 90 minutes. Review this patient.")).toBeVisible();
});
test("intake rejects impossible vitals; missing vitals block Level 4; unmatched goes to a nurse", async ({ page }) => {
  await page.goto("/app/intake");
  await page.getByLabel("Sample patient").selectOption("4");
  await page.getByLabel("SpO2 (percent)").fill("101");
  await page.getByRole("button", { name: "Add to queue" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "SpO2 must be between 0 and 100" })).toBeVisible();
  await suggest(page, "16");
  await expect(page.getByTestId("suggestion")).toContainText("Level 3");
  await expect(page.getByTestId("suggestion")).toContainText("Vitals needed");
  await expect(page.getByRole("button", { name: "Set Level 4" })).toBeDisabled();
  await suggest(page, "17");
  await expect(page.getByTestId("suggestion")).toContainText("No matching rule");
});
test("typed code is shown as text, and delete and reset work", async ({ page }) => {
  await page.goto("/app/intake");
  await page.getByLabel("Symptoms or reason for visit").fill("<img src=x onerror=alert(1)> cough");
  await page.getByRole("button", { name: "Add to queue" }).click();
  await page.getByRole("link", { name: "Go to triage" }).click();
  await expect(page.locator("blockquote")).toHaveText("<img src=x onerror=alert(1)> cough");
  await page.goto("/data");
  await page.getByRole("button", { name: "Delete my demo data" }).click();
  await page.getByRole("button", { name: "Yes, delete it" }).click();
  await page.goto("/app/queue");
  await expect(page.getByText("No approved patients are waiting.").first()).toBeVisible();
  await page.getByRole("button", { name: "Reset demo" }).click();
  await expect(page.getByTestId("queue-row").first()).toBeVisible();
});
test("keeps working when the server cannot be reached", async ({ page, errors }) => {
  await page.route("**/api/triage", (r) => r.abort());
  await suggest(page, "02");
  await expect(page.getByTestId("source")).toHaveText("Rule engine");
  await expect(page.getByText("The server could not be reached")).toBeVisible();
  // The blocked request is the point of this test, so its own network error is expected.
  expect(errors.every((e) => e.includes("ERR_FAILED"))).toBe(true);
  errors.length = 0;
});
