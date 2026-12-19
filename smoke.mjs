import { sample, today } from "./dates.mjs";
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(12000);
  p.on("pageerror", console.error);
  await p.goto("http://localhost:5178");
  await p.getByText("What would you like to start?").waitFor();
  await p.evaluate(
    (habits) =>
      localStorage.setItem(
        "CapacitorStorage.orvi1",
        JSON.stringify({ demo: false, habits }),
      ),
    sample(today()),
  );
  await p.reload();
  await p.waitForSelector("article");
  await p.evaluate(() => document.fonts.ready);
  for (const width of [1280, 768, 390, 320]) {
    await p.setViewportSize({ width, height: 900 });
    await p.screenshot({ path: "orvi-" + width + ".png", fullPage: true });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  const click = (name) => p.getByText(name, { exact: true }).first().click();
  await p.setViewportSize({ width: 390, height: 844 });
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.getByLabel("Appearance").click();
  await click("Dark");
  await p.getByLabel("Iris").click();
  await click("Save preferences");
  await p.reload();
  await p.waitForSelector("body.night article");
  await p.screenshot({ path: "orvi-night.png" });
  await click("Progress");
  await p.getByLabel("Filter activity").selectOption("0");
  await p.setViewportSize({ width: 390, height: 1250 });
  await p.locator(".heat").screenshot({ path: "orvi-heat.png" });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.getByLabel("Previous year").click();
  await p.getByLabel("Next year").click();
  await p.locator(".tiles button").first().click();
  await p.waitForSelector(".zoomed");
  await p.locator(".heatFoot button").click();
  await click("Today");
  await p.getByLabel("Account", { exact: true }).click();
  await click("Continue as guest");
  await p.evaluate(() =>
    localStorage.setItem(
      "CapacitorStorage.orvi1",
      JSON.stringify({
        demo: false,
        habits: [],
        options: JSON.parse(localStorage.getItem("CapacitorStorage.orvi1"))
          .options,
      }),
    ),
  );
  await p.reload();
  await p.getByText("What would you like to start?").waitFor();
  await p.getByText("New habit", { exact: true }).first().click();
  await p.locator("input").first().fill("Walk");
  await p.getByLabel("Custom color").fill("#8390de");
  await click("Weekly goal");
  await p.locator(".weeklyPick").getByText("4", { exact: true }).click();
  await click("Create habit");
  assert.equal(await p.locator("article").count(), 1);
  await p.getByRole("checkbox").click();
  await p.waitForFunction(() =>
    localStorage.getItem("CapacitorStorage.orvi1")?.includes('"log":["'),
  );
  await p.reload();
  await p.waitForSelector("[aria-checked=true]");
  await click("Progress");
  await click("Monthly");
  await p.waitForSelector(".result");
  assert(await p.locator("body.night .result").count());
  assert.equal(
    await p
      .locator(".result")
      .evaluate((el) => el.style.getPropertyValue("--ink")),
    "#8390de",
  );
  await click("Calendar");
  await p.locator(".full .selected").click();
  await p.getByRole("checkbox").click();
  await p.waitForSelector("[aria-checked=false]");
  await p.getByLabel("Account", { exact: true }).click();
  assert.equal(await p.locator("input[type=file]").count(), 0);
  await click("Reset Orvi");
  await click("Cancel");
  await p.getByLabel("Close", { exact: true }).click();
  await p.getByText("0/4 this week", { exact: false }).waitFor();
  await p.getByLabel("Account", { exact: true }).click();
  await click("Reset Orvi");
  await click("Reset permanently");
  await p.getByText("What would you like to start?").waitFor();
  await p.reload();
  await p.getByText("What would you like to start?").waitFor();
  assert.equal(await p.locator("article,body.night").count(), 0);
  console.log("passed");
} finally {
  await browser.close();
}
