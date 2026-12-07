import { mkdirSync } from "node:fs";

import { chromium } from "playwright-core";

const base = "http://localhost:3000";
const chrome = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const outDir = "screenshots";
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ executablePath: chrome, headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();

function assert(condition, message) {
  if (!condition) throw new Error(`ASSERT: ${message}`);
  console.log(`ok - ${message}`);
}

await page.goto(`${base}/login`);
await page.waitForLoadState("networkidle");
await page.screenshot({ path: `${outDir}/login-light.png`, fullPage: true });
assert(!(await page.locator("html").getAttribute("class"))?.includes("dark"), "login starts in light theme");

// Sign in with the test account (demo quick-fill buttons may be disabled).
const email = process.env.TEST_EMAIL ?? "professor@imo.dz";
const password = process.env.TEST_PASSWORD ?? "prof1234";

// Toggle dark mode and verify persistence across reload.
await page.getByRole("button", { name: "Passer au thème sombre" }).first().click();
await page.waitForTimeout(400);
assert(await page.locator("html").evaluate((el) => el.classList.contains("dark")), "dark class applied");
await page.screenshot({ path: `${outDir}/login-dark.png`, fullPage: true });
await page.reload();
await page.waitForLoadState("networkidle");
assert(await page.locator("html").evaluate((el) => el.classList.contains("dark")), "dark theme persists after reload");

// Fill the form after the reload, then log in.
await page.locator("#email").fill(email);
await page.locator("#password").fill(password);
assert((await page.locator("#email").inputValue()) === email, "login email is filled");
await page.locator('form:has(#email) button[type="submit"]').click();
await page.waitForURL(/\/dashboard/, { timeout: 60000 });
await page.waitForLoadState("networkidle");
await page.evaluate(() => window.scrollTo(0, 0));
await page.screenshot({ path: `${outDir}/dashboard-dark.png` });

await page
  .getByRole("button", { name: "Passer au thème clair" })
  .first()
  .click();
await page.waitForTimeout(400);
assert(
  !(await page.locator("html").evaluate((el) => el.classList.contains("dark"))),
  "light theme restored",
);
await page.evaluate(() => window.scrollTo(0, 0));
await page.screenshot({ path: `${outDir}/dashboard-light.png` });

// Tasks page in both themes.
await page.goto(`${base}/tasks`);
await page.waitForLoadState("networkidle");
await page.screenshot({ path: `${outDir}/tasks-light.png` });
await page.getByRole("button", { name: "Passer au thème sombre" }).first().click();
await page.waitForTimeout(400);
await page.evaluate(() => window.scrollTo(0, 0));
await page.screenshot({ path: `${outDir}/tasks-dark.png` });

console.log("VISUAL CHECK PASSED");
await browser.close();
