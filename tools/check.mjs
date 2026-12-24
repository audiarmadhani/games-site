// node tools/check.mjs <game> [base url]   Starts a game from the finished site and drives it. Fails on a missing file or a page error.
// Expects `node serve.mjs 5400 /games/`, which puts the site in a subfolder. One browser at a time: run it through ../ridgeline/tools/slot.sh.
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(new URL("../../ridgeline/package.json", import.meta.url))("playwright-core");
const [game, base = "http://localhost:5400/games/"] = process.argv.slice(2), shots = fileURLToPath(new URL("../shots/", import.meta.url));

const hold = async (page, key, ms) => { await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key); };
const plays = {
  /** Any game that sets window.__ready once it runs, as the starter does. */
  async any(page) {
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); await hold(page, "KeyW", 1500); await hold(page, "KeyD", 700);
  },
  async sideways(page) {
    await page.waitForSelector("button.start", { timeout: 40000 }); await page.waitForTimeout(1500);
    await page.evaluate(() => document.querySelector("button.start").click()); // a real click waits for a quiet page, which a busy Mac never gives it
    await page.waitForTimeout(6000); await hold(page, "KeyW", 6000);
  },
  async steepside(page) {
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); await page.waitForTimeout(800);
    for (let i = 0; i < 3 && !(await page.evaluate(() => document.querySelector("#hud").classList.contains("on"))); i++) { await page.keyboard.press("Enter"); await page.waitForTimeout(1500); }
    await page.waitForTimeout(3000); await hold(page, "KeyW", 5000);
  },
  async ridgeline(page) {
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
    await hold(page, "KeyW", 4000); await page.screenshot({ path: `${shots}ridgeline-drive.jpg`, type: "jpeg", quality: 85 });
    await page.keyboard.press("KeyM"); await page.waitForTimeout(1200);
    const broken = await page.evaluate(() => [...document.querySelectorAll("#cars img")].filter((i) => !i.naturalWidth).length), names = await page.locator("#cars b").allTextContents();
    console.log("vehicles:", names.join(", "), "| pictures missing:", broken); if (broken) throw new Error("garage pictures missing");
  },
  async tidemark(page) {
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); await page.waitForTimeout(1500);
    const pail = () => page.locator("#store").innerText(), rub = async (x, y) => { await page.mouse.move(x, y); await page.waitForTimeout(400); await page.mouse.down(); for (let i = 0; i < 20; i++) { await page.mouse.move(x + Math.sin(i / 2) * 40, y + i * 2); await page.waitForTimeout(90); } await page.mouse.up(); await page.waitForTimeout(500); };
    const empty = await pail(); await page.keyboard.press("Digit1"); await rub(720, 420); const dug = await pail();
    await page.keyboard.press("Digit2"); await rub(560, 330); const piled = await pail();
    console.log("pail:", [empty, dug, piled].map((t) => t.replace(/\s+/g, " ")).join(" | ")); if (empty === dug || dug === piled) throw new Error("the sand does not answer the mouse");
    await page.click("#send"); await page.waitForTimeout(14000); await page.screenshot({ path: `${shots}tidemark-tide.jpg`, type: "jpeg", quality: 85 });
// a held tide moves straight on to the next one, a lost one shows a card
    await page.waitForFunction(() => document.querySelector("#card").open || document.querySelectorAll("#tides .done").length === 1, null, { timeout: 45000 });
    console.log("after the tide:", await page.evaluate(() => (document.querySelector("#card").open ? document.querySelector("#card h2").textContent : document.querySelector("#line").textContent)));
  },
};

const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--enable-unsafe-webgpu", "--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu", "--mute-audio"] });
const stop = setTimeout(() => { console.log(game, "TIMEOUT"); browser.close().finally(() => process.exit(1)); }, 85000);
const bad = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on("response", (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) bad.push(`${r.status()} ${r.url()}`); });
  page.on("requestfailed", (r) => bad.push(`failed ${r.url()}`));
  page.on("pageerror", (e) => bad.push(`error ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error" && !/favicon/.test(m.location().url)) bad.push(`console ${m.text().slice(0, 300)}`); });
  const t = Date.now(); await page.goto(`${base}${game}/`); await (plays[game] ?? plays.any)(page);
  await page.screenshot({ path: `${shots}${game}.jpg`, type: "jpeg", quality: 85 });
  console.log(game, bad.length ? "PROBLEMS" : "ok", `${((Date.now() - t) / 1000).toFixed(0)}s`);
} catch (e) { bad.push(String(e).slice(0, 400)); } finally { clearTimeout(stop); await browser.close(); }
if (bad.length) { console.log([...new Set(bad)].slice(0, 12).join("\n")); process.exit(1); }
