import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage({
    viewport: { width: 360, height: 800 },
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  page.setDefaultTimeout(8000);
  await page.clock.setFixedTime(new Date(2026, 11, 22, 13)); // Tuesday
  await page.goto(process.argv[2] || "http://localhost:5178");
  await page.getByText("What would you like to start?").waitFor();
  await page.evaluate(() => {
    const habit = {
      id: "42",
      name: "Stretch",
      icon: 1,
      color: 1,
      rules: [{ from: "2026-12-19", mode: "days", days: [1, 5], count: 2 }],
      log: ["2026-12-19"],
    };
    localStorage.setItem(
      "CapacitorStorage.orvi1",
      JSON.stringify({ demo: false, habits: [habit] }),
    );
  });
  await page.reload();
  const check = page.getByRole("checkbox", { name: "Stretch" });
  const flame = page.locator(".row .run");
  async function expectRun(n) {
    await flame.locator("svg").waitFor({ state: "visible" });
    assert.equal(await flame.innerText(), String(n));
  }
  await check.waitFor();
  await expectRun(1);
  await check.click();
  await expectRun(2);
  console.log("Tuesday shows two after Saturday");
  await page.getByRole("button", { name: "Previous week" }).click();
  await page.locator(".strip button").filter({ hasText: "Sat" }).click();
  await check.waitFor();
  await expectRun(1);
  await check.click();
  await flame.waitFor({ state: "detached" });
  await check.click();
  await expectRun(1);
  await page.locator(".habitActions button").getByText("Today").click();
  await expectRun(2);
  await page.clock.setFixedTime(new Date(2026, 11, 23, 13));
  await page.reload();
  await page.locator(".strip button").filter({ hasText: "Tue" }).click();
  await expectRun(2);
  await check.click();
  await flame.waitFor({ state: "detached" });
  await check.click();
  await expectRun(2);
  console.log("Historical check-ins show the streak as of the selected day");
} finally {
  await browser.close();
}
