import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge" });
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 890 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(6500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const check = (name) =>
    p.getByRole("checkbox", { name, exact: true }).click();
  const shot = (name) =>
    p.screenshot({ path: "orvi-" + name + ".png", animations: "disabled" });
  const initial = [
    {
      name: "Run",
      id: "12",
      log: ["2026-12-14"],
      rules: [{ from: "2026-11-01", mode: "flex", count: 3, days: [0, 2, 4] }],
      icon: 0,
      color: 0,
    },
    {
      name: "Read",
      id: "13",
      log: ["2026-12-15"],
      rules: [{ from: "2026-11-01", mode: "daily", count: 3, days: [0, 2, 4] }],
      icon: 1,
      color: 1,
    },
  ];
  await p.clock.setFixedTime(new Date(2026, 11, 16, 13));
  await p.goto(process.argv[2] || "http://localhost:5178");
  await p.getByText("What would you like to start?").waitFor();
  await p.evaluate(
    (habits) =>
      localStorage.setItem(
        "CapacitorStorage.orvi1",
        JSON.stringify({ demo: false, habits }),
      ),
    initial,
  );
  await p.reload();
  await p.getByText(/1\/3 this week/).waitFor();
  const hero = () => p.locator(".hero").innerText();
  const start = await hero();
  await check("Run");
  assert.equal(await hero(), start);
  await click("New habit");
  await p.locator("dialog input").first().fill("Stretch");
  await click("Weekly goal");
  await click("Times per week");
  await p.getByRole("spinbutton").fill("9");
  await click("Create habit");
  await click("Add session for Stretch");
  await click("Add session for Stretch");
  await p.getByText(/2\/9 this week/).waitFor();
  assert.equal(await hero(), start);
  await click("New habit");
  await click("Quit a habit");
  await p.locator("dialog input").first().fill("Smoking");
  await click("Create habit");
  await check("Smoking · stayed free");
  assert((await hero()).includes("50%"));
  await check("Read");
  await p.locator(".finishNote").waitFor();
  await p.reload();
  await p.getByText(/2\/9 this week/).waitFor();
  assert((await hero()).includes("100%"));
  await shot("daily-new");
  await click("Manage");
  await p.getByText("Take a Break", { exact: true }).click();
  await click("Choose habits");
  await p.locator("dialog").getByRole("checkbox", { name: "Read" }).click();
  await shot("break-setup");
  await click("Save break");
  await p.locator(".breakNotice").waitFor();
  assert.equal(await p.locator("article").count(), 3);
  await p.reload();
  await p.locator(".coast").waitFor();
  await shot("vacation");
  await click("Manage");
  await click("Resume now");
  await p.getByRole("checkbox", { name: "Read" }).waitFor();
  assert((await hero()).includes("100%"));
  const saved = await p.evaluate(() =>
    JSON.parse(localStorage.getItem("CapacitorStorage.orvi1")),
  );
  assert.deepEqual(saved.habits[0].rules, initial[0].rules);
  assert(saved.habits[1].log.includes("2026-12-15"));
  assert.deepEqual(errors, []);
  console.log(
    "Legacy guest, goals, quit, celebration, break and restore passed",
  );
} finally {
  await browser.close();
}
