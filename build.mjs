// node build.mjs [game ...]   Builds the games side by side and puts them with the front page in dist/, ready to upload.
// With names, only those games are rebuilt; the rest of dist/ is kept. "page" copies just the front page.
import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url)), out = join(here, "dist"), LIMIT = 25 * 1024 * 1024;
const all = JSON.parse(readFileSync(join(here, "games.json"), "utf8")), pageOnly = process.argv[2] === "page", wanted = pageOnly ? [] : process.argv.slice(2);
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
const results = await Promise.allSettled(games.map(async ({ id, leaveOut }) => {
  const cwd = join(here, "..", id), to = join(out, id);
  // A relative base lets the game run from any folder of any host.
  await Promise.all([run(cwd, "tsc", ["--noEmit"]), run(cwd, "vite", ["build", "--base=./", `--outDir=${to}`, "--emptyOutDir", "--logLevel=warn"])]);
  for (const f of leaveOut) rmSync(join(to, f), { force: true });
}));
const failed = results.filter((r) => r.status === "rejected");
if (failed.length) { for (const f of failed) console.error(f.reason.message); process.exit(1); }

for (const e of readdirSync(out)) if (!all.some((g) => g.id === e)) rmSync(join(out, e), { recursive: true });
cpSync(join(here, "site"), out, { recursive: true });

for (const { id } of all) {
  const dir = join(out, id);
  if (!existsSync(dir)) { console.log(`${id}: not built yet`); continue; }
  console.log(`${id}: ${(files(dir).reduce((n, f) => n + statSync(f).size, 0) / 1e6).toFixed(1)} MB`);
}
const big = files(out).filter((f) => statSync(f).size > LIMIT);
if (big.length) { console.error("Over Cloudflare's 25 MiB per-file limit:", big.map((f) => relative(out, f)).join(", ")); process.exit(1); }
console.log(`${files(out).length} files in dist/`);
