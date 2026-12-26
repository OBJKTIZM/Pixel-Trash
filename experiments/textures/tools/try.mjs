// Asks a kit-painted model how much its story asked for and how far the kit held it back, at each age, and times it.
//   node experiments/textures/tools/try.mjs oil-drum
import { open } from "./headless.mjs";
const page = await open("/experiments/textures/tools/colour-stage.html", "window.colour?.ready");
for (const f of process.argv.slice(2)) try { console.log(f, await page.evaluate(`(async () => { const m = await import("/experiments/textures/${f}/model.js"), out = []; for (const age of m.ages) { const t = performance.now(), g = m.default("lowest", { age }); let mat; g.traverse((o) => { if (o.isMesh) mat ??= o.material; }); out.push({ age, ms: Math.round(performance.now() - t), ...mat.userData }); } return JSON.stringify(out); })()`)); } catch (e) { console.log(f, "FAILED", e.message); }
page.stop(); process.exit(0);
