import { sample, today } from "./dates.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "msedge" });
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(9000);
  p.on("pageerror", console.error);
  await p.clock.install({ time: new Date(2026, 11, 19, 21, 58, 0) });
  await p.goto("http://localhost:5178");
  await p.getByText("What would you like to start?").waitFor();
  await p.evaluate(
    (habits) =>
      localStorage.setItem(
        "CapacitorStorage.orvi1",
        JSON.stringify({ demo: false, habits }),
      ),
    sample("2026-12-19"),
  );
  await p.reload();
  const btn = (name) => p.getByRole("button", { name, exact: true }).click();
  await btn("Reminders and widgets");
  await btn("Widgets");
  for (const el of await p.locator(".quick").all()) await el.click();
  await btn("Save preferences");
  assert.equal(await p.locator(".quick").count(), 4);
  await p.screenshot({ path: "orvi-cards.png" });
  await p.locator(".q1").click();
  assert.equal(await p.locator("article [aria-checked=true]").count(), 3);
  await p
    .locator("article .name")
    .filter({ hasText: "Evening skincare" })
    .click();
  await p.locator(".reminderEdit summary").click();
  await btn("Add reminder");
  await p.getByLabel("Reminder time 1").fill("22:30");
  await p.getByLabel("Offset 1").selectOption("-30");
  await btn("Add reminder");
  await p.getByLabel("Offset 2").selectOption("custom");
  await p.getByLabel("Minutes", { exact: true }).fill("37");
  await p.getByLabel("Direction").selectOption("after");
  await btn("Save changes");
  await p.context().grantPermissions(["notifications"]);
  await btn("Reminders and widgets");
  await p.getByRole("switch").click();
  await p.screenshot({ path: "orvi-reminders.png" });
  await btn("Save preferences");
  await p.reload();
  await p.waitForSelector(".quick");
  await p.clock.fastForward(120000);
  await p.waitForSelector(".alertBar");
  assert.match(await p.locator(".alertBar").innerText(), /Evening skincare/);
  await btn("Dismiss");
  await p
    .locator("article .name")
    .filter({ hasText: "Evening skincare" })
    .click();
  assert.equal(await p.locator(".alarm").count(), 2);
  assert.equal(
    await p.getByLabel("Minutes", { exact: true }).inputValue(),
    "37",
  );
  assert.equal(await p.getByLabel("Direction").inputValue(), "after");
  await btn("Close");
  for (const w of [320, 390, 768, 1280]) {
    await p.setViewportSize({ width: w, height: 850 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  console.log(
    "Widgets, quick check-in, reminder editing, 10 pm notification, persistence and layout passed.",
  );
} finally {
  await b.close();
}
