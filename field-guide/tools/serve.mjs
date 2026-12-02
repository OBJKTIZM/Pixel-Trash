// Serves this folder on this computer only, so examples can load models.
// Usage: node tools/serve.mjs   then open http://localhost:4173
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { dirname, extname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.env.PORT) || 4173;
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".md": "text/markdown; charset=utf-8",
  ".webp": "image/webp", ".glb": "model/gltf-binary", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8",
};

createServer(async (req, res) => {
  const send = (code, text) => { res.writeHead(code, { "content-type": "text/plain" }); res.end(text); };
  try {
    const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (path === "/") { res.writeHead(302, { location: "/site/" }); return res.end(); }
    let file = join(root, path);
    if (!file.startsWith(root + sep) || path.split("/").some((p) => p.startsWith("."))) return send(403, "Not allowed");
    if ((await stat(file)).isDirectory()) {
      if (!path.endsWith("/")) { res.writeHead(302, { location: path + "/" }); return res.end(); }
      file = join(file, "index.html");
    }
    const body = await readFile(file);
    res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream", "cache-control": "no-store" });
    res.end(body);
  } catch { send(404, "Not found"); }
}).listen(port, "localhost", () => console.log(`Field Guide: http://localhost:${port}`));
