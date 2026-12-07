// Extra looks at the shopping cart probe that run.mjs doesn't take: side view, whole near view, the bottom rack switched on,
// spaced sheet, the snapped tip, a row of nested carts with the parts that run through each other, and each variant's nesting room.
// Usage, from the repo root: node field-guide/probes/shopping-cart/extra.mjs      (run run.mjs first)
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { start } from "../../tools/chrome.mjs";
const here = dirname(fileURLToPath(import.meta.url)), shots = join(here, "shots");
const c = await start({ slot: 7 });
try {
  await c.view(1920, 1080);
  await c.call("Page.navigate", { url: `http://localhost:${c.port}/probes/tools/probe.html?object=shopping-cart` });
  if (!(await c.until("window.probe && window.probe.ready", 30))) throw new Error(c.errors.join("; "));
  await c.ev(`(async () => {
    window.P = await import('/probes/tools/probe.js'); window.K = await import('/probes/shopping-cart/build.js');
    window.S = await (await fetch('/probes/shopping-cart/spec.json')).json(); document.getElementById('note').textContent = '';
    window.frame = (objects, turn, tilt, distance) => { const all = new P.THREE.Group(); objects.forEach((o) => all.add(o)); const b = P.box(all); P.look(b.getCenter(new P.THREE.Vector3()), { turn, tilt, fit: b, distance, width: 1920, height: 1080 }); P.draw([all]); };
    return true;
  })()`);
  const shot = async (name, code, w = 1920, h = 1080) => { const info = await c.ev(`(() => { ${code} })()`); await c.shot(join(shots, name + ".png"), { clip: { x: (1920 - w) / 2, y: (1080 - h) / 2, width: w, height: h, scale: 1 } }); return info; };
  const std = "'standard cart'";
  await shot("side", `frame([K.build(S, { variant: ${std} }).group], 90, 0)`, 1200, 900);
  const snapped = await c.ev(`K.build(S, { variant: ${std}, damage: 'snapped' }).group.userData.tipped`);
  await shot("near-whole", `const m = K.build(S, { variant: ${std} }); frame([m.group], 20, 30, 2)`, 900, 1080);
  await shot("rack-on", `const m = K.build(S, { variant: ${std}, switches: { 'bottom rack': true } }); frame([m.group], 160, 30)`, 1200, 1080);
  await shot("sheet-spaced", `const names = Object.keys(S.facts.variants); const list = []; let x = 0; for (const v of names) { const m = K.build(S, { variant: v }); const w = P.box(m.group).max.x * 2; m.group.position.x = x + w / 2; x += w + 0.35; list.push(m.group); } frame(list, 20, 30)`);
  // A row: each cart one nest step behind the one ahead; every cart with one behind it has its gate swung up (the build's nested option)
  const nest = `
    const T = P.THREE, row = (n, sw = {}) => Array.from({ length: n }, (_, i) => { const m = K.build(S, { variant: ${std}, nested: i < n - 1, switches: sw }); m.group.position.z = -i * m.sizes['nest step'] / 1000; return m; });`;
  await shot("nested-side", `${nest} frame(row(3, { 'bottom rack': true }).map((m) => m.group), 90, 0)`, 1400, 900);
  await shot("nested-back", `${nest} frame(row(3, { 'bottom rack': true }).map((m) => m.group), 200, 25)`, 1400, 1000);
  const clash = await c.ev(`(() => { ${nest}
    const [a, b] = row(2, { 'bottom rack': true }); const tris = (g) => { g.updateMatrixWorld(true); return g.children.filter((o) => o.isMesh).map((o) => { const p = o.geometry.attributes.position, i = o.geometry.index.array, out = []; for (let t = 0; t < i.length; t += 3) out.push([0, 1, 2].map((k) => new T.Vector3().fromBufferAttribute(p, i[t + k]).applyMatrix4(o.matrixWorld))); return { name: o.name, out }; }); };
    const ray = new T.Ray(), hit = new T.Vector3();
    const crosses = (A, B) => A.some((t) => [0, 1, 2].some((k) => { const p = t[k], q = t[(k + 1) % 3], d = q.clone().sub(p), len = d.length(); if (len < 1e-6) return false; ray.set(p, d.divideScalar(len)); return B.some((u) => ray.intersectTriangle(u[0], u[1], u[2], false, hit) && hit.distanceTo(p) > 1e-4 && hit.distanceTo(p) < len - 1e-4); }));
    const found = [];
    for (const x of tris(a.group)) for (const y of tris(b.group)) if (crosses(x.out, y.out) || crosses(y.out, x.out)) found.push('front cart ' + x.name + ' / rear cart ' + y.name);
    return { step: b.sizes['nest step'], found };
  })()`);
  const ranges = await c.ev(`(() => {
    const f = S.facts, variants = {};
    for (const v of Object.keys(f.variants)) {
      const s = P.resolve(f, v).sizes, q = K.build(S, { variant: v }).plan, ns = s['nest step'];
      variants[v] = { problems: K.fits(S, s), nestStep: ns, tube: q.t,
        runsCloseIn: +(q.runX(q.zFS - ns) - q.xF).toFixed(1), sidesCloseIn: +(q.sideX(q.zf1 - ns) - q.xf).toFixed(1),
        floorRises: +(q.slope * ns).toFixed(1), rackRises: +(q.slope * ns).toFixed(1) };
    }
    return { variants };
  })()`);
  console.log(JSON.stringify({ snappedTipDegrees: snapped, clash, ranges, errors: c.errors }, null, 1));
  writeFileSync(join(here, "extra.json"), JSON.stringify({ note: "measured by extra.mjs, outside run.mjs", snappedTipDegrees: snapped, nesting: clash, ranges }, null, 2) + "\n");
} finally { c.stop(); }
