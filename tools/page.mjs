// node tools/page.mjs   Pictures of the front page: several sizes, and with more games than there are today (copies of the real ones). Fails if anything sticks out.
// Expects `node serve.mjs 5400 /games/`.
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(new URL("../../ridgeline/package.json", import.meta.url))("playwright-core");
const shots = fileURLToPath(new URL("../shots/", import.meta.url)), browser = await chromium.launch({ channel: "chrome", headless: true });
const stop = setTimeout(() => browser.close().finally(() => process.exit(1)), 60000);
let bad = 0;
try {
  for (const [name, width, height, count, hover] of [["now", 1440, 860], ["hover", 1440, 860, 0, "[href='ridgeline/']"], ["six", 1440, 860, 6], ["eight", 1920, 1080, 8], ["laptop", 1024, 700, 5], ["phone", 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: name === "phone", isMobile: name === "phone" });
    page.on("response", (r) => { if (r.status() >= 400) { bad++; console.log(r.status(), r.url()); } });
    await page.goto("http://localhost:5400/games/"); await page.evaluate(() => document.fonts.ready);
    if (count) await page.evaluate((n) => { const main = document.querySelector("main"), tiles = [...main.querySelectorAll(".game:not(.first)")]; for (let i = 0; main.children.length < n; i++) main.append(tiles[i % tiles.length].cloneNode(true)); }, count);
    if (hover) { await page.hover(hover); await page.waitForTimeout(1200); }
    const out = await page.evaluate(() => [...document.querySelectorAll(".about > *, header > *")].filter((e) => { const box = (e.closest(".game") ?? document.body).getBoundingClientRect(), range = document.createRange(); range.selectNodeContents(e); return range.getBoundingClientRect().right > box.right + 1; }).map((e) => e.textContent.slice(0, 30)));
    if (out.length) { bad++; console.log(name, "sticks out:", out); }
    console.log(name, "page height", await page.evaluate(() => document.documentElement.scrollHeight), "of", height);
    await page.evaluate(async () => { for (const i of document.images) i.loading = "eager"; await Promise.all([...document.images].map((i) => i.decode())); });
    await page.screenshot({ path: `${shots}page-${name}.png`, fullPage: true }); await page.close();
  }
} finally { clearTimeout(stop); await browser.close(); }
process.exit(bad ? 1 : 0);
