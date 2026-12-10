// Serves the browser, and the Field Guide's probes beside it, read-only, so the picture can show the models
// the probes build. Run from anywhere: node library/browser/serve.mjs, then open http://localhost:8767.
// PORT=... picks another port. The browser still works from any plain server; it just has no probes there.
//
//   /                 this folder
//   /probes/          field-guide/probes/, as it is: each probe's spec.json and build.js, and their shared code
//   /probes/index.json  made here, never saved: the probes that have a build.js
//   /experiments/     experiments/, as it is, read-only: the spec-weight models show in the browser (js/experiments.js)
//
// Nothing is cached, so a probe rebuilt by its session shows on the next reload.
import { createServer } from 'node:http';
import { readFile, readdir, stat } from 'node:fs/promises';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const probes = resolve(here, '../../field-guide/probes');
const experiments = resolve(here, '../../experiments');
const port = Number(process.env.PORT) || 8767;
const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.md': 'text/markdown', '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2',
};

const send = (response, code, body, type = 'text/plain') => {
  response.writeHead(code, { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'no-store' });
  response.end(body);
};

async function probeList() {
  const found = [];
  for (const entry of await readdir(probes, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === 'tools') continue;
    try {
      await stat(join(probes, entry.name, 'build.js'));
      found.push(entry.name);
    } catch {}
  }
  return found;
}

createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') return send(response, 405, 'Read only');
  const path = decodeURIComponent(new URL(request.url, 'http://here').pathname);
  if (path.split('/').some(part => part.startsWith('.'))) return send(response, 403, 'Not allowed');
  if (path === '/probes/index.json') return send(response, 200, JSON.stringify(await probeList().catch(() => [])), 'application/json');

  const [base, rest] = path.startsWith('/probes/') ? [probes, path.slice('/probes/'.length)]
    : path.startsWith('/experiments/') ? [experiments, path.slice('/experiments/'.length)] : [here, path.slice(1)];
  let file = resolve(base, rest || 'index.html');
  if (file !== base && !file.startsWith(base + sep)) return send(response, 403, 'Not allowed');
  try {
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    response.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    response.end(await readFile(file));
  } catch {
    send(response, 404, 'Not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`Library browser, with the probes: http://localhost:${port}`));
