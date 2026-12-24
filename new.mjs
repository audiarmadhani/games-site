// node new.mjs <id> "<Title>"   Starts a new game next to the others from template/. Prints what to add to games.json when it is ready for the site.
import { cpSync, existsSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const [id, title] = process.argv.slice(2);
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id ?? "") || id === "assets" || !title?.trim()) { console.error('Use: npm run new -- my-game "My Game"   (small letters, digits and dashes for the first one)'); process.exit(1); }
const to = fileURLToPath(new URL(`../${id}`, import.meta.url));
if (existsSync(to)) { console.error(`${to} is already there. Nothing was changed.`); process.exit(1); }

cpSync(fileURLToPath(new URL("template", import.meta.url)), to, { recursive: true });
renameSync(join(to, "gitignore"), join(to, ".gitignore"));
const html = title.trim().replace(/&/g, "&amp;").replace(/</g, "&lt;");
for (const f of readdirSync(to, { recursive: true, withFileTypes: true })) if (f.isFile()) {
  const path = join(f.parentPath, f.name), text = readFileSync(path, "utf8"), next = text.replaceAll("GAME_ID", id).replaceAll("GAME_TITLE", () => html);
  if (next !== text) writeFileSync(path, next);
}
const entry = { id, title: title.trim(), text: "One or two sentences about the game.", controls: [["W A S D", "move"], ["Space", "action"]], picture: `${id}.webp`, focus: "50% 50%", dark: "#1c1f26", button: "#f2ae4a" };
console.log(`Made ${to}\n\n  cd ${to} && npm install && npm run dev\n\nWhen it is ready for the site, put a picture at site/assets/${id}.webp and add this to games.json:\n\n${JSON.stringify(entry, null, 2)}`);
