// Probe: hand truck. Views the shared runner doesn't take: from behind and the side, the second damage, the other picks,
// a spaced line-up and a whole-object crop at the judging distance. Also counts the range corners by problem.
// Usage, from the repo root: node field-guide/probes/hand-truck/extra-shots.mjs      (after run.mjs)
import { join } from "node:path";
import { start, root } from "../../tools/chrome.mjs";

const shots = join(root, "probes/hand-truck/shots");
const c = await start({ slot: 7 });
try {
  await c.view(1920, 1080);
  await c.call("Page.navigate", { url: `http://localhost:${c.port}/probes/tools/probe.html?object=hand-truck` });
  if (!(await c.until("window.probe && window.probe.ready", 30))) throw new Error(`the probe page didn't start: ${c.errors.join("; ")}`);
  await c.ev(`(async () => {
    const P = await import("/probes/tools/probe.js"), kit = await import("/probes/hand-truck/build.js");
    const spec = await (await fetch("/probes/hand-truck/spec.json", { cache: "no-store" })).json();
    window.extra = {
      line(list, { turn = 20, tilt = 30, distance = null, gap = 0.15, along = "x" } = {}) {
        const all = new P.THREE.Group();
        let x = 0;
        for (const o of list) {
          const m = kit.build(spec, o), b = P.box(m.group), w = b.max[along] - b.min[along];
          m.group.position[along] = x + w / 2; x += w + gap; all.add(m.group);
        }
        const centre = P.box(all).getCenter(new P.THREE.Vector3());
        all.position[along] -= centre[along];
        const b = P.box(all), target = b.getCenter(new P.THREE.Vector3());
        P.look(target, { turn, tilt, distance, fit: b, width: 1920, height: 1080 });
        P.draw([all]);
        return P.screenHeight(all, 1080);
      },
      ranges() {
        const names = Object.keys(spec.facts.shape.sizes).filter((k) => spec.facts.shape.sizes[k].range), base = P.resolve(spec.facts, null).sizes, count = {};
        let broken = 0;
        for (let mask = 0; mask < 1 << names.length; mask++) {
          const picks = {};
          names.forEach((n, i) => { picks[n] = P.rangeOf(spec.facts, n, { ...base, ...picks })[(mask >> i) & 1]; });
          const problems = kit.fits(spec, picks);
          if (problems.length) broken++;
          for (const p of problems) { const k = p.replace(/\\d+ mm/, "some mm"); count[k] = (count[k] || 0) + 1; }
        }
        return { corners: 1 << names.length, broken, count };
      },
    };
  })()`);
  const shot = async (name, list, opts, w = 1400, h = 1000) => {
    const px = await c.ev(`window.extra.line(${JSON.stringify(list)}, ${JSON.stringify(opts)})`);
    await c.shot(join(shots, `${name}.png`), { clip: { x: (1920 - w) / 2, y: (1080 - h) / 2, width: w, height: h, scale: 1 } });
    console.log(name, `${px.toFixed(0)} px tall`);
  };
  const std = "standard 50 in", con = "convertible 52 in", app = "appliance 60 in", cart = "lying back as a cart";
  await shot("line-up", [{ variant: std }, { variant: "tall 54 in" }, { variant: con, state: "upright" }, { variant: con, state: cart }, { variant: app }], { turn: 25, tilt: 20 }, 1920, 1080);
  await shot("back", [{ variant: std }, { variant: con, state: "upright" }, { variant: app }], { turn: 155, tilt: 20 });
  await shot("side", [{ variant: std }, { variant: app }, { variant: con, state: "upright" }, { variant: con, state: cart }], { turn: 90, tilt: 0, along: "z" }, 1920, 800);
  await shot("deflated", [{ variant: std }, { variant: std, damage: "deflated" }], { turn: 20, tilt: 10 });
  await shot("bent-front", [{ variant: std }, { variant: std, damage: "bent" }], { turn: 0, tilt: 10 });
  await shot("picks", [{ variant: std, picks: { handle: "p-handle" } }, { variant: std, picks: { frame: "bare aluminum channel", tire: "solid rubber" } }, { variant: std, picks: { handle: "continuous loop", "cross straps": "four" }, switches: { "wheel guards": true } }], { turn: 150, tilt: 25 });
  await shot("guards-lying", [{ variant: con, state: "upright", switches: { "wheel guards": true } }, { variant: con, state: cart, switches: { "wheel guards": true } }], { turn: 90, tilt: 0, along: "z" }, 1920, 800);
  await shot("near-whole", [{ variant: std }], { distance: 2 }, 700, 800);
  await shot("near-appliance", [{ variant: app }], { distance: 3 }, 700, 800);
  console.log(JSON.stringify(await c.ev("window.extra.ranges()"), null, 1));
  if (c.errors.length) console.log("errors", c.errors);
} finally { c.stop(); }
