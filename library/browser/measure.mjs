// Measures how the browser loads and how smoothly it moves, so a change can be compared with what was there
// before (review-2026-12-09.md has the first numbers). It opens the site in a headless Chrome with its real
// graphics card, and prints:
//   - loading: the requests and their weight by kind, when the page first draws, the long tasks, the page's size;
//   - moving: for the peek and the full page opening and closing, on a computer and as a phone, the frames
//     that came late and when, counted from the click, and what the browser spent its time on (layout, paint,
//     scripts, the graphics card).
// The moving part runs four times slower than this machine (a mid-range laptop or phone), since a fast one
// hides most skips.
//
//   node library/browser/measure.mjs                        the local server (http://localhost:8767/)
//   node library/browser/measure.mjs https://example.org/   another address: the published site
//   node library/browser/measure.mjs --load                 only the loading; --moving for only the moving
//
// It needs the site served (the README says how) and a Chrome: CHROME=/path/to/chrome picks one; otherwise a
// Chromium that Playwright keeps is looked for. It changes nothing.
import { spawn } from 'node:child_process';
import { mkdtempSync, globSync, existsSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const site = args.find(arg => !arg.startsWith('--')) || 'http://localhost:8767/';
const only = args.find(arg => arg.startsWith('--'))?.slice(2);
const OBJECT = 'appliances/large/range', OTHER = 'refrigerator';   // objects with a spec and a probe
const SLOWER = 4;

const chrome = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ...globSync(join(homedir(), 'Library/Caches/ms-playwright/chromium-*/chrome-mac*/*.app/Contents/MacOS/*')),
  ...globSync(join(homedir(), '.cache/ms-playwright/chromium-*/chrome-linux*/chrome'))].find(path => path && existsSync(path));
if (!chrome) throw new Error('No Chrome found: set CHROME=/path/to/chrome');

const port = 9400 + Math.floor(Math.random() * 500);
const browser = spawn(chrome, ['--headless=new', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', `--remote-debugging-port=${port}`,
  `--user-data-dir=${mkdtempSync(join(tmpdir(), 'measure-'))}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(done => setTimeout(done, ms));
let target;
for (let i = 0; i < 40 && !target; i++) {
  await sleep(250);
  try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(each => each.type === 'page'); } catch {}
}
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(done => socket.addEventListener('open', done));
let sent = 0, events = [], traced = null;
const waiting = new Map();
socket.addEventListener('message', ({ data }) => {
  const message = JSON.parse(data);
  if (message.id) waiting.get(message.id)?.(message);
  else if (message.method === 'Tracing.dataCollected') events.push(...message.params.value);
  else if (message.method === 'Tracing.tracingComplete') traced?.();
});
const send = (method, params = {}) => new Promise(done => { waiting.set(++sent, done); socket.send(JSON.stringify({ id: sent, method, params })); });
const run = async code => {
  const answer = await send('Runtime.evaluate', { expression: `(async () => { ${code} })()`, awaitPromise: true, returnByValue: true });
  if (answer.result.exceptionDetails) throw new Error(answer.result.exceptionDetails.exception?.description || 'the page threw');
  return answer.result.result.value;
};
await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable');

// Put into every page before its own scripts: the long tasks, when the page first draws, and a frame recorder
await send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
  window.__long = []; window.__lcp = 0;
  try { new PerformanceObserver(list => list.getEntries().forEach(e => window.__long.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true }); } catch {}
  try { new PerformanceObserver(list => list.getEntries().forEach(e => { window.__lcp = Math.round(e.startTime); })).observe({ type: 'largest-contentful-paint', buffered: true }); } catch {}
  window.__record = () => { const frames = []; let last = performance.now(), on = true;
    const tick = now => { frames.push([Math.round(now - last), Math.round(last)]); last = now; if (on) requestAnimationFrame(tick); };
    requestAnimationFrame(tick); return () => { on = false; return frames.slice(1); }; };
})()` });

const screen = async (phone, slower = 1) => {
  await send('Emulation.setDeviceMetricsOverride', phone ? { width: 390, height: 844, deviceScaleFactor: 3, mobile: true } : { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false });
  await send('Emulation.setTouchEmulationEnabled', { enabled: phone });
  await send('Emulation.setCPUThrottlingRate', { rate: slower });
};
const open = async (address, until) => {
  await send('Page.navigate', { url: 'about:blank' });
  await send('Page.navigate', { url: site + address });
  for (let i = 0; i < 60; i++) { await sleep(500); if (await run(`return !!document.querySelector('${until}')`)) break; }
  await sleep(3000);
};


// ---- Loading

async function loading(label, address, phone) {
  await screen(phone, phone ? SLOWER : 1);
  // A phone's network: about a fast 4G connection
  await send('Network.emulateNetworkConditions', phone ? { offline: false, latency: 150, downloadThroughput: 9 * 125000, uploadThroughput: 9 * 125000 }
    : { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await send('Network.clearBrowserCache');
  await send('Page.navigate', { url: 'about:blank' });
  await send('Page.navigate', { url: site + address });
  await sleep(phone ? 16000 : 9000);
  const found = await run(`
    const page = performance.getEntriesByType('navigation')[0], files = performance.getEntriesByType('resource'), kb = n => Math.round(n / 1024);
    const kind = file => { const path = new URL(file.name).pathname;
      return /fonts\\.g|\\/fonts\\//.test(file.name) ? 'fonts' : /\\/thumbs\\//.test(path) ? 'thumbnails' : /\\/vendor\\//.test(path) ? 'three.js' : /\\/probes\\//.test(path) ? 'probes'
        : /\\/experiments\\/|\\/pack\\//.test(path) ? 'experiments and pack' : /data\\.js$/.test(path) ? 'data' : /\\.js$/.test(path) ? 'scripts' : /\\.css$/.test(path) ? 'styles' : 'other'; };
    const by = {};
    files.forEach(file => { const row = by[kind(file)] ??= [0, 0, 0]; row[0]++; row[1] += file.transferSize || 0; row[2] += file.decodedBodySize || 0; });
    // When the page's own code begins to load: before 2026-12-09 it waited for the fonts' stylesheet (review piece 6)
    const main = files.find(file => /\\/js\\/main\\.js$/.test(file.name));
    return { firstDrawMs: window.__lcp, scriptsStartMs: main ? Math.round(main.startTime) : null, scriptsRunMs: Math.round(page.domContentLoadedEventEnd), lastFileMs: Math.round(Math.max(...files.map(file => file.responseEnd))),
      requests: files.length, sentKB: kb(files.reduce((sum, file) => sum + (file.transferSize || 0), 0)), unpackedKB: kb(files.reduce((sum, file) => sum + (file.decodedBodySize || 0), 0)),
      byKind: Object.fromEntries(Object.entries(by).map(([name, [n, sent, size]]) => [name, n + ' files, ' + kb(sent) + ' KB sent, ' + kb(size) + ' KB unpacked'])),
      longTasks: window.__long.length + ', ' + window.__long.reduce((sum, ms) => sum + ms, 0) + ' ms in all, worst ' + Math.max(0, ...window.__long) + ' ms',
      elements: document.querySelectorAll('*').length, tiles: document.querySelectorAll('.tile').length,
      // Tiles whose picture was made on the fly, from a model built for it: each has no saved thumbnail, and the first one brings three.js in
      tilesWithNoSavedThumbnail: [...new Set([...document.querySelectorAll('.tile .still')].filter(still => still.src.startsWith('data:')).map(still => still.closest('.tile').dataset.object))].join(', ') || 'none' }`);
  console.log(`\n## Loading: ${label}\n${JSON.stringify(found, null, 1)}`);
}


// ---- Moving

const WORK = ['Layout', 'UpdateLayoutTree', 'PrePaint', 'Paint', 'Layerize', 'Commit', 'RasterTask', 'ImageDecodeTask', 'FunctionCall', 'TimerFire', 'FireAnimationFrame',
  'EventDispatch', 'IntersectionObserverController::computeIntersections', 'MajorGC', 'MinorGC', 'GPUTask', 'ParseHTML'];

async function moving(label, action, ms = 1500) {
  events = [];
  await run('window.__stop = window.__record()');
  await send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink', 'cc', 'gpu', 'v8'], excludedCategories: ['*'] } });
  const began = await run(`const began = performance.now(); ${action}; return began`);
  await sleep(ms);
  const ended = new Promise(done => { traced = done; });
  await send('Tracing.end'); await ended;
  // Each frame as how long it took and when it began, counted from the action
  const timed = await run('return window.__stop()'), frames = timed.map(([took]) => took);
  const work = new Map();
  for (const event of events) {
    if (event.ph !== 'X' || !WORK.includes(event.name)) continue;
    const row = work.get(event.name) || [0, 0];
    row[0] += (event.dur || 0) / 1000; row[1] = Math.max(row[1], (event.dur || 0) / 1000);
    work.set(event.name, row);
  }
  const late = frames.filter(frame => frame > 34);
  // When each late frame came: one right at the action is the page answering late, one during the move is a skip
  // you see, one after the move has landed (about 0.4 s) holds up a page that is standing still
  const when = timed.filter(([took, at]) => took > 34 && at + took > began).map(([took, at]) => `${took} ms at ${(Math.max(0, at - began) / 1000).toFixed(2)} s`).join(', ');
  console.log(`\n## Moving: ${label}\n  frames ${frames.length}, late (over 34 ms) ${late.length}, the worst ${[...frames].sort((a, b) => b - a).slice(0, 4).join(', ')} ms${when ? `\n  late: ${when}` : ''}`);
  console.log('  ' + [...work].filter(([, [total]]) => total >= 5).sort((a, b) => b[1][0] - a[1][0])
    .map(([name, [total, worst]]) => `${name.replace('IntersectionObserverController::computeIntersections', 'IntersectionObserver')} ${Math.round(total)} ms (worst ${Math.round(worst)})`).join(' · '));
  await sleep(2500);
}

const click = selector => `document.querySelector('${selector}').click()`;
const tile = OBJECT.split('/').at(-1), group = OBJECT.split('/').slice(0, 2).join('/');

try {
  if (only !== 'moving') {
    await loading('the gallery, on a computer', '', false);
    await loading('straight to an object\'s full page, on a computer', `#${OBJECT}/open`, false);
    await loading('the gallery, as a phone (4 times slower, fast 4G)', '', true);
  }
  if (only !== 'load') {
    await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await screen(false);
    await open(`#${group}`, `.tile[data-object="${tile}"]`);
    await screen(false, SLOWER);
    console.log(`\nMoving, on a computer ${SLOWER} times slower than this one:`);
    await moving('the peek opens, first time', click(`.tile[data-object="${tile}"]`));
    await moving('the peek, to another object', click(`.tile[data-object="${OTHER}"]`));
    await moving('the full page opens, first time', click('#peek [data-open-full]'), 1800);
    await moving('the full page, to another object', click(`#full-page .small-tile[data-object="${tile}"]`));
    await moving('the full page closes', click('#full-page [data-close]'));
    await moving('the full page opens again', click('#peek [data-open-full]'), 1800);
    await run(click('#full-page [data-close]')); await sleep(2500);
    await moving('the peek closes', click('#peek .close-peek'));
    await moving('the gallery scrolls 3000 px', `document.querySelector('#gallery').scrollBy({ top: 3000, behavior: 'smooth' })`);

    await screen(true);
    await open(`#${group}`, `.tile[data-object="${tile}"]`);
    await screen(true, SLOWER);
    console.log(`\nMoving, as a phone ${SLOWER} times slower than this machine:`);
    await moving('the sheet rises, first time', click(`.tile[data-object="${tile}"]`));
    await moving('the sheet closes', click('#peek [data-close]'));
    await moving('the sheet rises again', click(`.tile[data-object="${tile}"]`));
  }
} catch (problem) {
  console.log('Stopped:', problem.message);
}
socket.close();
browser.kill();
