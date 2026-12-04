// The range probe's own extra views, which the shared runner can't draw: a sheet with rows far enough apart,
// the cooktop picks nobody sets, and the damages side by side. Also prints what each variant came out as.
// Usage, from the repo root: node field-guide/probes/range/views.mjs      (run tools/run.mjs first)
import { join } from "node:path";
import { start, root } from "../../tools/chrome.mjs";

const shots = join(root, "probes", "range", "shots");

// Runs in the probe page: lays out rows of models, each row behind the one before, and draws them.
const lay = `async (rows, look) => {
  const P = await import("./probe.js"), kit = await import("../range/build.js");
  const spec = await (await fetch("../range/spec.json", { cache: "no-store" })).json();
  const all = new P.THREE.Group();
  let z = 0;
  for (const row of rows) {
    let x = 0, deep = 0;
    const line = new P.THREE.Group();
    for (const o of row) {
      const m = kit.build(spec, o), b = P.box(m.group), w = b.max.x - b.min.x;
      m.group.position.x = x - b.min.x; x += w + 0.25; deep = Math.max(deep, b.max.z - b.min.z);
      line.add(m.group);
    }
    line.position.set(-(x - 0.25) / 2, 0, z); z -= deep + 0.9; all.add(line);
  }
  all.position.z -= P.box(all).getCenter(new P.THREE.Vector3()).z;
  const b = P.box(all);
  P.look(b.getCenter(new P.THREE.Vector3()), { turn: spec.shared.hero.turn, tilt: spec.shared.hero.tilt, width: 1920, height: 1080, ...look, ...(look.distance ? {} : { fit: b }) });
  P.draw([all]);
}`;

const c = await start({ slot: 7 });
try {
  await c.view(1920, 1080);
  await c.call("Page.navigate", { url: `http://localhost:${c.port}/probes/tools/probe.html?object=range` });
  if (!(await c.until("window.probe && window.probe.ready", 30))) throw new Error(`the probe page didn't start: ${c.errors.join("; ")}`);
  const info = await c.ev(`(async () => {
    const kit = await import("../range/build.js");
    const spec = await (await fetch("../range/spec.json", { cache: "no-store" })).json();
    const variants = Object.keys(spec.facts.variants);
    const lines = variants.map((v) => { const m = kit.build(spec, { variant: v }); return v + ": " + JSON.stringify(m.choices) + (m.problems.length ? " problems: " + m.problems.join("; ") : ""); });
    const count = {};
    const names = Object.keys(spec.facts.shape.sizes).filter((k) => spec.facts.shape.sizes[k].range);
    for (let mask = 0; mask < 1 << names.length; mask++) {
      const picks = Object.fromEntries(names.map((n, i) => [n, spec.facts.shape.sizes[n].range[(mask >> i) & 1]]));
      for (const p of kit.fits(spec, picks)) { const k = p.replace(/[0-9]+/g, "N"); count[k] = (count[k] || 0) + 1; }
    }
    const picks = ["coil", "glass"].map((cooktop) => cooktop + " " + variants.map((v) => { const m = kit.build(spec, { variant: v, choose: { cooktop } }); let t = 0; m.group.traverse((o) => o.isMesh && (t += o.geometry.index.count / 3)); return t; }).join("/"));
    return [...lines, "range corners broken, by reason (of " + (1 << names.length) + "): " + JSON.stringify(count, null, 1), "triangles by cooktop pick: " + picks.join("; ")].join("\\n");
  })()`);
  console.log(info);

  const v = ["freestanding 30 inch", "apartment 20 inch", "wide 40 inch", "european 60 cm", "early on legs"];
  const shot = async (name, rows, look = {}) => { await c.ev(`(${lay})(${JSON.stringify(rows)}, ${JSON.stringify(look)})`); await c.shot(join(shots, `${name}.png`)); };
  await shot("sheet-spaced", [v.map((variant) => ({ variant, state: "closed" })), v.map((variant) => ({ variant, state: "oven door open" }))], { tilt: 38 });
  await shot("picks-cooktop", [["gas", "coil", "glass"].map((cooktop) => ({ variant: v[0], choose: { cooktop } }))], { tilt: 45 });
  await shot("damage-crushed", [[v[0], v[2], v[4]].map((variant) => ({ variant, damage: "crushed from the side" }))], { tilt: 30 });
  await shot("damage-shattered", [[v[0], v[2]].map((variant) => ({ variant, damage: "shattered" }))], { tilt: 15 });
  // The judging distance on the whole 1920 by 1080 frame: the shared runner's near.png is a crop too small for a range.
  await shot("at-2m", [[v[0], v[4]].map((variant) => ({ variant }))], { distance: 2 });
  if (c.errors.length) console.log("errors:", c.errors.join("; "));
} finally { c.stop(); }
