// node serve.mjs [port] [prefix]   Serves dist/ the way a static host does. A prefix such as /games/ tests running from a subfolder.
import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("dist", import.meta.url)), port = +(process.argv[2] ?? 5400), prefix = process.argv[3] ?? "/";
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".glb": "model/gltf-binary" };
createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (!path.startsWith(prefix)) { res.writeHead(404).end("Not found"); return; }
  let file = join(root, normalize("/" + path.slice(prefix.length)));
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!path.endsWith("/")) { res.writeHead(308, { location: path + "/" }).end(); return; }
    file = join(file, "index.html");
  }
  if (!existsSync(file)) { res.writeHead(404).end("Not found"); return; }
  res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream", "content-length": statSync(file).size });
  createReadStream(file).pipe(res);
}).listen(port, "127.0.0.1", () => console.log(`http://localhost:${port}${prefix}`));
