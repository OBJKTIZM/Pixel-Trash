// A static server for the experiment's stage page.
// Serves this repo from its root, and the owner's Trailer Park Simulator repo under /pack/.
// It writes one file, the blind sheets' ratings, and never touches the pack's repo.
// PORT (default 4190) and PACK (default: the folder beside this repo) can be set.
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const repo = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const RATINGS = "/experiments/spec-weight/sheets/ratings.json";
export const pack = resolve(process.env.PACK || join(repo, "../Trailer-Park-Simulator"));
const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".png": "image/png", ".css": "text/css", ".glb": "model/gltf-binary" };

export function serve(port = +(process.env.PORT || 4190)) {
  const server = createServer(async (req, res) => {
    let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (path.endsWith("/")) path += "index.html";
    // The one write: the blind sheets save the owner's ratings here, and nowhere else.
    if (req.method === "POST" && path === RATINGS) {
      let body = "";
      for await (const chunk of req) { body += chunk; if (body.length > 1e6) { res.writeHead(413).end(); return; } }
      try { JSON.parse(body); } catch { res.writeHead(400).end(); return; }
      await writeFile(join(repo, RATINGS.slice(1)), body + "\n");
      res.writeHead(204).end();
      return;
    }
    const [base, rest] = path.startsWith("/pack/") ? [pack, path.slice(6)] : [repo, path.slice(1)];
    const file = normalize(join(base, rest));
    if (!file.startsWith(base)) { res.writeHead(403).end(); return; }
    try {
      let body = await readFile(file);
      // The pack runs on Vite. Two of its features don't run in a plain browser, so its code is changed as it is sent (never on disk):
      // a JSON import gets its import attribute, and import.meta.env reads as a build with nothing turned on.
      if (base === pack && extname(file) === ".js")
        body = body.toString().replace(/(import\s+\w+\s+from\s+'[^']+\.json')/g, "$1 with { type: 'json' }").replace(/import\.meta\.env\.\w+/g, "false").replace(/import\.meta\.env/g, "({})");
      res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream", "cache-control": "no-store" }).end(body);
    } catch { res.writeHead(404).end(); }
  });
  return new Promise((ok) => server.listen(port, () => ok(server)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await serve();
  console.log(`Sheets: http://localhost:${process.env.PORT || 4190}/experiments/spec-weight/sheets/`);
  console.log(`Stage:  http://localhost:${process.env.PORT || 4190}/experiments/spec-weight/tools/stage.html`);
}
