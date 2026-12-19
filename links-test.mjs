import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "msedge" });
const url = process.argv[2] || "http://localhost:5178";
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.setDefaultTimeout(6000);
  await p.addInitScript(() =>
    Object.defineProperty(navigator, "share", { value: undefined }),
  );
  await p.goto(url);
  const empty = () => p.getByText("What would you like to start?").waitFor();
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await empty();
  assert.equal(await p.locator("article").count(), 0);
  for (let width of [320, 390, 820, 1366]) {
    await p.setViewportSize({ width, height: 844 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await p.getByText("Install Orvi", { exact: true }).waitFor();
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: "orvi-empty.png", animations: "disabled" });
  await click("Share");
  assert.equal(
    await p.locator("#orviLink").inputValue(),
    "https://useorvi.web.app/",
  );
  await click("Copy link");
  await p
    .getByRole("status")
    .filter({ hasText: /copied|Select Copy/ })
    .waitFor();
  await click("Close");
  await p.evaluate(() => {
    let e = new Event("beforeinstallprompt", { cancelable: true });
    e.prompt = () => (window.didPrompt = true);
    e.userChoice = Promise.resolve({ outcome: "accepted" });
    window.dispatchEvent(e);
  });
  await click("Install Orvi");
  assert(await p.evaluate(() => window.didPrompt));
  await click("Install Orvi");
  await p.locator("#orviLink").waitFor();
  await click("Close");
  await p.evaluate(() =>
    localStorage.setItem(
      "CapacitorStorage.orvi1",
      JSON.stringify({ demo: true, habits: [{ name: "Morning workout" }] }),
    ),
  );
  await p.reload();
  await empty();
  await click("New habit");
  await p.locator("input").first().fill("My walk");
  await click("Create habit");
  await p.getByRole("checkbox").waitFor();
  await p.waitForFunction(() =>
    localStorage.getItem("CapacitorStorage.orvi1").includes("My walk"),
  );
  await p.reload();
  await p.getByRole("checkbox", { name: "My walk" }).waitFor();
  console.log("PASS", url);
} finally {
  await b.close();
}
