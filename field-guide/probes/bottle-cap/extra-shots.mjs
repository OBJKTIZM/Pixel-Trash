// The views run.mjs doesn't take: the second damage, the inside from below, the fold from other sides,
// and the judging distance for each shape. Uses the shared probe page; run after run.mjs.
// Usage: node field-guide/probes/bottle-cap/extra-shots.mjs
import { join } from "node:path";
import { start, root } from "../../tools/chrome.mjs";

const shots = join(root, "probes", "bottle-cap", "shots");
const c = await start();
try {
  await c.view(1920, 1080);
  await c.call("Page.navigate", { url: `http://localhost:${c.port}/probes/tools/probe.html?object=bottle-cap` });
  if (!(await c.until("window.probe && window.probe.ready", 30))) throw new Error(`the probe page didn't start: ${c.errors.join("; ")}`);
  const shot = async (name, opts, [w, h], zoom = 1) => {
    const info = await c.ev(`window.probe.show(${JSON.stringify(opts)})`);
    await c.shot(join(shots, `${name}.png`), { clip: { x: (1920 - w) / 2, y: (1080 - h) / 2, width: w, height: h, scale: zoom } });
    if (info.pixelsTall && opts.view === "near") console.log(`${name}: ${info.pixelsTall} px tall`);
  };
  const v = "26 mm";
  await shot("hero-26-mm-flattened", { variant: v, damage: "flattened" }, [900, 900]);
  await shot("top-26-mm-flattened", { variant: v, damage: "flattened", tilt: 60 }, [900, 900]);
  await shot("under-26-mm-crimped", { variant: v, tilt: -50 }, [900, 900]);
  await shot("under-26-mm-unused", { variant: v, state: "unused", tilt: -50 }, [900, 900]);
  await shot("bent-from-the-side", { variant: v, damage: "bent", turn: 90, tilt: 15 }, [900, 900]);
  await shot("bent-from-behind", { variant: v, damage: "bent", turn: 200 }, [900, 900]);
  // For the report: the shared lists' 30 degree fold beside a steeper one, at arm's length. The model keeps 30.
  await shot("near-zoom-bent-45", { variant: v, damage: "bent", options: { fold: 45 }, view: "near" }, [80, 60], 8);
  await shot("hero-26-mm-bent-45", { variant: v, damage: "bent", options: { fold: 45 } }, [900, 900]);
  // The judging distance, enlarged 8 times so single pixels can be judged.
  for (const [name, opts] of [["crimped", {}], ["unused", { state: "unused" }], ["bent", { damage: "bent" }], ["flattened", { damage: "flattened" }]])
    await shot(`near-zoom-${name}`, { variant: v, ...opts, view: "near" }, [80, 60], 8);
  if (c.errors.length) throw new Error(c.errors.join("; "));
} finally { c.stop(); }
