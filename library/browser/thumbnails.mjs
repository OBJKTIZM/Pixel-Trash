// Makes the gallery's saved thumbnails (map part 6, proposed 2026-12-05). Until model files exist, each is
// drawn from the probe's build of the object's default version, by the browser itself (js/thumbnails.js) in a
// headless Chrome, and kept in thumbs/ under the export's name, with thumbs/index.json saying which file is
// whose and what it was made from. A thumbnail is made again when what it was made from changes: the
// probe's folder (its build and its copy of the spec), the probes' shared code, or the spec file.
//
// The spec-weight experiment's models have theirs too (2026-12-07, the owner's ask: no gallery tile should
// build a 3D model on a phone just to show its picture). Each is made again when its own file changes: the
// bare model's code, the one shot's .glb, or, built to spec, the probe's folder and the probes' shared code.
// The scout experiment's too, since it went online (2026-12-07), the Litter picks among them, and the owner's
// pack models in pack/ (2026-12-08), each from its first look's file. Run from anywhere:
//
//   node library/browser/thumbnails.mjs          only what is missing or out of date
//   node library/browser/thumbnails.mjs --all    every one again (after the way stills are drawn changes)
//   node library/browser/thumbnails.mjs --check  only says which are missing or out of date, and changes nothing
//
// The site makes its own as it is published (.github/workflows/pages.yml runs this before copying the browser),
// so a probe or model pushed without its thumbnail still shows its own picture there (2026-12-08, the owner's
// ask). The ones made there aren't saved back here: running this here, and committing thumbs/, catches up.
//
// Each also has a 256 px copy in thumbs/256/ (2026-12-09, the owner's pick: the smallest tiles are about 110 to
// 150 px wide, and the copy weighs 40% of the 512 px one). It is made from the 512 px picture, again whenever
// that one is made, and thumbs/index.json marks it (small: true) so the page asks for it only where it exists.
//
// It needs a Chrome: CHROME=/path/to/chrome picks one; otherwise Google Chrome, then a Chromium that
// Playwright keeps, are looked for. On GitHub's machines (CI set) Chrome runs without its sandbox, which they
// don't allow. It starts this folder's server on a spare port and stops it after.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '../..');   // the repo: an experiment's files are named from here, as the page asks for them
const probes = join(here, '../../field-guide/probes');
const specs = join(here, '../docs/specs');
const thumbs = join(here, 'thumbs');
const all = process.argv.includes('--all');
const check = process.argv.includes('--check');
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
const probeFiles = name => [...filesIn(join(probes, name)).filter(file => /\.(js|json)$/.test(file)), ...filesIn(join(probes, 'tools'))];
function hashOf(files, extra = '', base = probes) {   // each file named from base: the probes' folder, as before
  const hash = createHash('sha1').update(extra);
  for (const file of files) {
    if (existsSync(file)) hash.update(file.slice(base.length)).update(readFileSync(file));
  }
  return hash.digest('hex').slice(0, 12);
}
const madeFrom = id => hashOf([...probeFiles(id.replaceAll('_', '-')), join(specs, id.replaceAll('_', '-') + '.md')]);
// An experiment's model: its code or file, or the probe that built it and the setting it was built at
const experimentMadeFrom = made => (made.probe
  ? hashOf(probeFiles(made.probe), `${made.variant}|${made.state}`)
  : made.pack ? hashOf([join(here, made.url)], '', here)   // a pack model's first look, in this folder's pack/
  : made.code?.startsWith('pack/') ? hashOf([join(here, made.code)], `seeded ${made.seed}`, here)   // the pack's code (pack/trailer-park/), its first copy's seed (js/models.js)
  : hashOf([join(root, made.code || made.url)], '', root));

// The page, driven over the DevTools protocol
async function openPage(chrome) {
  const profile = mkdtempSync(join(tmpdir(), 'pixel-trash-thumbs-'));
  const browser = spawn(chrome, ['--headless=new', `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${profile}`, '--use-angle=swiftshader', '--enable-unsafe-swiftshader', ...(process.env.CI ? ['--no-sandbox'] : []), 'about:blank'], { stdio: 'ignore' });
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
  const ids = await page.run(`import('./js/specs-index.js').then(data => Object.keys(data.specIndex))`);
  // The experiment's objects, once the page has read them in (js/experiments.js)
  const listExperiments = `import('./js/catalog.js').then(({ groups }) => groups.flatMap(group => group.categories.flatMap(category => category.objects))
    .filter(object => object.experiment)
    .map(({ id, experiment: made }) => ({ id, code: made.code || null, url: made.url || null, pack: !!made.looks && !made.trailerPark, seed: made.trailerPark ? made.seed : null, probe: made.probe || null, variant: made.result?.variant ?? null, state: made.result?.state ?? null })))`;
  let experiments = [];
  for (let i = 0; i < 20 && !experiments.length; i++) {
    experiments = await page.run(listExperiments);
    if (!experiments.length) await sleep(500);
  }
  const fromOf = new Map([...ids.map(id => [id, madeFrom(id)]), ...experiments.map(made => [made.id, experimentMadeFrom(made)])]);

  mkdirSync(thumbs, { recursive: true });
  const indexFile = join(thumbs, 'index.json');
  const index = existsSync(indexFile) ? JSON.parse(readFileSync(indexFile, 'utf8')) : {};
  const old = index.objects || {};
  const objects = {};
  const counts = { made: 0, kept: 0, none: 0 };
  const due = [];
  for (const [id, from] of fromOf) {
    if (!all && old[id]?.from === from && existsSync(join(thumbs, old[id].file))) {
      objects[id] = old[id];
      counts.kept++;
      continue;
    }
    if (check) {
      due.push(id);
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
  // The small copies: made again with their 512 px picture, or where one is missing
  const SMALL = await page.run(`import('./js/thumbnails.js').then(m => m.SMALL)`);
  const smallThumbs = join(thumbs, String(SMALL));
  const smallDue = Object.entries(objects).filter(([id, entry]) => all || !old[id] || old[id].file !== entry.file || old[id].from !== entry.from
    || !old[id].small || !existsSync(join(smallThumbs, entry.file)));
  if (check) {
    const both = [...new Set([...due, ...smallDue.map(([id]) => id)])];
    const toMake = [due.length && `${due.length} to make: ${due.join(', ')}`, smallDue.length && `${smallDue.length} ${SMALL} px copies to make`].filter(Boolean);
    console.log(both.length ? toMake.join(' · ') : `All ${counts.kept} up to date, with their ${SMALL} px copies`);
    process.exitCode = both.length ? 1 : 0;
  } else {
    mkdirSync(smallThumbs, { recursive: true });
    let smallMade = 0;
    for (const [id, entry] of Object.entries(objects)) {
      if (!smallDue.some(([due]) => due === id)) continue;
      const data = await page.run(`import('./js/thumbnails.js').then(m => m.smallCopyOf(${JSON.stringify(entry.file)}))`);
      if (!data) continue;
      writeFileSync(join(smallThumbs, entry.file), Buffer.from(data, 'base64'));
      smallMade++;
    }
    for (const entry of Object.values(objects)) {
      if (existsSync(join(smallThumbs, entry.file))) entry.small = true;
      else delete entry.small;
    }
    if (smallMade) console.log(`${smallMade} ${SMALL} px copies made`);
    // Pictures no longer anyone's go
    const kept = new Set(Object.values(objects).map(entry => entry.file));
    for (const folder of [thumbs, smallThumbs]) {
      for (const file of readdirSync(folder)) {
        if (file.endsWith('.webp') && !kept.has(file)) {
          rmSync(join(folder, file));
          console.log('removed', join(folder, file).slice(thumbs.length + 1));
        }
      }
    }
    writeFileSync(indexFile, JSON.stringify({ about: 'Made by thumbnails.mjs: each object\'s default version, from its probe, and each experiment model. Don\'t edit by hand.', objects }, null, 2) + '\n');
    console.log(`${counts.made} made, ${counts.kept} already up to date, ${counts.none} with no model`);
  }
} finally {
  await page?.close();
  server.kill();
}
