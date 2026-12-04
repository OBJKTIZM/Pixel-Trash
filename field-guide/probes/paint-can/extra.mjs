// The paint can's second pass: the picks, switches and open choices the standard run never shows.
// Counts them, and saves extra.json and shots/extra-*.png. Run after run.mjs: node field-guide/probes/paint-can/extra.mjs
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { start, root } from "../../tools/chrome.mjs";

const dir = join(root, "probes/paint-can"), shots = join(dir, "shots");
const c = await start({ slot: 7 });
try {
  await c.view(1920, 1080);
  await c.call("Page.navigate", { url: `http://localhost:${c.port}/probes/tools/probe.html?object=paint-can` });
  if (!(await c.until("window.probe && window.probe.ready", 30))) throw new Error(`the probe page didn't start: ${c.errors.join("; ")}`);

  const out = await c.ev(`(async () => {
    const kit = await import("/probes/paint-can/build.js"), P = await import("/probes/tools/probe.js");
    const spec = await (await fetch("/probes/paint-can/spec.json", { cache: "no-store" })).json();
    const base = { ...kit.options };
    const make = (variant, state, change = {}, damage = null) => { Object.assign(kit.options, base, change); const m = kit.build(spec, { variant, state, damage }); Object.assign(kit.options, base); return m; };
    const size = (g) => { const b = P.box(g); return { x: +((b.max.x - b.min.x) * 1000).toFixed(1), y: +((b.max.y - b.min.y) * 1000).toFixed(1), z: +((b.max.z - b.min.z) * 1000).toFixed(1), centerX: +((b.max.x + b.min.x) * 500).toFixed(1), centerZ: +((b.max.z + b.min.z) * 500).toFixed(1) }; };
    const cases = {
      "sealed": ["sealed", {}],
      "sealed, no grip": ["sealed", { grip: false }],
      "sealed, bail at the back": ["sealed", { bail: "back" }],
      "opened, lid gone": ["opened", {}],
      "opened, lid beside": ["opened", { lid: "beside" }],
      "opened, lid beside, groove modeled": ["opened", { lid: "beside", groove: "modeled" }],
      "opened, lid beside, inside wall at the body": ["opened", { lid: "beside", inside: "at the body" }],
      "opened, lid beside, both": ["opened", { lid: "beside", groove: "modeled", inside: "at the body" }],
      "opened, paint halfway": ["opened", { "paint left": "dried halfway up" }],
    };
    const counts = {};
    for (const v of ["gallon", "quart"]) for (const [name, [state, change]] of Object.entries(cases)) {
      const m = make(v, state, change);
      counts[v + ": " + name] = { triangles: P.triangles(m.group), box: size(m.group), parts: m.group.children.map((k) => k.name + " " + P.triangles(k)) };
    }
    const same = (a, b) => a.canvas.toDataURL() === b.canvas.toDataURL() && P.triangles(a.group) === P.triangles(b.group);
    const finishSame = same(make("gallon", "sealed"), make("gallon", "sealed", { finish: "painted" }));
    const layouts = {};
    for (const v of ["gallon", "quart"]) for (const st of ["sealed", "opened"]) {
      const hurt = make(v, "sealed", {}, "crushed from the side");
      layouts[v + " crushed against whole " + st] = { triangles: P.triangles(hurt.group), ...P.maskDiff(P.uvMask(make(v, st).group), P.uvMask(hurt.group)) };
    }
    // Every corner of the ranges, sorted by what goes wrong.
    const facts = spec.facts, names = Object.keys(facts.shape.sizes).filter((k) => facts.shape.sizes[k].range), anchors = P.resolve(facts, null).sizes;
    const problems = {}; let broken = 0;
    for (let mask = 0; mask < 1 << names.length; mask++) {
      const picks = {};
      names.forEach((n, i) => { const r = P.rangeOf(facts, n, { ...anchors, ...picks }); picks[n] = r[(mask >> i) & 1]; });
      const list = kit.fits(spec, picks);
      if (list.length) broken++;
      for (const t of list) { const k = t.replace(/\\s*\\([^)]*\\)/g, ""); problems[k] = problems[k] || { corners: 0, example: t }; problems[k].corners++; }
    }
    const resolved = Object.fromEntries(["gallon", "quart"].map((v) => { const r = P.resolve(facts, v); return [v, { loose: r.loose, fixed: r.fixed, switches: r.switches, sizes: r.sizes }]; }));
    return { counts, finishSame, layouts, ranges: { tested: 1 << names.length, broken, problems }, resolved, budgetFromSharedTool: spec.shared.damageFactor, exception: facts.exceptions };
  })()`);

  const shot = async (name, change, opts, w = 900, h = 900) => {
    await c.ev(`(async () => { const kit = await import("/probes/paint-can/build.js"); window.base ??= { ...kit.options }; Object.assign(kit.options, window.base, ${JSON.stringify(change)}); window.probe.show(${JSON.stringify(opts)}); })()`);
    await c.shot(join(shots, `extra-${name}.png`), { clip: { x: (1920 - w) / 2, y: (1080 - h) / 2, width: w, height: h, scale: 1 } });
  };
  await shot("bail-at-back", { bail: "back" }, { variant: "gallon", state: "sealed" });
  await shot("side", { drips: false }, { variant: "gallon", state: "sealed", turn: 90, tilt: 0 });
  await shot("from-above", { drips: false }, { variant: "gallon", state: "sealed", turn: 0, tilt: 89 });
  await shot("lid-beside-paint-halfway", { lid: "beside", "paint left": "dried halfway up" }, { variant: "gallon", state: "opened", tilt: 45 });
  await shot("paint-skin", { "paint left": "a dried skin on the bottom" }, { variant: "quart", state: "opened", tilt: 60 });
  await shot("near-quart-plain", { drips: false }, { variant: "quart", state: "sealed", view: "near" }, 320, 240);
  await shot("near-gallon-plain-back", { drips: false, grip: false, bail: "back" }, { variant: "gallon", state: "sealed", view: "near" }, 480, 360);

  // What's left in an opened can, seen at the hero angle, and how tall the quart stands at the judging distance.
  await shot("paint-halfway-hero", { "paint left": "dried halfway up", drips: false }, { variant: "gallon", state: "opened" });
  await shot("paint-skin-hero", { "paint left": "a dried skin on the bottom", drips: false }, { variant: "gallon", state: "opened" });
  out.quartNear = await c.ev(`window.probe.show({ variant: "quart", state: "sealed", view: "near" })`);

  out.errors = c.errors;
  writeFileSync(join(dir, "extra.json"), JSON.stringify(out, null, 2) + "\n");
  console.log(JSON.stringify(out, (k, v) => (k === "parts" || k === "resolved" ? undefined : v), 1));
} finally { c.stop(); }
