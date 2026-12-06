// Makes the gallery's saved thumbnails (map part 6, proposed 2026-12-05). Until model files exist, each is
// drawn from the probe's build of the object's default version, by the browser itself (js/thumbnails.js) in a
// headless Chrome, and kept in thumbs/ under the export's name, with thumbs/index.json saying which file is
// whose and what it was made from. A thumbnail is made again when what it was made from changes: the
// probe's folder (its build and its copy of the spec), the probes' shared code, or the spec file. Run from
// anywhere:
//
//   node library/browser/thumbnails.mjs          only what is missing or out of date
//   node library/browser/thumbnails.mjs --all    every one again (after the way stills are drawn changes)
//
// It needs a Chrome: CHROME=/path/to/chrome picks one; otherwise Google Chrome, then a Chromium that
// Playwright keeps, are looked for. It starts this folder's server on a spare port and stops it after.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const probes = join(here, '../../field-guide/probes');
const specs = join(here, '../docs/specs');
const thumbs = join(here, 'thumbs');
const all = process.argv.includes('--all');
const PORT = 8790 + Math.floor(Math.random() * 100), DEBUG = PORT + 200;
const sleep = ms => new Promise(done => setTimeout(done, ms));

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const mac = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  if (existsSync(mac)) return mac;
  const cache = join(homedir(), 'Library/Caches/ms-playwright');
  const builds = existsSync(cache) ? readdirSync(cache).filter(name => name.startsWith('chromium-')).sort().reverse() : [];
  for (const build of builds) {
    for (const app of ['chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-linux/chrome']) {
      if (existsSync(join(cache, build, app))) return join(cache, build, app);
    }
  }
  throw new Error('No Chrome found: set CHROME=/path/to/chrome');
}

// What a thumbnail is made from, as one short hash: the probe's folder, the probes' shared code and the spec
const filesIn = folder => (existsSync(folder) ? readdirSync(folder, { recursive: true }).map(name => join(folder, name)).filter(file => statSync(file).isFile()).sort() : []);
function madeFrom(id) {
  const hash = createHash('sha1');
  const probe = join(probes, id.replaceAll('_', '-'));
  for (const file of [...filesIn(probe).filter(file => /\.(js|json)$/.test(file)), ...filesIn(join(probes, 'tools')), join(specs, id.replaceAll('_', '-') + '.md')]) {
    if (existsSync(file)) hash.update(file.slice(probes.length)).update(readFileSync(file));
  }
  return hash.digest('hex').slice(0, 12);
}

// The page, driven over the DevTools protocol
async function openPage(chrome) {
  const profile = mkdtempSync(join(tmpdir(), 'pixel-trash-thumbs-'));
  const browser = spawn(chrome, ['--headless=new', `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${profile}`, '--use-angle=swiftshader', '--enable-unsafe-swiftshader', 'about:blank'], { stdio: 'ignore' });
  let targets;
  for (let i = 0; i < 50 && !targets; i++) {
    try { targets = await (await fetch(`http://127.0.0.1:${DEBUG}/json`)).json(); } catch { await sleep(200); }
  }
  if (!targets) throw new Error('Chrome did not start');
  const socket = new WebSocket(targets.find(target => target.type === 'page').webSocketDebuggerUrl);
  await new Promise(done => socket.addEventListener('open', done));
  let id = 0;
  const waiting = new Map();
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    waiting.get(message.id)?.(message);
    waiting.delete(message.id);
  });
  const send = (method, params = {}) => new Promise(done => { const n = ++id; waiting.set(n, done); socket.send(JSON.stringify({ id: n, method, params })); });
  const run = async expression => {
    const { result } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || 'failed in the page');
    return result.result.value;
  };
  const close = async () => {
    socket.close();
    const gone = new Promise(done => browser.once('exit', done));
    browser.kill();
    await Promise.race([gone, sleep(3000)]);
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}   // a temporary folder: the system clears it anyway
  };
  return { send, run, close };
}

const server = spawn(process.execPath, [join(here, 'serve.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let page;
try {
  for (let i = 0; i < 50; i++) {
    try { await fetch(`http://127.0.0.1:${PORT}/`); break; } catch { await sleep(100); }
  }
  page = await openPage(findChrome());
  await page.send('Page.navigate', { url: `http://localhost:${PORT}/` });
  await sleep(2500);
  const ids = await page.run(`import('./js/specs-data.js').then(data => Object.keys(data.specs))`);

  mkdirSync(thumbs, { recursive: true });
  const indexFile = join(thumbs, 'index.json');
  const index = existsSync(indexFile) ? JSON.parse(readFileSync(indexFile, 'utf8')) : {};
  const old = index.objects || {};
  const objects = {};
  const counts = { made: 0, kept: 0, none: 0 };
  for (const id of ids) {
    const from = madeFrom(id);
    if (!all && old[id]?.from === from && existsSync(join(thumbs, old[id].file))) {
      objects[id] = old[id];
      counts.kept++;
      continue;
    }
    const made = await page.run(`import('./js/thumbnails.js').then(m => m.thumbnailOf(${JSON.stringify(id)}))`);
    if (!made) {
      counts.none++;
      continue;
    }
    writeFileSync(join(thumbs, made.file), Buffer.from(made.data.split(',')[1], 'base64'));
    objects[id] = { file: made.file, from };
    counts.made++;
    console.log('made', made.file);
  }
  // Pictures no longer anyone's go
  const kept = new Set(Object.values(objects).map(entry => entry.file));
  for (const file of readdirSync(thumbs)) {
    if (file.endsWith('.webp') && !kept.has(file)) {
      rmSync(join(thumbs, file));
      console.log('removed', file);
    }
  }
  writeFileSync(indexFile, JSON.stringify({ about: 'Made by thumbnails.mjs: each object\'s default version, from its probe. Don\'t edit by hand.', objects }, null, 2) + '\n');
  console.log(`${counts.made} made, ${counts.kept} already up to date, ${counts.none} with no model`);
} finally {
  await page?.close();
  server.kill();
}
