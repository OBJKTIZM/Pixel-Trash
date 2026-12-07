// Probe: oil drum. Views the shared runner doesn't take. Run after run.mjs: node field-guide/probes/oil-drum/extra-shots.mjs
// 1. The spec's Open question, "do 16 sides read round?": the drum at 12, 16, 20 and 24 sides (and 96, as a true circle to
//    compare with), at the judging distance (2 m) and at half of it (1 m), from the hero angle, from straight above and from low
//    down. From above it measures how round the top's outline is on screen: the outline's distance from the middle along 720
//    rays, each found to a fraction of a pixel from the antialiased edge, and how far it swings (the car tire's method, copied).
// 2. The switches (hazard diamond, spill streaks) and missing bungs; the spill streaks where the spec says they can't come.
// 3. Every damage on every variant at 2 m, and close-ups of the dents, holes and the open head.
// 4. The open head at the ends of the object's ranges and its own (the lever's length), and the 30 gallon at the ends of its
//    height range (the runner only builds the first variant there), measured back.
// Quick check on draft 0.3: the dents and the side crush at 2 m and 1 m, with the crush measured across; the lever at 1 m;
// the burned open head; the bungs at 12 and 6 sides; the drum at 2 m from the hero angle.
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
      if (o.aimY != null) target.y = o.aimY;   // a close shot aimed at a height, in metres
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
  // Draft 0.3's dents: the old shared depth (a third of the new), the new depth without and with the darkening, and the upper
  // dent placed on the print
  await montage("dent-depths-2m", [
    { variant: "55 gallon", damage: "dented", dentScale: 1 / 3, dentDark: false, label: "draft 0.2 depth (11 mm), plain" },
    { variant: "55 gallon", damage: "dented", dentDark: false, label: "0.3 depth (34 mm), not darkened" },
    { variant: "55 gallon", damage: "dented", label: "0.3 depth, darkened (as built)" },
    { variant: "55 gallon", damage: "dented", dentOnPrint: true, label: "0.3, upper dent on the print" },
  ], { w: 380, h: 560, distance: 2 });
  // Dents and the side crush from the hero angle, at 2 m and 1 m, beside the whole drum
  const dc = [
    { variant: "55 gallon", label: "whole" },
    { variant: "55 gallon", damage: "dented", label: "dented" },
    { variant: "55 gallon", damage: "crushed from the side", label: "crushed from the side" },
    { variant: "55 gallon", damage: "crushed from the side", turn: 60, tilt: 10, label: "crushed, facing the cave" },
    { variant: "55 gallon", damage: "crushed from the side", turn: -40, tilt: 10, label: "crushed, from the far side" },
  ];
  await montage("dents-crushed-2m", dc, { w: 380, h: 560, distance: 2 });
  await montage("dents-crushed-1m", dc.slice(1, 4), { w: 760, h: 1000, distance: 1 });
  await montage("crushed-above-2m", [{ variant: "55 gallon", damage: "crushed from the side", label: "crushed, from above" }], { w: 420, h: 420, distance: 2, turn: 0, tilt: 89.9 });
  // The open head's lever at 1 m, at the default, both ends of its range, and at the ladder's side counts
  await montage("lever-1m", [
    { variant: "open head", label: "lever 180 mm, 20 sides", turn: 0, tilt: 15, aimY: 0.7 },
    { variant: "open head", sizes: { "lever length": 150 }, label: "lever 150 mm", turn: 0, tilt: 15, aimY: 0.7 },
    { variant: "open head", sizes: { "lever length": 220 }, label: "lever 220 mm (crosses a corner)", turn: 0, tilt: 15, aimY: 0.7 },
    { variant: "open head", sides: 12, label: "lever 180 mm, 12 sides", turn: 0, tilt: 15, aimY: 0.7 },
    { variant: "open head", label: "hero angle", tilt: 25, aimY: 0.7 },
  ], { w: 760, h: 700, distance: 1 });
  // Burned: the closed head bulges, the open head's lid doesn't
  await montage("burned-1m", [
    { variant: "55 gallon", damage: "burned", label: "55 gallon burned: the head bulges", tilt: 35, aimY: 0.75 },
    { variant: "open head", damage: "burned", label: "open head burned: no bulge", tilt: 35, aimY: 0.75 },
    { variant: "55 gallon", damage: "burned", label: "55 gallon burned, from the side", turn: 90, tilt: 3, aimY: 0.85 },
    { variant: "open head", damage: "burned", label: "open head burned, from the side", turn: 90, tilt: 3, aimY: 0.85 },
  ], { w: 760, h: 700, distance: 1 });
  await montage("burned-2m", [
    { variant: "55 gallon", damage: "burned", label: "55 gallon burned" },
    { variant: "open head", damage: "burned", label: "open head burned" },
  ], { w: 380, h: 560, distance: 2 });
  // The bungs at 12 sides (as built) and 6 (the first step down), at 1 m and 2 m
  await montage("bungs-sides", [
    { variant: "55 gallon", label: "bungs 12 sides, 1 m", tilt: 50, distance: 1, aimY: 0.85 },
    { variant: "55 gallon", bungSides: 6, label: "bungs 6 sides, 1 m", tilt: 50, distance: 1, aimY: 0.85 },
    { variant: "55 gallon", label: "bungs 12 sides, 2 m", tilt: 30 },
    { variant: "55 gallon", bungSides: 6, label: "bungs 6 sides, 2 m", tilt: 30 },
  ], { w: 760, h: 700, distance: 2 });
  // The drum at 2 m from the hero angle, every variant, as built (20 sides)
  await montage("hero-2m", [
    { variant: "55 gallon", label: "55 gallon" },
    { variant: "open head", label: "open head, sealed" },
    { variant: "open head", state: "opened", label: "open head, opened" },
    { variant: "30 gallon", label: "30 gallon" },
  ], { w: 380, h: 560, distance: 2 });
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
    const own = facts.variants["open head"], ownRanged = Object.keys(own).filter((k) => own[k]?.range);
    for (const name of [...Object.keys(facts.shape.sizes).filter((k) => facts.shape.sizes[k].range), ...ownRanged]) {
      const r = P.rangeOf(facts, name, base, facts.shape.sizes[name] ?? own[name]);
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
  // The 30 gallon at both ends of its own height range (draft 0.3), measured back
  out.thirtyGallonEnds = await c.ev(`(() => {
    const { spec, kit, P } = window.extra, facts = spec.facts, list = [];
    for (const ratio of facts.variants["30 gallon"].height.range) {
      const h = ratio * facts.variants["30 gallon"].diameter, m = kit.build(spec, { variant: "30 gallon", sizes: { height: h } }), got = kit.measure(m), bad = [];
      for (const [k, want] of Object.entries(m.sizes)) { const g = got[k]; if (!g) continue; const val = g.corners ?? g.value; if (Math.abs(val - want) > 1) bad.push(k + " " + val.toFixed(1) + " not " + want.toFixed(1)); }
      list.push({ ratio, height: +h.toFixed(1), problems: [...bad, ...kit.fits(spec, { ...P.resolve(facts, "30 gallon").sizes, height: h })] });
    }
    return list;
  })()`);
  // The side crush measured from the mesh: across the cave at its deepest point, and the other way, as shares of the diameter
  out.crushed = await c.ev(`(() => {
    const { spec, kit, P } = window.extra, list = [];
    for (const variant of ["55 gallon", "open head", "30 gallon"]) {
      const m = kit.build(spec, { variant, damage: "crushed from the side" }), { a0, mid } = m.cave, ux = Math.sin(a0), uz = Math.cos(a0);
      const pts = P.points(m.group, (o) => o.name === "body").filter((q) => Math.abs(q.y * 1000 - mid) < 1);
      const u = pts.map((q) => q.x * ux + q.z * uz), v = pts.map((q) => q.x * uz - q.z * ux), D = m.L.D, Rb = m.L.Rb;
      // Through the deepest point: the near and far points on the cave's line (smallest |v|), and the widest either way
      const onLine = (sign) => pts.map((q, i) => ({ u: u[i], v: Math.abs(v[i]) })).filter((q) => Math.sign(q.u) === sign).sort((a, b) => a.v - b.v)[0];
      const near = onLine(1), farP = onLine(-1);
      const far = pts.filter((q, i) => u[i] < (-0.6 * Rb) / 1000);
      list.push({ variant, diameter: D, deepestAcrossMm: +((near.u - farP.u) * 1000).toFixed(1), deepestAcrossShare: +(((near.u - farP.u) * 1000) / D).toFixed(3),
        caveDepthMm: +(Rb - near.u * 1000).toFixed(1), widestAlongCaveMm: +((Math.max(...u) - Math.min(...u)) * 1000).toFixed(1),
        otherWayMm: +((Math.max(...v) - Math.min(...v)) * 1000).toFixed(1), otherWayShareOfBody: +(((Math.max(...v) - Math.min(...v)) * 1000) / (2 * Rb)).toFixed(3), otherWayShareOfDiameter: +(((Math.max(...v) - Math.min(...v)) * 1000) / D).toFixed(3),
        farSideMovedMm: +Math.max(...far.map((q) => { const a = Math.atan2(q.x, q.z), st = (2 * Math.PI) / m.sides, f = Math.floor((a + Math.PI) / st), c = -Math.PI + (f + 0.5) * st; return Math.abs(Math.hypot(q.x, q.z) * 1000 - (Rb * Math.cos(Math.PI / m.sides)) / Math.cos(a - c)); })).toFixed(1) });
    }
    return list;
  })()`);
  writeFileSync(join(dir, "extra.json"), JSON.stringify(out, null, 2) + "\n");
  console.log(JSON.stringify(out.roundness, null, 1));
  console.log("open head ends with problems:", out.openHeadEnds.filter((x) => x.problems.length), "of", out.openHeadEnds.length);
  console.log("30 gallon ends:", JSON.stringify(out.thirtyGallonEnds));
  console.log("crushed:", JSON.stringify(out.crushed, null, 1));
  if (c.errors.length) console.log("errors:", c.errors);
} finally { c.stop(); }
