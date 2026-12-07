// Extra looks at the shopping cart probe that run.mjs doesn't take: side view, whole near view, the bottom rack switched on,
// spaced sheet, the snapped tip, rows of nested carts, and the nesting test: three carts one nest step apart, their real triangles
// tested against each other, on every variant and at range corners, plus each variant's nesting room.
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
    // A row: each cart one nest step behind the one ahead. Every cart with one behind it has its gate swung (the build's nested
    // option, spec 0.6): the front cart's back down on the next basket's rims, the others' up onto the cart ahead.
    window.row = (n, opts = {}) => Array.from({ length: n }, (_, i) => { const m = K.build(S, { variant: 'standard cart', ...opts, nested: i < n - 1 ? (i === 0 ? 'front' : 'middle') : false }); m.group.position.z = -i * m.sizes['nest step'] / 1000; return m; });
    const T = P.THREE, ray = new T.Ray(), hit = new T.Vector3();
    const tris = (g) => { g.updateMatrixWorld(true); return g.children.filter((o) => o.isMesh).map((o) => { const p = o.geometry.attributes.position, i = o.geometry.index.array, out = []; for (let t = 0; t < i.length; t += 3) out.push([0, 1, 2].map((k) => new T.Vector3().fromBufferAttribute(p, i[t + k]).applyMatrix4(o.matrixWorld))); return { name: o.name, out, box: new T.Box3().setFromObject(o).expandByScalar(0.0005) }; }); };
    const crosses = (A, B) => A.some((t) => [0, 1, 2].some((k) => { const p = t[k], q = t[(k + 1) % 3], d = q.clone().sub(p), len = d.length(); if (len < 1e-6) return false; ray.set(p, d.divideScalar(len)); return B.some((u) => ray.intersectTriangle(u[0], u[1], u[2], false, hit) && hit.distanceTo(p) > 1e-4 && hit.distanceTo(p) < len - 1e-4); }));
    const clash = (X, Y) => { const found = []; for (const x of X) for (const y of Y) if (x.box.intersectsBox(y.box) && (crosses(x.out, y.out) || crosses(y.out, x.out))) found.push([x.name, y.name]); return found; };
    // Three carts in a row: the front two with their gates swung, each one nest step behind the one ahead. Every pair is tested,
    // so the middle cart's swung gate meets the front cart's handle if it reaches it. Also each swung gate (and the seat on it)
    // against the rest of its own cart, leaving out the hinge rod it turns on.
    window.nestTest = (opts) => {
      const carts = row(3, opts), all = carts.map((m) => tris(m.group)), name = ['front cart', 'second cart', 'third cart'];
      const gate = /^(back gate|gate top wire|child seat)/, between = [], ownGate = [];
      for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) for (const [x, y] of clash(all[i], all[j])) between.push(name[i] + ' ' + x + ' / ' + name[j] + ' ' + y);
      for (let i = 0; i < 2; i++) for (const [x, y] of clash(all[i].filter((m) => gate.test(m.name)), all[i].filter((m) => !gate.test(m.name) && m.name !== 'hinge rod'))) ownGate.push(name[i] + ' ' + x + ' / ' + y);
      const rest = (m) => m.rest && { swing: +m.rest.swing.toFixed(1), on: m.rest.on, reaches: m.rest.reaches };
      return { step: +carts[1].sizes['nest step'].toFixed(1), front: rest(carts[0]), middle: rest(carts[1]), between, ownGate };
    };
    return true;
  })()`);
  const shot = async (name, code, w = 1920, h = 1080) => { const info = await c.ev(`(() => { ${code} })()`); await c.shot(join(shots, name + ".png"), { clip: { x: (1920 - w) / 2, y: (1080 - h) / 2, width: w, height: h, scale: 1 } }); return info; };
  const std = "'standard cart'";
  await shot("side", `frame([K.build(S, { variant: ${std} }).group], 90, 0)`, 1200, 900);
  const snapped = await c.ev(`K.build(S, { variant: ${std}, damage: 'snapped' }).group.userData.tipped`);
  await shot("near-whole", `const m = K.build(S, { variant: ${std} }); frame([m.group], 20, 30, 2)`, 900, 1080);
  await shot("rack-on", `const m = K.build(S, { variant: ${std}, switches: { 'bottom rack': true } }); frame([m.group], 160, 30)`, 1200, 1080);
  await shot("sheet-spaced", `const names = Object.keys(S.facts.variants); const list = []; let x = 0; for (const v of names) { const m = K.build(S, { variant: v }); const w = P.box(m.group).max.x * 2; m.group.position.x = x + w / 2; x += w + 0.35; list.push(m.group); } frame(list, 20, 30)`);
  await shot("nested-side", `frame(row(3, { switches: { 'bottom rack': true } }).map((m) => m.group), 90, 0)`, 1400, 900);
  await shot("nested-back", `frame(row(3, { switches: { 'bottom rack': true } }).map((m) => m.group), 200, 25)`, 1400, 1000);
  await shot("nested-gate", `const r = row(2); frame(r.map((m) => m.group), 75, 10, 1.3)`, 1400, 1000);
  await shot("nested-european", `const r = row(2, { variant: 'european trolley' }); frame(r.map((m) => m.group), 150, 35, 1.6)`, 1400, 1000);

  // The row test on every variant, rack on and off
  const variants = await c.ev(`Object.keys(S.facts.variants)`);
  const nesting = {};
  for (const v of variants) for (const rack of [true, false]) nesting[`${v}, rack ${rack ? "on" : "off"}`] = await c.ev(`nestTest({ variant: ${JSON.stringify(v)}, switches: { 'bottom rack': ${rack} } })`);
  // ... and at range corners: length, width, height, handle width, tube and rim wire at each end (the gate swing is gone in 0.6:
  // each gate finds its own rest), the rack on. The other sizes follow as shares.
  const corners = await c.ev(`(() => {
    const f = S.facts, base = P.resolve(f, null).sizes, names = ['length', 'width', 'height', 'handle width', 'tube', 'rim wire'], out = [];
    for (let mask = 0; mask < 1 << names.length; mask++) {
      const sizes = {};
      names.forEach((n, i) => { sizes[n] = P.rangeOf(f, n, { ...base, ...sizes })[(mask >> i) & 1]; });
      const t = nestTest({ variant: 'standard cart', sizes, switches: { 'bottom rack': true } });
      out.push({ sizes: Object.fromEntries(Object.entries(sizes).map(([k, v]) => [k, +v.toFixed(1)])), front: t.front, middle: t.middle, between: t.between, ownGate: t.ownGate });
    }
    const span = (key) => { const xs = out.map((x) => x[key].swing); return [Math.min(...xs), Math.max(...xs)]; };
    const restsOn = (key) => out.reduce((a, x) => ((a[x[key].on] = (a[x[key].on] || 0) + 1), a), {});
    return { tested: out.length, clashing: out.filter((x) => x.between.length || x.ownGate.length), notReaching: out.filter((x) => !x.front.reaches || !x.middle.reaches).length,
      frontSwing: span('front'), middleSwing: span('middle'), frontOn: restsOn('front'), middleOn: restsOn('middle') };
  })()`);
  // The nesting room per nest step, middle to middle (the spec's nesting line): each variant, and the least over all 256 corners
  const room = await c.ev(`(() => {
    const f = S.facts, variants = {};
    for (const v of Object.keys(f.variants)) { const n = K.nestFor(S, {}, v); variants[v] = Object.fromEntries(Object.entries(n).map(([k, x]) => [k, typeof x === 'number' ? +x.toFixed(1) : x])); }
    const names = Object.keys(f.shape.sizes).filter((k) => f.shape.sizes[k].range), base = P.resolve(f, null).sizes, least = {};
    for (let mask = 0; mask < 1 << names.length; mask++) {
      const sizes = {};
      names.forEach((n, i) => { sizes[n] = P.rangeOf(f, n, { ...base, ...sizes })[(mask >> i) & 1]; });
      const n = K.nestFor(S, sizes);
      const margins = { 'runs and plates, less two tubes': n.runsCloseIn - 2 * n.tube, 'sides, less a tube': n.sidesCloseIn - n.tube, 'floor and rack, less a tube': n.floorRises - n.tube,
        'rack over the next base': n.rackOverBase, 'floor over the next rack': n.rackUnderFloor, 'rod over the next rim': n.rodOverRim, 'grip over the next rim': n.handleOverRim,
        'grip over the hinge rod, edge to edge': n.gripOverRod };
      for (const [k, x] of Object.entries(margins)) if (!(k in least) || x < least[k].mm) least[k] = { mm: +x.toFixed(1), at: Object.fromEntries(Object.entries(sizes).map(([a, b]) => [a, +b.toFixed(1)])) };
    }
    return { variants, leastOverCorners: least };
  })()`);
  // The European's coin lock against its own swung gate, over all range corners (its own sizes)
  const lockCorners = await c.ev(`(() => {
    const f = S.facts, v = 'european trolley', r = P.resolve(f, v), names = Object.keys(f.shape.sizes).filter((k) => f.shape.sizes[k].range);
    let least = Infinity;
    for (let mask = 0; mask < 1 << names.length; mask++) {
      const sizes = {};
      names.forEach((n, i) => { sizes[n] = P.rangeOf(f, n, { ...r.sizes, ...sizes }, r.defs[n])?.[(mask >> i) & 1] ?? r.sizes[n]; });
      const n = K.nestFor(S, sizes, v);
      least = Math.min(least, n.lockOverFrontGate, n.lockOverMiddleGate);
    }
    return +least.toFixed(1);
  })()`);
  const result = { snappedTipDegrees: snapped, nesting, corners, room, lockCorners };
  console.log(JSON.stringify({ ...result, corners: { ...corners, clashing: corners.clashing.length }, errors: c.errors }, null, 1));
  writeFileSync(join(here, "extra.json"), JSON.stringify({ note: "measured by extra.mjs, outside run.mjs", ...result }, null, 2) + "\n");
} finally { c.stop(); }
