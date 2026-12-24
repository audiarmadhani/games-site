// node tools/page.mjs   Pictures of the front page: wide at rest, wide with a game hovered, small laptop, phone. Fails if anything sticks out.
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(new URL("../../ridgeline/package.json", import.meta.url))("playwright-core");
const shots = fileURLToPath(new URL("../shots/", import.meta.url)), browser = await chromium.launch({ channel: "chrome", headless: true });
const stop = setTimeout(() => browser.close().finally(() => process.exit(1)), 60000);
let bad = 0;
try {
  for (const [name, width, height, hover] of [["rest", 1440, 860], ["hover", 1440, 860, ".ridgeline"], ["laptop", 1024, 700, ".steepside"], ["phone", 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: name === "phone", isMobile: name === "phone" });
    page.on("response", (r) => { if (r.status() >= 400) { bad++; console.log(r.status(), r.url()); } });
    await page.goto("http://localhost:5400/games/"); await page.evaluate(() => document.fonts.ready);
    if (hover) { await page.hover(hover); await page.waitForTimeout(1200); }
    const out = await page.evaluate(() => [...document.querySelectorAll(".about > *, header > *")].filter((e) => { const box = (e.closest(".game") ?? document.body).getBoundingClientRect(), range = document.createRange(); range.selectNodeContents(e); return range.getBoundingClientRect().right > box.right + 1; }).map((e) => e.textContent.slice(0, 30)));
    if (out.length) { bad++; console.log(name, "sticks out:", out); }
    console.log(name, "page height", await page.evaluate(() => document.documentElement.scrollHeight), "of", height);
    await page.screenshot({ path: `${shots}page-${name}.png`, fullPage: name === "phone" }); await page.close();
  }
} finally { clearTimeout(stop); await browser.close(); }
process.exit(bad ? 1 : 0);
