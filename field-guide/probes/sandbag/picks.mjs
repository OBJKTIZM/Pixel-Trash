// Extra shots and numbers the shared runner doesn't take: the lump and closure picks, every damage side by side,
// the closed end, and where a damage's new texels fall. Run after the shared runner: node field-guide/probes/sandbag/picks.mjs
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { start } from "../../tools/chrome.mjs";

const dir = dirname(fileURLToPath(import.meta.url));
const c = await start({ slot: 1 });
try {
  await c.view(1920, 1080);
  await c.call("Page.navigate", { url: `http://localhost:${c.port}/probes/tools/probe.html?object=sandbag` });
  if (!(await c.until("window.probe && window.probe.ready", 30))) throw new Error(`the probe page didn't start: ${c.errors.join("; ")}`);
  await c.ev(`(async () => {
    const P = await import("/probes/tools/probe.js"), kit = await import("/probes/sandbag/build.js");
    const spec = await (await fetch("/probes/sandbag/spec.json", { cache: "no-store" })).json();
    window.mine = { P, kit, spec };
    // Models in a grid of three, spaced by the largest, seen from the hero angle.
    window.mine.grid = (list, { turn = spec.shared.hero.turn, tilt = spec.shared.hero.tilt } = {}) => {
      const all = new P.THREE.Group();
      list.forEach((o, i) => { const m = kit.build(spec, o); m.group.position.set((i % 3) * 0.78, 0, Math.floor(i / 3) * 0.62); all.add(m.group); });
      const b = P.box(all), mid = b.getCenter(new P.THREE.Vector3());
      all.position.x -= mid.x; all.position.z -= mid.z;
      const f = P.box(all); f.expandByVector(new P.THREE.Vector3(-0.07, 0, -0.07));
      P.look(new P.THREE.Vector3(0, 0.04, 0), { turn, tilt, fit: f, width: 1920, height: 1080 });
      P.draw([all]);
    };
    window.mine.one = (o, { turn = spec.shared.hero.turn, tilt = spec.shared.hero.tilt, distance } = {}) => {
      const m = kit.build(spec, o), b = P.box(m.group);
      P.look(b.getCenter(new P.THREE.Vector3()), { turn, tilt, distance, fit: b, width: 1920, height: 1080 });
      P.draw([m.group]);
    };
    window.mine.numbers = () => {
      const n = 128, inside = (x, y, r) => { const u = (x + 0.5) / n, v = (y + 0.5) / n; return u >= r[0] - 1 / n && u <= r[2] + 1 / n && v >= r[1] - 1 / n && v <= r[3] + 1 / n; };
      const compare = (a, b) => {
        const A = P.uvMask(kit.build(spec, a).group), B = P.uvMask(kit.build(spec, b).group);
        const o = { newInKeptSpots: 0, newElsewhere: 0, unused: 0 };
        for (let i = 0; i < A.length; i++) {
          if (B[i] && !A[i]) inside(i % n, Math.floor(i / n), kit.SPOTS.broken) || inside(i % n, Math.floor(i / n), kit.SPOTS.sand) ? o.newInKeptSpots++ : o.newElsewhere++;
          if (A[i] && !B[i]) o.unused++;
        }
        return o;
      };
      const base = { variant: "woven plastic bag" }, out = { against: "woven plastic bag, filled, laid and tamped, tied", texels: {}, models: {} };
      const cases = {
        torn: { damage: "torn" }, shot: { damage: "shot" }, melted: { damage: "melted" }, "torn, sand spill on": { damage: "torn", switches: { "sand spill": true } }, "shot, sand spill on": { damage: "shot", switches: { "sand spill": true } },
        loosen: { lump: "loosen" }, slump: { lump: "slump" }, "set hard with cement": { lump: "set hard with cement" }, "folded under the bag": { closure: "folded under the bag" }, empty: { state: spec.facts["each variant"][1] },
      };
      for (const [name, o] of Object.entries(cases)) {
        out.texels[name] = compare(base, { ...base, ...o });
        const m = kit.build(spec, { ...base, ...o }), b = P.box(m.group);
        out.models[name] = { triangles: P.triangles(m.group), mm: ["x", "y", "z"].map((a) => +((b.max[a] - b.min[a]) * 1000).toFixed(1)), girth: m.empty ? null : +kit.girth(m.group).toFixed(0), measured: Object.fromEntries(Object.entries(kit.measure(m)).filter(([k]) => /spill|neck/.test(k)).map(([k, v]) => [k, +v.value.toFixed(1)])) };
      }
      out.girth = { measured: +kit.girth(kit.build(spec, base).group).toFixed(1), twiceFlatWidth: 2 * P.resolve(spec.facts, "woven plastic bag").sizes["flat width"] };
      out.pxPerMMAt2m = +(1080 / (2 * 2000 * Math.tan(Math.PI / 6))).toFixed(3);
      return out;
    };
  })()`);
  const W = '"woven plastic bag"', H = '"hessian bag"';
  const shot = async (name, code, clip) => { await c.ev(code); await c.shot(join(dir, "shots", `${name}.png`), clip ? { clip: { ...clip, scale: 1 } } : { clip: { x: 360, y: 220, width: 1200, height: 640, scale: 1 } }); };
  await shot("picks-lumps", `window.mine.grid([{variant:${W}},{variant:${W},lump:"loosen"},{variant:${W},lump:"slump"},{variant:${W},lump:"set hard with cement"},{variant:${W},closure:"folded under the bag"},{variant:${H}}])`);
  await shot("picks-damage", `window.mine.grid([{variant:${W},damage:"torn"},{variant:${W},damage:"shot"},{variant:${W},damage:"melted"},{variant:${W},damage:"torn",switches:{"sand spill":true}},{variant:${W},damage:"shot",switches:{"sand spill":true}},{variant:${H},damage:"melted"}], {tilt: 30})`);
  await shot("near-torn-spill", `window.mine.one({variant:${W},damage:"torn",switches:{"sand spill":true}}, {distance: 2})`, { x: 720, y: 360, width: 480, height: 360 });
  await shot("near-empty", `window.mine.one({variant:${W},state:window.mine.spec.facts["each variant"][1]}, {distance: 2})`, { x: 720, y: 360, width: 480, height: 360 });
  await shot("closed-end", `window.mine.one({variant:${H}}, {turn: -55, tilt: 25})`, { x: 510, y: 90, width: 900, height: 900 });
  await shot("near-green-picked", `window.mine.one({variant:${W},picks:{bag:"green","tie cord":"black"}}, {distance: 2})`, { x: 720, y: 360, width: 480, height: 360 });   // colors sent as the browser sends them
  await shot("near-hessian-shot", `window.mine.one({variant:${H},damage:"shot"}, {distance: 2})`, { x: 720, y: 360, width: 480, height: 360 });
  const numbers = await c.ev("window.mine.numbers()");
  numbers.errors = c.errors;
  writeFileSync(join(dir, "picks.json"), JSON.stringify(numbers, null, 2) + "\n");
  console.log(JSON.stringify(numbers, null, 1));
} finally { c.stop(); }
