// node tools/maps.mjs   Opens Ridgeline's other maps from the finished site. Fails on a missing file, a page error or a map that never starts.
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(new URL("../../ridgeline/package.json", import.meta.url))("playwright-core");
const shots = fileURLToPath(new URL("../shots/", import.meta.url)), base = process.argv[2] ?? "http://localhost:5400/games/";
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--enable-unsafe-webgpu", "--use-angle=metal", "--ignore-gpu-blocklist", "--mute-audio"] });
const stop = setTimeout(() => { console.log("TIMEOUT"); browser.close().finally(() => process.exit(1)); }, 150000), bad = [];
try {
  for (const map of ["forest", "jungle", "snow", "desert"]) {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } }), t = Date.now();
    page.on("response", (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) bad.push(`${map} ${r.status()} ${r.url()}`); });
    page.on("pageerror", (e) => bad.push(`${map} ${e.message}`));
    await page.goto(`${base}ridgeline/?map=${map}`); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
    await page.keyboard.down("KeyW"); await page.waitForTimeout(3000); await page.screenshot({ path: `${shots}map-${map}.png` });
    console.log(map, "started", ((Date.now() - t) / 1000).toFixed(0) + "s"); await page.close();
  }
} catch (e) { bad.push(String(e).slice(0, 300)); } finally { clearTimeout(stop); await browser.close(); }
if (bad.length) { console.log(bad.join("\n")); process.exit(1); }
