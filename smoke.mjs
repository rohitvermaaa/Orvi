import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(3500);
  p.on("pageerror", console.error);
  await p.goto("http://localhost:5178");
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
  await click("New habit");
  await p.locator("input").first().fill("Walk");
  await p.getByLabel("Custom color").fill("#8390de");
  await click("Per week");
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
  await click("Transfer habits");
  const download = p.waitForEvent("download");
  await click("Download habits");
  const file = await (await download).path();
  const other = await browser.newPage();
  await other.goto("http://localhost:5178");
  await other.getByLabel("Account", { exact: true }).click();
  await other.getByText("Transfer habits").click();
  await other.locator("input[type=file]").setInputFiles(file);
  await other
    .getByRole("checkbox", { name: "Walk" })
    .waitFor({ timeout: 4000 });
  console.log("passed");
} finally {
  await browser.close();
}
