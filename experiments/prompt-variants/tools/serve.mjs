// A static server for the prompt-variants stage and sheets. Serves this repo from its root. Copied from scout (2026-12-09).
// It writes only the blind sheets' ratings files, and nowhere else. PORT (default 4192) can be set.
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const repo = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
// The blind sheets' ratings files: one for each round (2026-12-09).
const RATINGS = ["/experiments/prompt-variants/sheets/ratings.json", "/experiments/prompt-variants/sheets/ratings-2.json", "/experiments/prompt-variants/sheets/ratings-3.json", "/experiments/prompt-variants/sheets/ratings-4.json"];
const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css", ".glb": "model/gltf-binary" };

export function serve(port = +(process.env.PORT || 4192)) {
  const server = createServer(async (req, res) => {
    let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (path.endsWith("/")) path += "index.html";
    // The one write: the blind sheets save the owner's ratings here.
    if (req.method === "POST" && RATINGS.includes(path)) {
      let body = "";
      for await (const chunk of req) { body += chunk; if (body.length > 1e6) { res.writeHead(413).end(); return; } }
      try { JSON.parse(body); } catch { res.writeHead(400).end(); return; }
      await writeFile(join(repo, path.slice(1)), body + "\n");
      res.writeHead(204).end();
      return;
    }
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
  console.log(`Sheets: http://localhost:${process.env.PORT || 4192}/experiments/prompt-variants/sheets/`);
  console.log(`Stage:  http://localhost:${process.env.PORT || 4192}/experiments/prompt-variants/tools/stage.html`);
}
