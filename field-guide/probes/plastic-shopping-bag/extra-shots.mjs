// Extra shots the shared runner doesn't take: each state at the judging distance, the open mouth from above (thin film seen from
// inside), the loops from the side, the snagged bag with the damages the spec names for it, the lowest and highest steps, and
// another set of tints. Run after run.mjs: node field-guide/probes/plastic-shopping-bag/extra-shots.mjs
import { join } from "node:path";
import { start, root } from "../../tools/chrome.mjs";

const shots = join(root, "probes/plastic-shopping-bag/shots");
const centre = (w, h) => ({ x: (1920 - w) / 2, y: (1080 - h) / 2, width: w, height: h });
const F = "filled, the mouth open between the handles", K = "knotted, the handles tied together in one knot over the middle of the mouth, their two ends sticking up as ears, the mouth gathered shut under it";
const E = "empty, crumpled into a low wad with no lump, the handles lying loose", S = "snagged, empty and hanging by one handle from a point above, the body hanging below it half puffed with air";
const near = [480, 360];
const list = [
  ["near-full-filled", { view: "near" }, [1920, 1080]],   // the whole 1920 by 1080 frame at the judging distance
  ["near-full-snagged", { state: S, view: "near" }, [1920, 1080]],
  ["near-full-empty", { state: E, view: "near" }, [1920, 1080]],
  ["near-knotted", { state: K, view: "near" }, near],
  ["near-empty", { state: E, view: "near" }, near],
  ["near-snagged", { state: S, view: "near" }, near],
  ["near-snagged-shredded", { state: S, damage: "shredded", view: "near" }, near],
  ["near-small-bag", { variant: "small bag", view: "near" }, near],
  ["near-standing", { view: "near", options: { picks: { handles: "standing" } } }, near],
  ["mouth-from-above", { tilt: 60 }, 900],
  ["loops-from-side", { turn: 90, tilt: 10 }, 900],
  ["loops-standing-from-side", { turn: 90, tilt: 10, options: { picks: { handles: "standing" } } }, 900],
  ["snagged-shredded", { state: S, damage: "shredded" }, 900],
  ["snagged-snapped", { state: S, damage: "snapped" }, 900],
  ["snagged-inside", { state: S, tilt: 55 }, 900],
  ["snagged-side", { state: S, turn: 90, tilt: 10 }, 900],
  ["empty-low", { state: E, tilt: 12 }, 900],
  ["step-lowest", { options: { step: -2 } }, 900],
  ["step-highest", { options: { step: 3, skip: [4] } }, 900],
  ["tints-black-white", { options: { tints: { film: "black", print: "red" } } }, 900],
  ["tints-blue-knotted", { state: K, options: { tints: { film: "blue", print: "black" } } }, 900],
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
  if (c.errors.length) console.log("errors:", c.errors);
} finally { c.stop(); }
