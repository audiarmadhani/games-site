// Turns games.json into the front page. The first game on the list is the big one.
import { existsSync } from "node:fs";
import { join } from "node:path";

const safe = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const COLOUR = /^#[0-9a-f]{6}$/i, FOCUS = /^\d+% \d+%$/;

/** What is wrong with the list, in words. Empty when all is well. */
export function problems(games, assets) {
  const seen = new Set();
  return games.flatMap((g, i) => {
    const name = g.id ?? `game ${i + 1}`, bad = [], need = (ok, what) => { if (!ok) bad.push(`${name}: ${what}`); };
    need(/^[a-z0-9-]+$/.test(g.id ?? ""), '"id" must be the game\'s folder name, in small letters, digits and dashes'); need(g.id !== "assets", '"assets" is taken by the front page');
    need(!seen.has(g.id), "is on the list twice"); seen.add(g.id);
    for (const k of ["title", "text"]) need(typeof g[k] === "string" && g[k].trim(), `needs "${k}"`);
    need(Array.isArray(g.controls) && g.controls.length && g.controls.every((c) => Array.isArray(c) && c.length === 2), '"controls" must look like [["A D", "steer"]]');
    need(g.picture && existsSync(join(assets, g.picture)), `needs a "picture" that is in site/assets/ (${g.picture ?? "none given"})`);
    for (const k of ["dark", "button"]) need(COLOUR.test(g[k] ?? ""), `"${k}" must be a colour such as #1c1a26`);
    need(g.focus === undefined || FOCUS.test(g.focus), '"focus" must look like "50% 60%"');
    return bad;
  });
}

const panel = (g, bytes, first) => `  <a class="game${first ? " first" : ""}" href="${g.id}/" style="--dark: ${g.dark}; --button: ${g.button}; --focus: ${g.focus ?? "50% 50%"}">
    <img src="assets/${safe(g.picture)}" alt="" ${first ? 'fetchpriority="high"' : 'loading="lazy"'}>
    <div class="about">
      <h2>${safe(g.title)}</h2>
      <p>${safe(g.text)}</p>
      <p class="keys">${g.controls.map(([keys, does]) => `<span>${keys.split(" ").map((k) => `<kbd>${safe(k)}</kbd>`).join(" ")} ${safe(does)}</span>`).join(" ")}</p>
      <p class="go"><b>Play ${safe(g.title)}</b> ${Math.max(1, Math.round(bytes / 1e6))} MB</p>
    </div>
  </a>`;

/** `bytes` holds each built game's size by id. */
export const render = (template, games, bytes) => template.replace("<!-- games -->", () => games.map((g, i) => panel(g, bytes[g.id], i === 0)).join("\n"));
