// Extra shots the shared runner doesn't take: the spec's own hero angle at the judging distance and at 10 m,
// all variants from the side, and two bottoms. Run after run.mjs: node field-guide/probes/drink-can/extra-shots.mjs
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { start, root } from "../../tools/chrome.mjs";

const dir = join(root, "probes/drink-can"), shots = join(dir, "shots");
const hero = JSON.parse(readFileSync(join(dir, "spec.json"), "utf8")).facts.exceptions["hero angle"];
const centre = (w, h) => ({ x: (1920 - w) / 2, y: (1080 - h) / 2, width: w, height: h });

const c = await start({ slot: 1 });
try {
  await c.view(1920, 1080);
  await c.call("Page.navigate", { url: `http://localhost:${c.port}/probes/tools/probe.html?object=drink-can` });
  if (!(await c.until("window.probe && window.probe.ready", 30))) throw new Error(`the probe page didn't start: ${c.errors.join("; ")}`);
  const shot = async (name, opts, clip) => {
    const info = await c.ev(`window.probe.show(${JSON.stringify(opts)})`);
    await c.shot(join(shots, `${name}.png`), clip ? { clip: { ...clip, scale: 1 } } : {});
    console.log(name, JSON.stringify(info));
  };
  const v = "standard 12 oz";
  await shot("near-spec-hero-sealed", { variant: v, state: "sealed", view: "near", ...hero }, centre(480, 360));
  await shot("near-spec-hero-opened", { variant: v, state: "opened", view: "near", ...hero }, centre(480, 360));
  await shot("far-spec-hero", { variant: v, view: "far", ...hero }, centre(160, 120));
  await shot("side", { view: "sheet", rows: [{ state: "sealed" }], turn: 0, tilt: 4 });
  await shot("bottom-standard-12-oz", { variant: v, turn: 20, tilt: -55 }, centre(900, 900));
  await shot("bottom-flat-top", { variant: "flat top", turn: 20, tilt: -55 }, centre(900, 900));
  if (c.errors.length) console.log("errors:", c.errors);
} finally { c.stop(); }
