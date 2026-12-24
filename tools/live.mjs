// node tools/live.mjs [base url]   Compares every file in dist/ with the live site and lists the ones that differ. Run it before a deploy to see what would change, and after one to see that it arrived.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
const base = process.argv[2] ?? "https://snackpile.pages.dev/", out = fileURLToPath(new URL("../dist/", import.meta.url));
const queue = readdirSync(out, { recursive: true }).map((f) => join(out, f)).filter((f) => statSync(f).isFile()).map((f) => relative(out, f)).filter((f) => f !== "_headers"), total = queue.length;
const hash = (b) => createHash("sha1").update(b).digest("hex"), differs = [];
await Promise.all(Array.from({ length: 12 }, async () => {
  for (let f; (f = queue.pop()); ) {
    try {
      const r = await fetch(base + f.replace(/index\.html$/, "").replace(/\.html$/, "").split("/").map(encodeURIComponent).join("/"), { signal: AbortSignal.timeout(40000) });
      if (hash(Buffer.from(await r.arrayBuffer())) !== hash(readFileSync(join(out, f)))) differs.push(`${f} (${r.status})`);
    } catch (e) { differs.push(`${f} (${e.name})`); }
  }
}));
console.log(`${total} files compared, ${differs.length} differ`); if (differs.length) console.log(differs.sort().join("\n"));
