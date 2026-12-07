// Extra shots the shared runner doesn't take: each variant open and folded from the side, where the kite and the lean show best.
// Run after run.mjs: node field-guide/probes/lawn-chair/extra-shots.mjs
import { join } from "node:path";
import { start, root } from "../../tools/chrome.mjs";

const shots = join(root, "probes/lawn-chair/shots");
const centre = (w, h) => ({ x: (1920 - w) / 2, y: (1080 - h) / 2, width: w, height: h });

const c = await start({ slot: 1 });
try {
  await c.view(1920, 1080);
  await c.call("Page.navigate", { url: `http://localhost:${c.port}/probes/tools/probe.html?object=lawn-chair` });
  if (!(await c.until("window.probe && window.probe.ready", 30))) throw new Error(`the probe page didn't start: ${c.errors.join("; ")}`);
  for (const variant of ["classic", "low beach"]) for (const state of ["open", "folded flat"]) {
    const name = `side-${variant.replace(/\W+/g, "-")}-${state.replace(/\W+/g, "-")}`;
    console.log(name, JSON.stringify(await c.ev(`window.probe.show(${JSON.stringify({ variant, state, turn: 90, tilt: 0 })})`)));
    await c.shot(join(shots, `${name}.png`), { clip: { ...centre(900, 900), scale: 1 } });
  }
  if (c.errors.length) console.log("errors:", c.errors);
} finally { c.stop(); }
