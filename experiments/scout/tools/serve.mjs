// A static, read-only server for the scout experiment's stage page. Serves this repo from its root.
// Copied from spec-weight's tools (2026-12-07) with the pack and the ratings left out. PORT (default 4191) can be set.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const repo = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css", ".glb": "model/gltf-binary" };

export function serve(port = +(process.env.PORT || 4191)) {
  const server = createServer(async (req, res) => {
    let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (path.endsWith("/")) path += "index.html";
    if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405).end(); return; }
    const file = normalize(join(repo, path.slice(1)));
    if (!file.startsWith(repo) || path.split("/").some((part) => part.startsWith("."))) { res.writeHead(403).end(); return; }
    try {
      const body = await readFile(file);
      res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream", "cache-control": "no-store" }).end(body);
    } catch { res.writeHead(404).end(); }
  });
  return new Promise((ok) => server.listen(port, () => ok(server)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await serve();
  console.log(`Sheets: http://localhost:${process.env.PORT || 4191}/experiments/scout/tools/stage.html`);
  console.log(`Stage:  http://localhost:${process.env.PORT || 4191}/experiments/scout/tools/stage.html`);
}
