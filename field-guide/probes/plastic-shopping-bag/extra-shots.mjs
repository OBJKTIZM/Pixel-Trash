// Extra shots the shared runner doesn't take, for the quick check on draft 0.3: the filled bag at the judging distance (full
// frame) splayed and standing, and splayed 70 degrees for comparison (not the spec's); the loops from the side; the snagged bag
// full frame at 0.6 m from the front and the side, and from the hero angle; the empty wad; each damage on each state the spec's
// Goes together lists (the runner damages only the first state); and the lowest and highest steps.
// Also counts each extra damaged model's triangles and checks it keeps the texture layout. Run after run.mjs:
// node field-guide/probes/plastic-shopping-bag/extra-shots.mjs
import { join } from "node:path";
import { writeFileSync } from "node:fs";
import { start, root } from "../../tools/chrome.mjs";

const shots = join(root, "probes/plastic-shopping-bag/shots");
const centre = (w, h) => ({ x: (1920 - w) / 2, y: (1080 - h) / 2, width: w, height: h });
const F = "filled, the mouth open between the handles", K = "knotted, the handles tied together in one knot over the middle of the mouth, their two ends sticking up as ears, the mouth gathered shut under it";
const E = "empty, crumpled into a low wad with no lump, the handles lying loose", S = "snagged, empty and hanging by one handle from a point above, the body hanging below it half puffed with air";
const full = [1920, 1080];
// The spec's Goes together: which damage goes on which state. The runner already shoots each on the filled bag.
const goes = { torn: [K, E, S], snapped: [E, S], shredded: [K, E, S], melted: [K, E] };
const short = { [K]: "knotted", [E]: "empty", [S]: "snagged" };
const list = [
  ["near-full-filled", { view: "near" }, full],   // the whole 1920 by 1080 frame at the judging distance
  ["near-full-standing", { view: "near", options: { picks: { handles: "standing" } } }, full],
  ["near-full-splayed-70", { view: "near", options: { splay: 70 } }, full],   // not the spec's: for comparison
  ["near-full-knotted", { state: K, view: "near" }, full],
  ["near-full-empty", { state: E, view: "near" }, full],
  ["near-full-snagged", { state: S, view: "near" }, full],   // the hero angle
  ["near-full-snagged-front", { state: S, view: "near", turn: 0, tilt: 0 }, full],
  ["near-full-snagged-side", { state: S, view: "near", turn: 90, tilt: 0 }, full],
  ["loops-from-side", { turn: 90, tilt: 10 }, 900],
  ["loops-from-front", { turn: 0, tilt: 10 }, 900],
  ["snagged-hold", { state: S, turn: 35, tilt: 10 }, 900],
  ["empty-low", { state: E, tilt: 12 }, 900],
  ["step-lowest", { options: { step: -2 } }, 900],
  ["step-highest", { options: { step: 3, skip: [4] } }, 900],
  // the first round's extra shots, remade on this build so none is stale
  ["near-knotted", { state: K, view: "near" }, [480, 360]],
  ["near-empty", { state: E, view: "near" }, [480, 360]],
  ["near-snagged", { state: S, view: "near" }, [480, 360]],
  ["near-snagged-shredded", { state: S, damage: "shredded", view: "near" }, [480, 360]],
  ["near-small-bag", { variant: "small bag", view: "near" }, [480, 360]],
  ["near-standing", { view: "near", options: { picks: { handles: "standing" } } }, [480, 360]],
  ["mouth-from-above", { tilt: 60 }, 900],
  ["loops-standing-from-side", { turn: 90, tilt: 10, options: { picks: { handles: "standing" } } }, 900],
  ["snagged-shredded", { state: S, damage: "shredded" }, 900],
  ["snagged-snapped", { state: S, damage: "snapped" }, 900],
  ["snagged-inside", { state: S, tilt: 55 }, 900],
  ["snagged-side", { state: S, turn: 90, tilt: 10 }, 900],
  ["tints-black-white", { options: { tints: { film: "black", print: "red" } } }, 900],
  ["tints-blue-knotted", { state: K, options: { tints: { film: "blue", print: "black" } } }, 900],
  ...Object.entries(goes).flatMap(([d, states]) => states.map((st) => [`damage-${d}-${short[st]}`, { state: st, damage: d }, 900])),
];

const c = await start({ slot: 1 });
try {
  await c.view(1920, 1080);
  await c.call("Page.navigate", { url: `http://localhost:${c.port}/probes/tools/probe.html?object=plastic-shopping-bag` });
  if (!(await c.until("window.probe && window.probe.ready", 30))) throw new Error(`the probe page didn't start: ${c.errors.join("; ")}`);
  for (const [name, opts, size] of list) {
    const info = await c.ev(`window.probe.show(${JSON.stringify({ variant: "standard bag", state: F, ...opts })})`);
    console.log(name, JSON.stringify(info));
    const [w, h] = Array.isArray(size) ? size : [size, size];
    await c.shot(join(shots, `${name}.png`), { clip: { ...centre(w, h), scale: 1 } });
  }
  // Each damage on each other state it goes on: triangles (damaged top: twice the class's) and the texture layout kept
  const stats = await c.ev(`(async () => {
    const P = await import("/probes/tools/probe.js"), kit = await import("/probes/plastic-shopping-bag/build.js");
    const spec = await (await fetch("/probes/plastic-shopping-bag/spec.json")).json(), out = [];
    const goes = ${JSON.stringify(goes)}, short = ${JSON.stringify(short)};
    for (const variant of Object.keys(spec.facts.variants)) {
      const states = P.resolve(spec.facts, variant).states;
      const whole = states.map((x) => P.uvMask(kit.build(spec, { variant, state: x }).group)).reduce((a, b) => a.map((v, i) => v || b[i]));
      for (const [d, sts] of Object.entries(goes)) for (const st of sts) {
        const m = kit.build(spec, { variant, state: st, damage: d });
        out.push({ variant, state: short[st], damage: d, triangles: P.objectTriangles(m.group), closure: P.closureTriangles(m.group), notBuilt: m.notBuilt, layout: P.maskDiff(whole, P.uvMask(m.group), kit.brokenSpot) });
      }
    }
    // the neck at its range ends, on the knotted bag (the runner's range ends build the filled bag, which has no neck)
    const base = P.resolve(spec.facts, "standard bag").sizes;
    for (const end of [0, 1]) {
      const neck = P.rangeOf(spec.facts, "neck", base)[end], m = kit.build(spec, { variant: "standard bag", state: ${JSON.stringify(K)}, sizes: { neck } });
      out.push({ variant: "standard bag", state: "knotted", neckEnd: end ? "high" : "low", want: +neck.toFixed(1), got: +kit.measure(m).neck.value.toFixed(1), triangles: P.objectTriangles(m.group), closure: P.closureTriangles(m.group), problems: kit.fits(spec, { ...base, neck }) });
    }
    return out;
  })()`);
  writeFileSync(join(root, "probes/plastic-shopping-bag/damage-by-state.json"), JSON.stringify(stats, null, 1) + "\n");
  for (const x of stats.filter((x) => x.neckEnd)) console.log(`neck ${x.neckEnd}: ${x.got} mm, wanted ${x.want}; ${x.triangles} + ${x.closure} triangles; ${x.problems.join("; ") || "fits"}`);
  for (const x of stats.filter((x) => !x.neckEnd)) console.log(`${x.variant}, ${x.state}, ${x.damage}: ${x.triangles} triangles${x.closure ? ` (+${x.closure} knot)` : ""}, new texels ${x.layout.onlyDamaged}, broken spot ${x.layout.inBrokenSpot}${x.notBuilt ? `, ${x.notBuilt}` : ""}`);
  if (c.errors.length) console.log("errors:", c.errors);
} finally { c.stop(); }
