// Probe: oil drum. Views the shared runner doesn't take. Run after run.mjs: node field-guide/probes/oil-drum/extra-shots.mjs
// 1. The spec's Open question, "do 16 sides read round?": the drum at 12, 16, 20 and 24 sides (and 96, as a true circle to
//    compare with), at the judging distance (2 m) and at half of it (1 m), from the hero angle, from straight above and from low
//    down. From above it measures how round the top's outline is on screen: the outline's distance from the middle along 720
//    rays, each found to a fraction of a pixel from the antialiased edge, and how far it swings (the car tire's method, copied).
// 2. The switches (hazard diamond, spill streaks) and missing bungs; the spill streaks where the spec says they can't come.
// 3. Every damage on every variant at 2 m, and close-ups of the dents, holes and the open head.
// 4. The open head at the ends of the object's ranges (the runner only builds the first variant there), measured back.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { start, root } from "../../tools/chrome.mjs";

const dir = join(root, "probes/oil-drum"), shots = join(dir, "shots");
const c = await start({ slot: 7 });
try {
  await c.view(1920, 1080);
  await c.call("Page.navigate", { url: `http://localhost:${c.port}/probes/tools/probe.html?object=oil-drum` });
  if (!(await c.until("window.probe && window.probe.ready", 30))) throw new Error(`the probe page didn't start: ${c.errors.join("; ")}`);
  await c.ev(`(async () => {
    const P = await import("/probes/tools/probe.js"), kit = await import("/probes/oil-drum/build.js");
    const spec = await (await fetch("/probes/oil-drum/spec.json", { cache: "no-store" })).json();
    const view = document.getElementById("view");
    const draw = (o, { turn = 20, tilt = 30, distance = 2 } = {}) => {
      const m = kit.build(spec, o), b = P.box(m.group), target = b.getCenter(new P.THREE.Vector3());
      P.look(target, { turn, tilt, distance, fit: b, width: 1920, height: 1080 });
      P.draw([m.group]);
      return { m, target };
    };
    const roundness = (o, distance) => {
      const { m } = draw(o, { turn: 0, tilt: 89.9, distance });
      const cv = document.createElement("canvas"); cv.width = 1920; cv.height = 1080;
      const ctx = cv.getContext("2d"); ctx.drawImage(view, 0, 0);
      const img = ctx.getImageData(0, 0, 1920, 1080).data;
      const px = (x, y) => { const i = (Math.round(y) * 1920 + Math.round(x)) * 4; return [img[i], img[i + 1], img[i + 2]]; };
      const bilin = (x, y) => { const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, a = px(x0, y0), b = px(x0 + 1, y0), c2 = px(x0, y0 + 1), d = px(x0 + 1, y0 + 1); return a.map((v, k) => v * (1 - fx) * (1 - fy) + b[k] * fx * (1 - fy) + c2[k] * (1 - fx) * fy + d[k] * fx * fy); };
      const bg = px(4, 4), dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      return { m, bilin, bg, dist };
    };
    window.extra = { spec, kit, P, draw, view, roundness };
  })()`);
  const measureRound = async (o, distance) => c.ev(`(() => {
    const { m, bilin, bg, dist } = window.extra.roundness(${JSON.stringify(o)}, ${distance});
    const { P } = window.extra;
    const isObj = (x, y) => dist(bilin(x, y), bg) > 12;
    let l = 0, r = 1919, t = 0, b = 1079;
    while (l < 1919 && !isObj(l, 540)) l++; while (r > 0 && !isObj(r, 540)) r--;
    while (t < 1079 && !isObj(960, t)) t++; while (b > 0 && !isObj(960, b)) b--;
    const cx = (l + r) / 2, cy = (t + b) / 2, R0 = (r - l) / 2;
    const radii = [];
    for (let k = 0; k < 720; k++) {
      const a = (k / 720) * Math.PI * 2, ux = Math.cos(a), uy = Math.sin(a);
      const near = R0 - 14, far = R0 + 10, inside = bilin(cx + ux * (near - 3), cy + uy * (near - 3)), full = Math.max(dist(inside, bg), 1);
      let e = near;
      for (let s = near; s < far; s += 0.25) e += 0.25 * Math.min(Math.max(dist(bilin(cx + ux * s, cy + uy * s), bg) / full, 0), 1);
      radii.push(e);
    }
    const mean = radii.reduce((s, v) => s + v, 0) / radii.length;
    const sd = Math.sqrt(radii.reduce((s, v) => s + (v - mean) ** 2, 0) / radii.length);
    return { sides: m.sides, triangles: P.objectTriangles(m.group), closure: P.closureTriangles(m.group), radiusPx: +mean.toFixed(2), swingPx: +(Math.max(...radii) - Math.min(...radii)).toFixed(2), sdPx: +sd.toFixed(3) };
  })()`);

  // A row of crops at their real pixel size: each config drawn, then a window round the drum copied into one picture.
  const montage = async (name, configs, { w, h, distance, turn = 20, tilt = 30 }) => {
    const url = await c.ev(`(() => {
      const { draw, view } = window.extra, configs = ${JSON.stringify(configs)}, w = ${w}, h = ${h};
      const out = document.createElement("canvas"); out.width = w * configs.length; out.height = h;
      const ctx = out.getContext("2d");
      configs.forEach((o, i) => {
        draw(o, { turn: o.turn ?? ${turn}, tilt: o.tilt ?? ${tilt}, distance: o.distance ?? ${distance} });
        ctx.drawImage(view, (1920 - w) / 2, (1080 - h) / 2, w, h, i * w, 0, w, h);
        ctx.fillStyle = "#222"; ctx.font = "14px sans-serif"; ctx.fillText(o.label, i * w + 8, 18);
      });
      return out.toDataURL("image/png");
    })()`);
    writeFileSync(join(shots, `${name}.png`), Buffer.from(url.split(",")[1], "base64"));
  };

  const out = { roundness: {} };
  const sidesList = [12, 16, 20, 24];
  for (const variant of ["55 gallon", "open head", "30 gallon"]) {
    out.roundness[variant] = {};
    for (const distance of [2, 1]) {
      out.roundness[variant][`${distance} m`] = [];
      for (const sides of [...sidesList, 96]) out.roundness[variant][`${distance} m`].push(await measureRound({ variant, sides }, distance));
    }
  }
  const slug = (t) => t.replace(/\W+/g, "-");
  for (const variant of ["55 gallon", "open head"]) {
    const cfg = sidesList.map((sides) => ({ variant, sides, label: `${sides} sides` }));
    await montage(`sides-${slug(variant)}-hero-2m`, cfg, { w: 360, h: 560, distance: 2 });
    await montage(`sides-${slug(variant)}-hero-1m`, cfg, { w: 760, h: 1000, distance: 1 });
    await montage(`sides-${slug(variant)}-above-2m`, cfg, { w: 420, h: 420, distance: 2, turn: 0, tilt: 89.9 });
    await montage(`sides-${slug(variant)}-low-2m`, cfg, { w: 360, h: 560, distance: 2, turn: 20, tilt: 5 });
  }

  // The switches and missing bungs
  await montage("switches-2m", [
    { variant: "55 gallon", label: "plain" },
    { variant: "55 gallon", switches: { "hazard diamond": true }, label: "hazard diamond" },
    { variant: "55 gallon", switches: { "spill streaks": true }, label: "spill streaks" },
    { variant: "55 gallon", switches: { "large bung": false, "small bung": false }, label: "both bungs missing" },
    { variant: "55 gallon", switches: { "large bung": false, "spill streaks": true }, label: "streaks asked, large bung missing" },
    { variant: "open head", switches: { "spill streaks": true, "hazard diamond": true }, label: "open head, both switches asked" },
  ], { w: 400, h: 560, distance: 2 });
  await montage("switches-1m", [
    { variant: "55 gallon", switches: { "hazard diamond": true }, label: "hazard diamond", turn: 60, tilt: 15 },
    { variant: "55 gallon", switches: { "spill streaks": true }, label: "spill streaks", turn: 80, tilt: 35 },
    { variant: "55 gallon", switches: { "large bung": false, "small bung": false }, label: "both bungs missing", tilt: 55 },
  ], { w: 760, h: 1000, distance: 1.1 });

  // Every damage on every variant at 2 m, and close-ups
  for (const variant of ["55 gallon", "open head", "30 gallon"])
    await montage(`damage-${slug(variant)}-2m`, ["dented", "crushed from the side", "flattened", "burned", "rusted through", "shot"].map((damage) => ({ variant, damage, label: damage })), { w: 380, h: 560, distance: 2 });
  await montage("damage-close-1m", [
    { variant: "55 gallon", damage: "dented", label: "dented, 1 m", turn: 30, tilt: 20 },
    { variant: "55 gallon", damage: "rusted through", label: "rusted through, 1 m", turn: 10, tilt: 15 },
    { variant: "55 gallon", damage: "shot", label: "shot, entry side, 1 m", turn: 10, tilt: 10 },
    { variant: "55 gallon", damage: "shot", label: "shot, exit side, 1 m", turn: 190, tilt: 10 },
    { variant: "55 gallon", damage: "burned", label: "burned, head, 1 m", turn: 20, tilt: 25 },
  ], { w: 760, h: 1000, distance: 1 });
  // The shared lists' dent (a tenth of a fifth of the face) against deeper ones, to see what reads
  await montage("dent-depths-2m", [1, 2, 3, 4].map((k) => ({ variant: "55 gallon", damage: "dented", dentScale: k, label: `dents ${k} x the shared depth (${(k * 11.5).toFixed(0)} mm)`, turn: 30, tilt: 20 })), { w: 380, h: 560, distance: 2 });
  await montage("open-head-1m", [
    { variant: "open head", state: "sealed", label: "sealed: ring, lever, lid", tilt: 25 },
    { variant: "open head", state: "opened", label: "opened: curl, inside", tilt: 50 },
    { variant: "open head", state: "sealed", tints: { drum: "black" }, label: "sealed, black", tilt: 25 },
    { variant: "open head", state: "opened", tints: { drum: "red", inside: "red-brown" }, label: "opened, red, red-brown lining", tilt: 50 },
  ], { w: 760, h: 1000, distance: 1 });
  await montage("tints-2m", ["blue", "black", "red", "green", "yellow", "gray", "white"].map((drum, i) => ({ variant: "55 gallon", tints: { drum, print: drum === "white" || drum === "yellow" ? "black" : i % 2 ? "yellow" : "white" }, label: drum })), { w: 320, h: 560, distance: 2 });

  // The open head at the ends of the object's ranges, measured back (the runner's range ends use only the first variant)
  out.openHeadEnds = await c.ev(`(() => {
    const { spec, kit, P } = window.extra, facts = spec.facts, base = P.resolve(facts, "open head").sizes, list = [];
    for (const name of Object.keys(facts.shape.sizes).filter((k) => facts.shape.sizes[k].range)) {
      const r = P.rangeOf(facts, name, base);
      for (const [end, v] of [["low", r[0]], ["high", r[1]]]) for (const state of ["sealed", "opened"]) {
        const m = kit.build(spec, { variant: "open head", state, sizes: { [name]: v } }), got = kit.measure(m), bad = [];
        for (const [k, want] of Object.entries(m.sizes)) { const g = got[k]; if (!g) continue; const val = g.corners ?? g.value; if (Math.abs(val - want) > 1) bad.push(k + " " + val.toFixed(1) + " not " + want.toFixed(1)); }
        const s = P.resolve(facts, "open head", { [name]: v }).sizes, R = s.diameter / 2, Rb = R - s["hoop stand-out"];
        if (Rb + s["ring stand-out"] <= R) bad.push("the clamp ring doesn't stand past the hoops");
        if (s.height - s["ring height"] <= s.height - s["hoop rise"] + s["hoop band"] / 2) bad.push("the clamp ring reaches the upper hoop");
        list.push({ size: name, end, value: +v.toFixed(1), state, triangles: P.objectTriangles(m.group), problems: bad });
      }
    }
    return list;
  })()`);
  writeFileSync(join(dir, "extra.json"), JSON.stringify(out, null, 2) + "\n");
  console.log(JSON.stringify(out.roundness, null, 1));
  console.log("open head ends with problems:", out.openHeadEnds.filter((x) => x.problems.length));
  if (c.errors.length) console.log("errors:", c.errors);
} finally { c.stop(); }
