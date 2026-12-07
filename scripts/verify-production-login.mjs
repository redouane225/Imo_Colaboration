import { readFileSync } from "node:fs";

import { chromium } from "playwright-core";

function readEnv(path, key) {
  const raw = readFileSync(path, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith(`${key}=`)) continue;
    let value = trimmed.slice(key.length + 1).trim();
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    return value;
  }
  return null;
}

const email = readEnv(".env", "PROFESSOR_EMAIL");
const password = readEnv(".env", "PROFESSOR_PASSWORD");
const name = readEnv(".env", "PROFESSOR_NAME") ?? "";
if (!email || !password) {
  console.error("Missing PROFESSOR_EMAIL or PROFESSOR_PASSWORD in .env");
  process.exit(1);
}

const base = "http://localhost:3000";
const chrome = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const browser = await chromium.launch({ executablePath: chrome, headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

function assert(condition, message) {
  if (!condition) throw new Error(`ASSERT: ${message}`);
  console.log(`ok - ${message}`);
}

await page.goto(`${base}/login`);
await page.waitForLoadState("networkidle");
assert(
  (await page.getByRole("button", { name: /bencadrement48@gmail\.com/ }).count()) === 0,
  "demo account shortcuts are hidden",
);

await page.locator("#email").fill(email);
await page.locator("#password").fill(password);
await page.locator('form:has(#email) button[type="submit"]').click();
await page.waitForURL(/\/dashboard/, { timeout: 30000 });
await page.waitForLoadState("networkidle");
assert(page.url().includes("/dashboard"), "real professor signed in");

const body = await page.textContent("body");
assert(
  body.includes(email) || (name.length > 0 && body.includes(name)),
  "professor identity is displayed",
);

await page.goto(`${base}/members`);
await page.waitForLoadState("networkidle");
const members = await page.textContent("body");
assert(members.includes(email), "members page lists the professor account");

await page.goto(`${base}/dashboard`);
await page.waitForLoadState("networkidle");
await page.screenshot({ path: "screenshots/production-dashboard.png", fullPage: true });

console.log("PRODUCTION LOGIN CHECK PASSED");
await browser.close();
