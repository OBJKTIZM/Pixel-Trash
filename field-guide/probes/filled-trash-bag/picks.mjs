// This probe's own extra shots. The shared runner only builds variants, states and damage, so the picks, the switch,
// the closures, the other tints (sent as the browser sends them, in the picks by zone name) and the "does the open mouth read from above" question are drawn here.
// Usage, after run.mjs: node field-guide/probes/filled-trash-bag/picks.mjs     Writes picks.json and shots/.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { start, root } from "../../tools/chrome.mjs";

const dir = join(root, "probes/filled-trash-bag"), shots = join(dir, "shots");
const c = await start({ slot: 7 });
try {
  await c.view(1920, 1080);
  await c.call("Page.navigate", { url: `http://localhost:${c.port}/probes/tools/probe.html?object=filled-trash-bag` });
  if (!(await c.until("window.probe && window.probe.ready", 30))) throw new Error(`the probe page didn't start: ${c.errors.join("; ")}`);

  await c.ev(`(async () => {
    const P = await import("/probes/tools/probe.js"), kit = await import("/probes/filled-trash-bag/build.js");
    const spec = await (await fetch("/probes/filled-trash-bag/spec.json", { cache: "no-store" })).json();
    const { THREE } = P, hero = spec.shared.hero, canvas = document.getElementById("view");
    const first = Object.keys(spec.facts.variants)[0];
    const make = (o) => kit.build(spec, { variant: first, ...o });
    const labels = document.createElement("div");
    document.body.append(labels);
    document.getElementById("note").textContent = "";

    // A row of models side by side, each with its name under it.
    function row(items, { tilt = hero.tilt, gap = 0.12 } = {}) {
      const all = new THREE.Group(), made = [];
      let x = 0;
      for (const [name, o] of items) {
        const m = make(o), b = P.box(m.group), w = b.max.x - b.min.x;
        m.group.position.x = x + w / 2;
        x += w + gap;
        all.add(m.group);
        made.push([name, m.group]);
      }
      all.position.x = -(x - gap) / 2;
      const b = P.box(all), s = b.getSize(new THREE.Vector3()), target = b.getCenter(new THREE.Vector3());
      const distance = (s.x / 2) / (Math.tan(THREE.MathUtils.degToRad(30)) * 16 / 9) * 1.2 + s.z;
      P.look(target, { turn: 0, tilt, distance, fit: b, width: 1920, height: 1080 });
      P.draw([all]);
      labels.innerHTML = "";
      const cam = lastCamera;
      for (const [name, g] of made) {
        const bb = P.box(g), p = new THREE.Vector3((bb.min.x + bb.max.x) / 2, 0, bb.max.z).project(cam);
        const d = document.createElement("div");
        d.textContent = name;
        d.style.cssText = "position:fixed;transform:translate(-50%,0);font:22px system-ui;color:#111;white-space:nowrap;left:" + (p.x + 1) * 960 + "px;top:" + ((1 - p.y) * 540 + 26) + "px";
        labels.append(d);
      }
    }

    // One model at a distance, looked at from the hero angle.
    function one(o, { distance = 2, tilt = hero.tilt, prepare } = {}) {
      labels.innerHTML = "";
      const m = make(o), b = P.box(m.group);
      prepare?.(m);
      P.look(b.getCenter(new THREE.Vector3()), { turn: hero.turn, tilt, distance, fit: b, width: 1920, height: 1080 });
      P.draw([m.group]);
      return m;
    }

    const { scene, camera: lastCamera } = P.stage(canvas);   // a fresh stage, so this script holds the camera

    const pixels = () => {
      const k = document.createElement("canvas");
      k.width = 1920; k.height = 1080;
      const x = k.getContext("2d", { willReadFrequently: true });
      x.drawImage(canvas, 0, 0);
      return x.getImageData(0, 0, 1920, 1080).data;
    };
    // How much of the printed mouth is seen, and how dark it is against the film round it.
    function mouth(o, view) {
      const flag = new THREE.MeshBasicMaterial({ color: 0xff00ff, toneMapped: false });
      one({ ...o, state: "open" }, { ...view, prepare: (m) => { m.group.getObjectByName("mouth").material = flag; } });
      const flagged = pixels(), mask = [];
      for (let i = 0; i < flagged.length; i += 4) if (flagged[i] > 240 && flagged[i + 1] < 20 && flagged[i + 2] > 240) mask.push(i);
      const lum = (d, i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      const mean = (list, d) => (list.length ? list.reduce((a, i) => a + lum(d, i), 0) / list.length : null);
      one({ ...o, state: "open" }, { ...view, prepare: (m) => { for (const n of ["body", "neck"]) m.group.getObjectByName(n).visible = true; } });
      const printed = mean(mask, pixels());
      const inside = new Set(mask), ring = new Set();
      for (const i of mask) for (const d of [-24, 24, -1920 * 24, 1920 * 24]) if (!inside.has(i + d)) ring.add(i + d);
      const around = mean([...ring], pixels());
      one({ ...o, state: "open", mouth: o.film ?? (o.picks?.film === "white" ? "#c9cbc6" : "#1d1f23") }, view);
      const unprinted = mean(mask, pixels());
      const r = (v) => (v == null ? null : Math.round(v));
      return { pixels: mask.length, brightnessPrinted: r(printed), brightnessUnprinted: r(unprinted), brightnessAround: r(around) };
    }

    function numbers(o) {
      const m = make(o), s = kit.measure(m), out = { triangles: P.triangles(m.group) };
      for (const [k, v] of Object.entries(s)) out[k] = +v.value.toFixed(1);
      const b = P.box(m.group);
      out["whole box"] = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z].map((v) => Math.round(v * 1000));
      return out;
    }

    window.extra = { row, one, mouth, numbers, kit, make, P };
    return true;
  })()`);

  const shot = async (name, script, clip) => {
    await c.ev(`(() => { ${script}; return true; })()`);
    await c.shot(join(shots, `${name}.png`), clip ? { clip: { ...clip, scale: 1 } } : {});
  };
  const middle = (w, h) => ({ x: (1920 - w) / 2, y: (1080 - h) / 2, width: w, height: h });
  const J = JSON.stringify;

  const lumps = [["full and round", { lump: "full and round" }], ["press out", { lump: "press out" }], ["press out + corner", { lump: "press out", switches: { "corner pressing out": true } }], ["slump", { lump: "slump" }], ["overstuff", { lump: "overstuff" }]];
  const closures = [["drawstring bow", {}], ["knotted", { closure: "knotted" }], ["twist tie", { closure: "twist tie" }], ["white film, drawstring", { picks: { film: "white" } }], ["white film, open", { state: "open", picks: { film: "white" } }], ["large bag, dark green", { variant: "large bag 33 gal", picks: { film: "dark green" } }]];
  const damage = [["whole", {}], ["torn", { damage: "torn" }], ["flattened", { damage: "flattened" }], ["melted", { damage: "melted" }], ["open, flattened", { state: "open", damage: "flattened" }]];

  await shot("picks-lumps", `extra.row(${J(lumps)})`, middle(1920, 700));
  await shot("picks-closures", `extra.row(${J(closures)})`, middle(1920, 700));
  await shot("damage-all", `extra.row(${J(damage)})`, middle(1920, 700));
  await shot("near-open", `extra.one({ state: "open" })`, middle(480, 360));
  await shot("near-open-deep", `extra.one({ state: "open", dip: 0.58 })`, middle(480, 360));
  await shot("near-knotted", `extra.one({ closure: "knotted" })`, middle(480, 360));
  await shot("near-twist-tie", `extra.one({ closure: "twist tie" })`, middle(480, 360));
  await shot("close-drawstring", `extra.one({}, { distance: 0.9 })`, middle(900, 700));
  await shot("close-open", `extra.one({ state: "open" }, { distance: 0.9 })`, middle(900, 700));
  await shot("far-drawstring-white", `extra.one({ picks: { film: "white" } }, { distance: 10 })`, middle(160, 120));

  const results = { lumps: {}, closures: {}, damage: {}, mouth: {} };
  for (const [n, o] of lumps) results.lumps[n] = await c.ev(`extra.numbers(${J(o)})`);
  for (const [n, o] of closures) results.closures[n] = await c.ev(`extra.numbers(${J(o)})`);
  for (const [n, o] of damage) results.damage[n] = await c.ev(`extra.numbers(${J(o)})`);
  for (const [n, o, view] of [["black, 2 m, hero", {}, {}], ["black, 2 m, tilt 60", {}, { tilt: 60 }], ["black, 10 m, hero", {}, { distance: 10 }], ["white, 2 m, hero", { picks: { film: "white" } }, {}], ["black, 2 m, hero, the first round's deep mouth", { dip: 0.58 }, {}]])
    results.mouth[n] = await c.ev(`extra.mouth(${J(o)}, ${J(view)})`);

  const normal = await c.ev(`extra.make({}).normalCanvas.toDataURL("image/png")`);
  writeFileSync(join(shots, "texture-normal.png"), Buffer.from(normal.split(",")[1], "base64"));
  results.errors = c.errors;
  writeFileSync(join(dir, "picks.json"), JSON.stringify(results, null, 2) + "\n");
  console.log(JSON.stringify(results));
} finally { c.stop(); }
