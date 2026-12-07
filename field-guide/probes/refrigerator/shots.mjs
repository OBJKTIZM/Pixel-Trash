// Extra shots and one extra measurement for the refrigerator probe, for what the shared run.mjs crops or overlaps:
// the whole fridge at 3 m and 10 m, one sheet per state, other angles, and the snapped model's texture use against the open door.
// Usage, after run.mjs: node field-guide/probes/refrigerator/shots.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { start, root } from "../../tools/chrome.mjs";

const dir = join(root, "probes", "refrigerator"), shots = join(dir, "shots");
const c = await start();
try {
  await c.view(1920, 1080);
  await c.call("Page.navigate", { url: `http://localhost:${c.port}/probes/tools/probe.html?object=refrigerator` });
  if (!(await c.until("window.probe && window.probe.ready", 30))) throw new Error(`the probe page didn't start: ${c.errors.join("; ")}`);
  const centre = (w, h) => ({ x: (1920 - w) / 2, y: (1080 - h) / 2, width: w, height: h, scale: 1 });
  const shot = async (name, opts, w, h) => { await c.ev(`window.probe.show(${JSON.stringify(opts)})`); await c.shot(join(shots, `${name}.png`), w ? { clip: centre(w, h) } : {}); };

  await shot("near-whole", { variant: "top freezer", view: "near" }, 520, 720);
  await shot("far-10m-whole", { variant: "top freezer", view: "far" }, 200, 240);
  await shot("sheet-closed", { view: "sheet", rows: [{ state: "closed" }] }, 1300, 620);
  await shot("sheet-open", { view: "sheet", rows: [{ i: 1 }] }, 1300, 720);
  // The ice dispenser is a switch, and a switch starts off, so the shared run never builds it
  await shot("hero-side-by-side-ice", { variant: "side by side", options: { switches: { "ice dispenser": true } } }, 900, 900);
  await shot("hero-french-door-ice", { variant: "french door", options: { switches: { "ice dispenser": true } } }, 900, 900);
  await shot("hero-top-freezer-open-45", { variant: "top freezer", state: "main door open at door angle", sizes: { "door angle": 45 } }, 900, 900);
  await shot("hero-top-freezer-open-130", { variant: "top freezer", state: "main door open at door angle", sizes: { "door angle": 130 } }, 900, 900);
  await shot("top-french-door-open-130", { variant: "french door", state: "main doors open at door angle", sizes: { "door angle": 130 }, tilt: 60 }, 900, 900);
  await shot("back-early-single-door", { variant: "early single door", turn: 160 }, 900, 900);
  await shot("side-top-freezer", { variant: "top freezer", turn: 65, tilt: 10 }, 900, 900);
  await shot("hero-top-freezer-crushed", { variant: "top freezer", damage: "crushed from the side" }, 900, 900);
  await shot("hero-french-door-snapped", { variant: "french door", damage: "snapped" }, 900, 900);

  // Does snapped use any texels that the open door doesn't? Both show the inside.
  const diff = await c.ev(`(async () => {
    const P = await import("./probe.js"), kit = await import("../refrigerator/build.js");
    const spec = await (await fetch("../refrigerator/spec.json", { cache: "no-store" })).json();
    return Object.keys(spec.facts.variants).map((variant) => {
      const mask = (o) => P.uvMask(kit.build(spec, { variant, ...o }).group);
      const d = P.maskDiff(mask({ state: P.resolve(spec.facts, variant).states[1] }), mask({ damage: "snapped" }));
      return { variant, texelsOnlyInSnapped: d.onlyDamaged };
    });
  })()`);
  // What the browser would get for each row line: the sizes that move it, with the range pointSizes reads, against the variant's own
  const drag = await c.ev(`(async () => {
    const P = await import("./probe.js"), kit = await import("../refrigerator/build.js");
    const spec = await (await fetch("../refrigerator/spec.json", { cache: "no-store" })).json();
    return Object.keys(spec.facts.variants).map((variant) => {
      const { points } = P.pointSizes(kit.build, spec, { variant, state: "closed" });
      const own = spec.facts.variants[variant]["freezer door"], h = P.resolve(spec.facts, variant).sizes;
      const ownRange = own?.range && own.range.map((x) => +(x * h[own.of ?? spec.facts.shape.sizes["freezer door"].of]).toFixed(1));
      return { variant, ownRange, points: points.map((p) => p.id + ": " + p.sizes.map((x) => x.size + (x.range ? " " + JSON.stringify(x.range) : " (no range)")).join(", ")) };
    });
  })()`);
  // Ice dispenser and handle picks: names and sizes
  const extra = await c.ev(`(async () => {
    const kit = await import("../refrigerator/build.js");
    const spec = await (await fetch("../refrigerator/spec.json", { cache: "no-store" })).json();
    const out = {};
    for (const v of ["side by side", "french door"]) { const m = kit.build(spec, { variant: v, switches: { "ice dispenser": true } }); out[v + " ice"] = m.group.userData.parts.filter((x) => /ice|main door|freezer/.test(x)); }
    for (const a of [45, 130]) out["door angle " + a] = kit.measure(kit.build(spec, { variant: "top freezer", state: "main door open at door angle", sizes: { "door angle": a } }))["door angle"].value.toFixed(2);
    return out;
  })()`);
  const file = join(dir, "results.json"), results = JSON.parse(readFileSync(file, "utf8"));
  results.snappedAgainstDoorOpen = diff; results.dragRanges = drag; results.extra = extra;
  writeFileSync(file, JSON.stringify(results, null, 2) + "\n");
  console.log(JSON.stringify({ diff, drag, extra }, null, 1), c.errors);
} finally { c.stop(); }
