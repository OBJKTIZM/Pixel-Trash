// Extra shots the shared runner doesn't take: the lid at both ends of its angle, the 10 inch box at its own judging distance,
// the thumb notch from the front and from above (close and at 2 m), another set of tints, the open box from the side, and each
// damage at 2 m. (The first round's step-down shots are gone: draft 0.3's builder notes keep the notch modeled, so there is no
// step down. Draft 0.4 drops sagged, so its shots are gone too.)
// Run after run.mjs: node field-guide/probes/pizza-box/extra-shots.mjs
import { join } from "node:path";
import { start, root } from "../../tools/chrome.mjs";

const shots = join(root, "probes/pizza-box/shots");
const centre = (w, h) => ({ x: (1920 - w) / 2, y: (1080 - h) / 2, width: w, height: h });
const list = [
  ["open-45", { state: "lid open at lid angle", sizes: { "lid angle": 45 } }, 900],
  ["open-180", { state: "lid open at lid angle", sizes: { "lid angle": 180 } }, 900],
  ["open-side", { state: "lid open at lid angle", turn: 90, tilt: 5 }, 900],
  ["near-10-inch", { variant: "10 inch", view: "near" }, [480, 360]],
  ["near-open", { state: "lid open at lid angle", view: "near" }, [480, 360]],
  ["near-notch-front", { view: "near", turn: 0, tilt: 12 }, [480, 360]],
  ["near-notch-hero", { view: "near" }, [240, 180]],
  ["notch-front", { turn: 0, tilt: 12 }, 900],
  ["notch-above", { turn: 0, tilt: 60 }, [1920, 1080]],
  ["notch-above-turned", { turn: 35, tilt: 50 }, [1920, 1080]],
  ["near-notch-above", { view: "near", turn: 0, tilt: 50 }, [480, 360]],
  ["notch-open", { state: "lid open at lid angle", turn: 0, tilt: 25 }, 900],
  ["near-flattened", { damage: "flattened", view: "near" }, [480, 360]],
  ["near-torn", { damage: "torn", view: "near" }, [480, 360]],
  ["tints-brown-black", { options: { tints: { outside: "brown", print: "black" } } }, 900],
  ["flat-from-front", { state: "unfolded flat", turn: 0, tilt: 55 }, 900],
];

const c = await start({ slot: 1 });
try {
  await c.view(1920, 1080);
  await c.call("Page.navigate", { url: `http://localhost:${c.port}/probes/tools/probe.html?object=pizza-box` });
  if (!(await c.until("window.probe && window.probe.ready", 30))) throw new Error(`the probe page didn't start: ${c.errors.join("; ")}`);
  for (const [name, opts, size] of list) {
    const info = await c.ev(`window.probe.show(${JSON.stringify({ variant: "14 inch", ...opts })})`);
    console.log(name, JSON.stringify(info));
    const [w, h] = Array.isArray(size) ? size : [size, size];
    await c.shot(join(shots, `${name}.png`), { clip: { ...centre(w, h), scale: 1 } });
  }
  if (c.errors.length) console.log("errors:", c.errors);
} finally { c.stop(); }
