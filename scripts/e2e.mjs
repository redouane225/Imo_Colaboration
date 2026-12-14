import { chromium } from "playwright-core";

const base = "http://localhost:3000";
const chrome = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

function assert(condition, message) {
  if (!condition) throw new Error(`ASSERT: ${message}`);
  console.log(`ok - ${message}`);
}

async function expectVisible(locator, message) {
  await locator.first().waitFor({ state: "visible", timeout: 20000 });
  console.log(`ok - ${message}`);
}

const browser = await chromium.launch({ executablePath: chrome, headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();

async function login(email, password) {
  await context.clearCookies();
  await page.goto(`${base}/login`);
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.locator('form:has(#email) button[type="submit"]').click();
  await page.waitForURL(/\/dashboard/, { timeout: 20000 });
  await page.waitForLoadState("networkidle");
  assert(page.url().includes("/dashboard"), `login ${email}`);
}

async function goto(path) {
  await page.goto(`${base}${path}`);
  await page.waitForLoadState("networkidle");
}

// 1. Student creates a task, starts it, and submits it.
await login("sara@imo.dz", "student123");
await goto("/tasks?new=1");
assert((await page.locator("select#assigneeId").count()) === 0, "student has no assignee picker");
assert(
  (await page.locator('input[type="hidden"][name="assigneeId"]').count()) === 1,
  "student task is assigned to the student",
);
assert((await page.locator('select[name="category"]').count()) === 0, "filters hidden while creating");
assert((await page.locator('select[name="categoryId"]').count()) === 1, "one category picker only");
const title = `Tâche e2e ${Date.now()}`;
await page.locator("#title").fill(title);
await page.locator("#categoryId").selectOption({ label: "DB" });
await page.locator("#description").fill("Créée par le test automatique.");
await page.locator("#dueAt").fill("2026-12-20T17:00");
await page.locator('button:has-text("Créer la tâche")').click();
await page.waitForURL(/\/tasks\/[^?]+\?ok=taskCreated/, { timeout: 20000 });
const taskUrl = page.url().split("?")[0];
assert(taskUrl.includes("/tasks/"), "task created and detail opened");
await expectVisible(page.getByText(title), "task title visible");

await page.locator('button:has-text("Marquer en cours")').click();
await page.waitForURL(/ok=statusUpdated/, { timeout: 20000 });
await expectVisible(page.getByText("En cours"), "task marked in progress");

await page.locator("#note").fill("Travail terminé et testé.");
await page.locator("#evidenceUrl").fill("https://example.com/work");
await page.locator('button:has-text("Soumettre le travail")').click();
await page.waitForURL(/ok=taskSubmitted/, { timeout: 20000 });
await expectVisible(page.getByText("Soumis"), "task submitted");

// 2. Professor approves it.
await login("professor@imo.dz", "prof1234");
await goto("/tasks?new=1");
const professorAssignees = await page.locator("#assigneeId option").allTextContents();
assert(professorAssignees.length === 3, "professor can assign to the three students");
assert(
  !professorAssignees.some((label) => label.includes("Pr. Amine Belkacem")),
  "professor is not an assignee option",
);
await goto(taskUrl.replace(base, ""));
await page.locator("#comment").fill("Travail vérifié par le test.");
await page.locator('button:has-text("Approuver")').click();
await page.waitForURL(/ok=taskReviewed/, { timeout: 20000 });
await expectVisible(page.getByText("Approuvé"), "task approved");

// 3. Professor opens the seeded meeting; confirmation is hard-blocked.
await goto("/meetings");
await Promise.all([
  page.waitForURL(/\/meetings\/[^?]+/, { timeout: 20000 }),
  page.locator('a:has-text("Revue du sprint 2")').first().click(),
]);
await page.waitForLoadState("networkidle");
const meetingUrl = page.url();
assert(meetingUrl.includes("/meetings/"), "meeting opened");
const confirmButton = page.locator('button:has-text("Confirmer la réunion")');
assert(await confirmButton.isDisabled(), "confirm blocked before all available");

// Accept Lina's suggested time -> proposal v2, responses reset.
await page.locator('button:has-text("Utiliser cet horaire")').first().click();
await page.waitForURL(/ok=meetingRescheduled/, { timeout: 20000 });
await expectVisible(page.getByText("Proposition v2"), "proposal v2 created");

// 4. Lina tries unavailable without comment, then with comment.
await login("lina@imo.dz", "student123");
await goto(meetingUrl.replace(base, ""));
await page.locator('input[name="response"][value="UNAVAILABLE"]').check();
await page.locator('button:has-text("Répondre")').click();
await page.waitForURL(/error=commentRequired/, { timeout: 20000 });
await expectVisible(
  page.locator(".alert-error", { hasText: "Un commentaire est obligatoire" }),
  "comment required for unavailable",
);

await page.locator('input[name="response"][value="UNAVAILABLE"]').check();
await page.locator("#comment").fill("Je ne suis pas disponible pour ce créneau.");
await page.locator('button:has-text("Répondre")').click();
await page.waitForURL(/ok=responseSaved/, { timeout: 20000 });
await expectVisible(page.getByText("Pas disponible"), "unavailable response saved");

// 5. Professor sees confirmation still blocked.
await login("professor@imo.dz", "prof1234");
await goto(meetingUrl.replace(base, ""));
assert(await page.locator('button:has-text("Confirmer la réunion")').isDisabled(), "confirm still blocked");

// 6. All three students respond Available.
for (const email of ["sara@imo.dz", "omar@imo.dz", "lina@imo.dz"]) {
  await login(email, "student123");
  await goto(meetingUrl.replace(base, ""));
  await page.locator('input[name="response"][value="AVAILABLE"]').check();
  await page.locator('button:has-text("Répondre")').click();
  await page.waitForURL(/ok=responseSaved/, { timeout: 20000 });
  await expectVisible(page.getByText("Disponible"), `${email} available`);
}

// 7. Professor confirms.
await login("professor@imo.dz", "prof1234");
await goto(meetingUrl.replace(base, ""));
const confirmNow = page.locator('button:has-text("Confirmer la réunion")');
assert(await confirmNow.isEnabled(), "confirm enabled when all available");
await confirmNow.click();
await page.waitForURL(/ok=meetingConfirmed/, { timeout: 20000 });
await expectVisible(page.getByText("Confirmée"), "meeting confirmed");

// 8. Student cannot see the schedule button.
await login("sara@imo.dz", "student123");
await goto("/meetings");
assert((await page.locator('a:has-text("Planifier une réunion")').count()) === 0, "student cannot schedule");

// 9. Password fields can be revealed and hidden again.
await goto("/settings");
const passwordToggles = page.locator('button[aria-label="Afficher le mot de passe"]');
assert((await passwordToggles.count()) === 3, "three password visibility toggles");
assert(
  (await page.locator("#newPassword").getAttribute("type")) === "password",
  "password hidden by default",
);
await passwordToggles.nth(1).click();
assert((await page.locator("#newPassword").getAttribute("type")) === "text", "password revealed");
await page.locator("#newPassword + button").click();
assert((await page.locator("#newPassword").getAttribute("type")) === "password", "password hidden again");

// 10. Language switch.
await goto("/dashboard");
await page.locator('button:has-text("English")').first().click();
await page.waitForLoadState("networkidle");
await expectVisible(page.getByText("Dashboard"), "English interface");
await page.locator('button:has-text("Français")').first().click();
await page.waitForLoadState("networkidle");
await expectVisible(page.getByText("Tableau de bord"), "French interface restored");

// 11. Professor resets a student's password; the student signs in with it.
await login("professor@imo.dz", "prof1234");
await goto("/members");
const linaRow = page.locator('div.rounded-xl:has-text("lina@imo.dz")').first();
await linaRow.locator("summary").click();
await linaRow.locator('input[name="password"]').fill("TempPass123");
await linaRow.locator('form:has(input[name="password"]) button[type="submit"]').click();
await page.waitForURL(/ok=passwordReset/, { timeout: 20000 });
await expectVisible(page.getByText("Mot de passe réinitialisé"), "password reset confirmed");
await login("lina@imo.dz", "TempPass123");
assert(page.url().includes("/dashboard"), "student signs in with the temporary password");

// 12. Invite acceptance page offers a password reveal.
await login("professor@imo.dz", "prof1234");
await goto("/members");
page.on("dialog", (dialog) => dialog.accept());
await page.locator('form:has(input[name="membershipId"]) button[type="submit"]').first().click();
await page.waitForURL(/ok=memberRemoved/, { timeout: 20000 });
await page.locator("#email").fill(`invite-${Date.now()}@imo.dz`);
await page.locator('form:has(#email) button[type="submit"]').click();
await page.waitForURL(/\/members\?invite=/, { timeout: 20000 });
const inviteLink = await page.locator('input[readonly][value*="/invite/"]').first().inputValue();
await context.clearCookies();
await goto(inviteLink.replace(base, ""));
assert(
  (await page.locator("#password").getAttribute("type")) === "password",
  "invite password hidden by default",
);
await page.locator('button[aria-label="Afficher le mot de passe"]').click();
assert((await page.locator("#password").getAttribute("type")) === "text", "invite password revealed");
console.log("E2E PASSED");
await browser.close();
