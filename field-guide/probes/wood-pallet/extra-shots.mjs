// Extra shots the shared runner doesn't take: each pallet from its end (to see through it), from low in front (the notches and
// blocks), the block pallet's damages, the stamp switched on, and the block pallet at its judging distance.
// Quick check on draft 0.3: the notch close up (the front stringer alone) as built and at its ladder steps, and each pallet at 2 m.
// Quick check on draft 0.4: the notch at the tightest range corner, measured and shot.
// Run after run.mjs: node field-guide/probes/wood-pallet/extra-shots.mjs
import { join } from "node:path";
import { start, root } from "../../tools/chrome.mjs";

const shots = join(root, "probes/wood-pallet/shots");
const centre = (w, h) => ({ x: (1920 - w) / 2, y: (1080 - h) / 2, width: w, height: h });
const slug = (t) => t.replace(/\W+/g, "-");

const c = await start({ slot: 1 });
try {
  await c.view(1920, 1080);
  await c.call("Page.navigate", { url: `http://localhost:${c.port}/probes/tools/probe.html?object=wood-pallet` });
  if (!(await c.until("window.probe && window.probe.ready", 30))) throw new Error(`the probe page didn't start: ${c.errors.join("; ")}`);
  const shot = async (name, opts, clip = centre(900, 900)) => {
    console.log(name, JSON.stringify(await c.ev(`window.probe.show(${JSON.stringify(opts)})`)));
    await c.shot(join(shots, `${name}.png`), { clip: { scale: 1, ...clip } });
  };
  for (const variant of ["gma 48 by 40", "eur 1200 by 800"]) {
    await shot(`end-${slug(variant)}`, { variant, turn: 90, tilt: 0 });
    await shot(`low-front-${slug(variant)}`, { variant, turn: 0, tilt: 6 });
    await shot(`stamp-${slug(variant)}`, { variant, turn: 20, tilt: 15, options: { switches: { "heat-treatment stamp": true } } });
    await shot(`near-2m-${slug(variant)}`, { variant, view: "near" }, centre(1300, 760));
  }
  for (const damage of ["snapped", "cracked", "burned"]) await shot(`hero-eur-1200-by-800-${damage}`, { variant: "eur 1200 by 800", damage });
  await shot("near-eur-1200-by-800", { variant: "eur 1200 by 800", view: "near" }, centre(480, 360));
  await shot("far-10m-eur-1200-by-800", { variant: "eur 1200 by 800", view: "far" }, centre(160, 120));
  for (const step of [-1, 1, 2, 3]) await shot(`step-${step}-gma-48-by-40`, { variant: "gma 48 by 40", options: { step } });
  // The notch close up: the front stringer alone fills the frame; the crop is its left notch. Step 0 is as built (three pieces a
  // corner), -2 two pieces, -3 one bevel, -4 hard, +1 four pieces.
  const notchClip = { x: 640, y: 505, width: 200, height: 90, scale: 4 };
  for (const step of [0, -2, -3, -4, 1]) await shot(`notch-${step}-gma-48-by-40`, { variant: "gma 48 by 40", turn: 12, tilt: 8, options: { step, only: ["stringer 0"] } }, notchClip);
  // Quick check on draft 0.4: the notch at the tightest range corner (length 914, bottom middle 0.4, lead boards 152, stringers
  // 121 high, notch depth 0.45), its radius now capped at 0.75 times the depth. Measured from the mesh, and shot whole (the crop
  // above is placed for the anchor sizes).
  const tight = { length: 914, "bottom middle": 0.4 * 914, "lead board width": 152, "stringer height": 121, "notch depth": 0.45 * 121 };
  console.log("tightest corner", await c.ev(`(async () => {
    const k = await import("/probes/wood-pallet/build.js"), spec = await (await fetch("/probes/wood-pallet/spec.json")).json();
    const out = {};
    for (const step of [0, -2, 1]) { const m = k.measure(k.build(spec, { variant: "gma 48 by 40", sizes: ${JSON.stringify(tight)}, step })); out[step] = m["notch radius"]?.part; }
    out.fits = k.fits(spec, ${JSON.stringify(tight)});
    return JSON.stringify(out);
  })()`));
  await shot("notch-tight-gma-48-by-40", { variant: "gma 48 by 40", turn: 12, tilt: 8, sizes: tight, options: { only: ["stringer 0"] } }, centre(1400, 420));
  if (c.errors.length) console.log("errors:", c.errors);
} finally { c.stop(); }
