// Extra shots the shared runner doesn't take, for the first round: each state full frame at the judging distance (0.6 m), both
// finishes at 0.6 m, the opened bag's mouth from the +X side and from above it (where the silver inside should show), the empty
// wad from the hero angle and low, white inside and other tints, the large bag, and the lowest and highest steps; then each damage
// on each state the spec's Goes together lists (the runner damages only the first state, sealed).
// Also counts each extra damaged model's triangles and checks it keeps the texture layout, and counts what the two-faced film
// (the silver inside) costs. Run after run.mjs:
// node field-guide/probes/chip-bag/extra-shots.mjs
import { join } from "node:path";
import { writeFileSync } from "node:fs";
import { start, root } from "../../tools/chrome.mjs";

const shots = join(root, "probes/chip-bag/shots");
const centre = (w, h) => ({ x: (1920 - w) / 2, y: (1080 - h) / 2, width: w, height: h });
const S = "sealed, puffed with air, both seals crimped shut", O = "opened, the top seal pulled apart into a mouth, the air gone";
const E = "empty, balled up into a loose wad with no air, a seal sticking out of it";
const full = [1920, 1080];
// The spec's Goes together: torn, flattened and shredded on the opened and empty bags; melted on all (the runner did sealed)
const goes = { torn: [O, E], flattened: [O, E], shredded: [O, E], melted: [O, E] };
const short = { [S]: "sealed", [O]: "opened", [E]: "empty" };
const list = [
  ["near-full-sealed", { view: "near" }, full],
  ["near-full-opened", { state: O, view: "near" }, full],
  ["near-full-empty", { state: E, view: "near" }, full],
  ["near-sealed-glossy", { view: "near", options: { picks: { finish: "glossy" } } }, [640, 480]],
  ["near-sealed-matte", { view: "near", options: { picks: { finish: "matte" } } }, [640, 480]],
  ["near-empty-glossy", { state: E, view: "near", options: { picks: { finish: "glossy" } } }, [640, 480]],
  ["near-empty-matte", { state: E, view: "near", options: { picks: { finish: "matte" } } }, [640, 480]],
  ["near-opened", { state: O, view: "near" }, [640, 480]],
  ["near-empty", { state: E, view: "near" }, [640, 480]],
  ["mouth-from-plus-x", { state: O, turn: 75, tilt: 15 }, 900],
  ["mouth-from-above", { state: O, turn: 60, tilt: 45 }, 900],
  ["mouth-near-from-plus-x", { state: O, view: "near", turn: 75, tilt: 15 }, [640, 480]],
  ["sealed-from-side", { turn: 0, tilt: 5 }, 900],
  ["opened-from-side", { state: O, turn: 0, tilt: 5 }, 900],
  ["empty-low", { state: E, tilt: 12 }, 900],
  ["empty-from-plus-x", { state: E, turn: 70, tilt: 25 }, 900],
  ["inside-white-opened", { state: O, turn: 75, tilt: 15, options: { tints: { inside: "white" } } }, 900],
  ["inside-white-empty", { state: E, options: { tints: { inside: "white" } } }, 900],
  ["tints-black-red", { options: { tints: { bag: "black", print: "red" } } }, 900],
  ["tints-silver-black", { options: { tints: { bag: "silver", print: "black" } } }, 900],
  ["large-bag-near", { variant: "large bag", view: "near" }, [640, 480]],
  ["step-lowest-sealed", { options: { step: -3 } }, 900],
  ["step-highest-sealed", { options: { step: 2, skip: [1] } }, 900],
  ["step-lowest-opened", { state: O, options: { step: -3 }, turn: 60, tilt: 30 }, 900],
  ...Object.entries(goes).flatMap(([d, states]) => states.map((st) => [`damage-${d}-${short[st]}`, { state: st, damage: d }, 900])),
  ["damage-torn-opened-from-plus-x", { state: O, damage: "torn", turn: 60, tilt: 25 }, 900],
];

const c = await start({ slot: 1 });
try {
  await c.view(1920, 1080);
  await c.call("Page.navigate", { url: `http://localhost:${c.port}/probes/tools/probe.html?object=chip-bag` });
  if (!(await c.until("window.probe && window.probe.ready", 30))) throw new Error(`the probe page didn't start: ${c.errors.join("; ")}`);
  for (const [name, opts, size] of list) {
    const info = await c.ev(`window.probe.show(${JSON.stringify({ variant: "snack bag", state: S, ...opts })})`);
    console.log(name, JSON.stringify(info));
    const [w, h] = Array.isArray(size) ? size : [size, size];
    await c.shot(join(shots, `${name}.png`), { clip: { ...centre(w, h), scale: 1 } });
  }
  const stats = await c.ev(`(async () => {
    const P = await import("/probes/tools/probe.js"), kit = await import("/probes/chip-bag/build.js");
    const spec = await (await fetch("/probes/chip-bag/spec.json")).json(), out = { damage: [], insides: [], flattenedSizes: [] };
    const goes = ${JSON.stringify(goes)}, short = ${JSON.stringify(short)};
    const box = (g) => { const b = P.box(g); return [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z].map((v) => +(v * 1000).toFixed(1)); };
    for (const variant of Object.keys(spec.facts.variants)) {
      const states = P.resolve(spec.facts, variant).states;
      const whole = states.map((x) => P.uvMask(kit.build(spec, { variant, state: x }).group)).reduce((a, b) => a.map((v, i) => v || b[i]));
      for (const [d, sts] of Object.entries(goes)) for (const st of sts) {
        const m = kit.build(spec, { variant, state: st, damage: d });
        out.damage.push({ variant, state: short[st], damage: d, triangles: P.objectTriangles(m.group), box: box(m.group), notBuilt: m.notBuilt, layout: P.maskDiff(whole, P.uvMask(m.group), kit.brokenSpot) });
      }
      // What the two-faced film costs: triangles on faces that are the film's inside (and the mouth's dip), per state
      for (const st of states) {
        const m = kit.build(spec, { variant, state: st });
        const inside = P.triangles(m.group, (o) => o.userData.inside), total = P.objectTriangles(m.group);
        out.insides.push({ variant, state: short[st], total, insideOrDip: inside, without: total - inside });
      }
    }
    // the inside's share of the texture sheet: the strip spot it takes
    out.insideSpotShare = +((0.4 - 0.02) * (0.27 - 0.01)).toFixed(3);
    return out;
  })()`);
  writeFileSync(join(root, "probes/chip-bag/damage-by-state.json"), JSON.stringify(stats, null, 1) + "\n");
  for (const x of stats.damage) console.log(`${x.variant}, ${x.state}, ${x.damage}: ${x.triangles} triangles, ${x.box.join(" x ")} mm, new texels ${x.layout.onlyDamaged}, broken spot ${x.layout.inBrokenSpot}${x.notBuilt ? `, ${x.notBuilt}` : ""}`);
  for (const x of stats.insides) console.log(`${x.variant}, ${x.state}: ${x.total} triangles, ${x.insideOrDip} of them inside faces or the mouth's dip`);
  console.log("inside spot share of the sheet:", stats.insideSpotShare);
  if (c.errors.length) console.log("errors:", c.errors);
} finally { c.stop(); }
