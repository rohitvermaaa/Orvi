import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(6500);
  await page.clock.setFixedTime(new Date(2026, 8, 30, 12));
  await page.goto(process.argv[2] || "http://localhost:5178");
  await page.locator(".hero .date").waitFor();
  await page.evaluate(() => document.fonts.ready);
  const inspect = () =>
    page.evaluate(() => {
      const hero = document.querySelector(".hero").getBoundingClientRect();
      const fields = [".date", "h1"].map((selector) => {
        const el = document.querySelector(".hero " + selector);
        const range = document.createRange();
        range.selectNodeContents(el);
        const textBoxes = [...range.getClientRects()].filter(
          (r) => r.width > 1,
        );
        return {
          text: el.innerText,
          lines:
            Math.max(...textBoxes.map((r) => r.top)) -
              Math.min(...textBoxes.map((r) => r.top)) <
            12,
          fits: el.getBoundingClientRect().right <= hero.right - 6,
        };
      });
      return {
        bottom: hero.bottom,
        fields,
        overflow: document.documentElement.scrollWidth > innerWidth,
      };
    });
  for (const width of [
    320, 360, 390, 430, 580, 581, 768, 780, 781, 930, 931, 1366,
  ]) {
    await page.setViewportSize({ width, height: 900 });
    const today = await inspect();
    assert.equal(today.fields[0].text, "Wednesday, September 30");
    await page.getByLabel("Previous week").click();
    const other = await inspect();
    assert.equal(other.fields[1].text, "September 23");
    for (const view of [today, other]) {
      assert(
        view.fields.every((f) => f.lines && f.fits) && !view.overflow,
        JSON.stringify({ width, view }),
      );
    }
    assert.equal(today.bottom, other.bottom, "Banner shifted at " + width);
    await page.getByLabel("Next week").click();
  }
  console.log("Passed 12 widths, both Today and historical dates");
} finally {
  await browser.close();
}
