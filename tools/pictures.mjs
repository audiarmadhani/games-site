// node tools/pictures.mjs <steepside|ridgeline|sideways|tidemark>   Clean front-page pictures without the on-screen display.
// Steepside, Ridgeline and Tidemark need their dev servers, Sideways needs `node serve.mjs 5400 /games/`.
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(new URL("../../ridgeline/package.json", import.meta.url))("playwright-core");
const [game] = process.argv.slice(2), shots = fileURLToPath(new URL("../shots/", import.meta.url));
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--enable-unsafe-webgpu", "--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu", "--mute-audio"] });
const stop = setTimeout(() => { console.log("TIMEOUT"); browser.close().finally(() => process.exit(1)); }, 100000);
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } }); page.on("pageerror", (e) => console.log(e.message));
  if (game === "steepside") {
    await page.goto("http://localhost:5341/?debug&still&auto&seed=1"); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
    await page.addStyleTag({ content: "#hud{display:none!important}" });
    await page.evaluate(async () => { await window.__g.go(true); }); await page.waitForTimeout(900); let at = 0;
    for (const s of [24, 51, 80]) { await page.evaluate((d) => { const g = window.__g; g.skip(d - 0.6); for (let i = 0; i < 36; i++) g.tickAll(1 / 60); }, s - at); at = s; await page.screenshot({ path: `${shots}pic-steepside-${s}.png` }); console.log(s); }
  } else if (game === "sideways") {
    await page.goto("http://localhost:5400/games/sideways/"); await page.waitForSelector("button.start", { timeout: 40000 }); await page.waitForTimeout(1500);
    const track = process.argv[3] ?? "Maple Ridge";
    await page.evaluate((t) => [...document.querySelectorAll("button")].find((b) => b.textContent.includes(t))?.click(), track); await page.waitForTimeout(2500);
    await page.evaluate(() => document.querySelector("button.start").click()); await page.waitForTimeout(4500); await page.addStyleTag({ content: "#ui{display:none!important}" });
    await page.keyboard.down("KeyW");
    for (let n = 1; n <= 9; n++) { await page.waitForTimeout(450); await page.screenshot({ path: `${shots}pic-sideways-${track[0]}${n}.png` }); }
  } else if (game === "tidemark") {
    const { hands } = await import("../../tidemark/tools/hands.mjs"), { plans } = await import("../../tidemark/tools/plans.mjs");
    await page.goto("http://localhost:5331/?dpr=1.5"); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
    await page.addStyleTag({ content: "#hud{display:none!important}" }); await page.evaluate(hands); await page.evaluate(plans);
    await page.evaluate(async () => { const { game } = window.game; game.fresh(); await window.hands.play(12); await window.plans.castle(); game.phase = "won"; game.onward(); await window.hands.play(6); await window.plans.castle(); game.tide = 2; game.send(); });
    for (const t of [14, 17, 20, 23]) {
      await page.evaluate(async (t) => { while (window.game.game.t < t) await window.hands.play(6); }, t);
      for (const [name, want] of Object.entries({ near: { x: 10.2, z: 8.4, far: 12, tilt: 0.6, turn: -0.4 }, wide: { x: 10.6, z: 8.6, far: 17, tilt: 0.7, turn: -0.4 } })) {
        await page.evaluate(async (want) => { const g = window.game; Object.assign(g.view.want, want); g.view.snap(); g.view.update(0); for (let n = 0; n < 20; n++) g.show(1 / 30); g.draw(); await g.renderer.backend.device.queue.onSubmittedWorkDone(); g.draw(); }, want);
        await page.waitForTimeout(60); await page.screenshot({ path: `${shots}pic-tidemark-${name}-${t}.png` });
      }
      console.log(t);
    }
  } else {
    await page.goto("http://localhost:5317/?map=valley&car=wagon&dpr=1&chase=1"); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
    await page.addStyleTag({ content: ".hud{display:none!important}" });
    await page.evaluate(async () => { const g = window.__game; g.stop(); g.follow(); g.chase.aim(0.35, 0.2, 11); for (let i = 0; i < 150; i++) { g.driver.update({ steer: 0, throttle: 0.8, brake: 0, handbrake: false }, 1 / 60); g.chase.update(g.driver.view, [0, 0], 1 / 60); } for (let i = 0; i < 3; i++) { g.draw(); await new Promise((r) => setTimeout(r, 90)); } });
    await page.screenshot({ path: `${shots}pic-ridgeline.png` });
  }
} finally { clearTimeout(stop); await browser.close(); }
