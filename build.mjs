// node build.mjs [game ...]   Builds the games side by side and puts them with the front page in dist/, ready to upload.
// With names, only those games are rebuilt; the rest of dist/ is kept. "page" remakes just the front page.
import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { problems, render } from "./page.mjs";

const here = fileURLToPath(new URL(".", import.meta.url)), out = join(here, "dist"), LIMIT = 25 * 1024 * 1024;
const all = JSON.parse(readFileSync(join(here, "games.json"), "utf8")), pageOnly = process.argv[2] === "page", wanted = pageOnly ? [] : process.argv.slice(2);
const wrong = problems(all, join(here, "site/assets"));
if (wrong.length) { console.error("games.json\n  " + wrong.join("\n  ")); process.exit(1); }
const unknown = wanted.filter((w) => !all.some((g) => g.id === w));
if (unknown.length) { console.error("No such game:", unknown.join(", ")); process.exit(1); }
const games = pageOnly ? [] : wanted.length ? all.filter((g) => wanted.includes(g.id)) : all;

const run = (cwd, bin, args) => new Promise((done, fail) => {
  let log = "";
  const p = spawn(join(cwd, "node_modules/.bin", bin), args, { cwd });
  p.stdout.on("data", (d) => (log += d)); p.stderr.on("data", (d) => (log += d));
  p.on("error", fail); p.on("close", (code) => (code ? fail(new Error(`${bin} failed in ${cwd}\n${log}`)) : done()));
});
const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));

mkdirSync(out, { recursive: true });
const results = await Promise.allSettled(games.map(async ({ id, leaveOut = [] }) => {
  const cwd = join(here, "..", id), to = join(out, id);
  // A relative base lets the game run from any folder of any host.
  await Promise.all([run(cwd, "tsc", ["--noEmit"]), run(cwd, "vite", ["build", "--base=./", `--outDir=${to}`, "--emptyOutDir", "--logLevel=warn"])]);
  for (const f of leaveOut) rmSync(join(to, f), { force: true });
}));
const failed = results.filter((r) => r.status === "rejected");
if (failed.length) { for (const f of failed) console.error(f.reason.message); process.exit(1); }

for (const e of readdirSync(out)) if (!all.some((g) => g.id === e)) rmSync(join(out, e), { recursive: true });
cpSync(join(here, "site"), out, { recursive: true });

const bytes = Object.fromEntries(all.map(({ id }) => [id, existsSync(join(out, id)) ? files(join(out, id)).reduce((n, f) => n + statSync(f).size, 0) : 0]));
for (const { id } of all) console.log(bytes[id] ? `${id}: ${(bytes[id] / 1e6).toFixed(1)} MB` : `${id}: not built yet, so it is left off the page`);
writeFileSync(join(out, "index.html"), render(readFileSync(join(here, "site/index.html"), "utf8"), all.filter((g) => bytes[g.id]), bytes));
// Vite puts a fingerprint in these file names, so browsers may keep them for good.
writeFileSync(join(out, "_headers"), all.map((g) => `/${g.id}/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n`).join("") + readFileSync(join(here, "site/_headers"), "utf8"));

const big = files(out).filter((f) => statSync(f).size > LIMIT);
if (big.length) { console.error("Over Cloudflare's 25 MiB per-file limit:", big.map((f) => relative(out, f)).join(", ")); process.exit(1); }
console.log(`${files(out).length} files in dist/`);
