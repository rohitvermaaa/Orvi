import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "msedge" });
async function start() {
  const p = await b.newPage();
  p.setDefaultTimeout(15000);
  p.on("pageerror", console.error);
  await p.goto("http://127.0.0.1:5182");
  return p;
}
async function login(p, email) {
  await p.getByLabel("Account", { exact: true }).click();
  const popup = p.waitForEvent("popup");
  await p.getByText("Continue with Google").click();
  const q = await popup;
  await q.waitForLoadState();
  await q.getByText("Add new account").waitFor();

  if (await q.getByText(email, { exact: false }).count())
    await q.getByText(email, { exact: false }).first().click();
  else {
    await q.getByText("Add new account").click();
    await q.getByRole("textbox").first().fill(email);
    await q.getByRole("button", { name: "Sign in with Google.com" }).click();
  }
  await q.waitForEvent("close", { timeout: 9000 }).catch(async () => {
    if (!q.isClosed()) console.log(await q.locator("body").ariaSnapshot());
  });
  await p
    .waitForSelector("body:not(:has(dialog[open])) header")
    .catch(async (e) => {
      console.log(await p.locator("body").innerText());
      throw e;
    });
}
try {
  const a = await start(),
    email = "test" + Date.now() + "@example.com";
  await a.getByText("New habit", { exact: true }).first().click();
  await a.locator("input").first().fill("Swim");
  await a.getByText("Create habit").click();
  await login(a, email);
  await a.getByLabel("Account", { exact: true }).click();
  await a.getByText(/Copy 1 guest/).click();
  await a.getByRole("checkbox", { name: "Swim" }).click();
  await a.waitForSelector("[aria-checked=true]");
  const second = await start();
  await login(second, email);
  await second.waitForSelector("[aria-checked=true]");
  await second.getByRole("checkbox", { name: "Swim" }).click();
  await a.waitForSelector("[aria-checked=false]");
  await a.getByLabel("Account", { exact: true }).click();
  await a.getByText("Reset Orvi", { exact: true }).click();
  await a.getByText("Reset permanently").click();
  await a.getByText("What would you like to start?").waitFor();
  await second.getByText("What would you like to start?").waitFor();
  await a.getByLabel("Account", { exact: true }).click();
  await a.getByText(email, { exact: true }).waitFor();
  await a.getByText("Sign out", { exact: true }).click();
  await a.waitForSelector("article");
  assert.equal(await a.getByRole("checkbox").count(), 1);
  await login(a, email);
  await a.getByText("What would you like to start?").waitFor();
  const third = await start();
  await login(third, "other" + email);
  await third.getByText("What would you like to start?").waitFor();
  console.log(
    "Guest import, two-way sync, cloud reset, re-login, sign-out and isolated accounts passed",
  );
} finally {
  await b.close();
}
