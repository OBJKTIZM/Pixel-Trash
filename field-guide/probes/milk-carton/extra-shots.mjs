// Extra shots the shared runner doesn't take, and a few numbers it doesn't measure: the opened spout from the side and close, the
// screw cap at arm's length sealed and opened, the half pint at arm's length, each damage at arm's length and from other sides,
// brown board with blue print, and the screw cap's triangle steps (the runner steps only whole models, never a pick build).
// Quick check on draft 0.3: the cap against the fin at every range corner, the gable's scores against the ridge at the range ends,
// the spout at its size ends, torn's new texels outside the inside half, and how much of the texture is empty.
// Run after run.mjs: node field-guide/probes/milk-carton/extra-shots.mjs
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { start, root } from "../../tools/chrome.mjs";

const dir = join(root, "probes/milk-carton"), shots = join(dir, "shots");
const centre = (w, h) => ({ x: (1920 - w) / 2, y: (1080 - h) / 2, width: w, height: h });
const screw = { picks: { spout: "screw cap" } };
const list = [
  ["opened-right", { state: "opened", turn: 90, tilt: 10 }, 900],
  ["opened-front", { state: "opened", turn: 0, tilt: 15 }, 900],
  ["opened-above", { state: "opened", turn: 50, tilt: 55 }, 900],
  ["near-opened", { state: "opened", view: "near" }, [480, 360]],
  ["near-screw-cap", { options: screw, view: "near" }, [480, 360]],
  ["near-screw-cap-opened", { state: "opened", options: screw, view: "near" }, [480, 360]],
  ["screw-cap-front", { options: screw, turn: 0, tilt: 20 }, 900],
  ["near-half-pint", { variant: "half pint", view: "near" }, [480, 360]],
  ["near-half-pint-opened", { variant: "half pint", state: "opened", view: "near" }, [480, 360]],
  ["near-quart", { variant: "quart", view: "near" }, [480, 360]],
  ["near-crushed", { damage: "crushed from the side", view: "near" }, [480, 360]],
  ["crushed-above", { damage: "crushed from the side", turn: 20, tilt: 70 }, 900],
  ["near-flattened", { damage: "flattened", view: "near" }, [480, 360]],
  ["flattened-side", { damage: "flattened", turn: 90, tilt: 10 }, 900],
  ["near-torn", { damage: "torn", view: "near" }, [480, 360]],
  ["torn-right", { damage: "torn", turn: 75, tilt: 25 }, 900],
  ["torn-screw-cap", { damage: "torn", options: screw }, 900],
  ["near-torn-screw-cap", { damage: "torn", options: screw, view: "near" }, [480, 360]],
  ["crushed-front", { damage: "crushed from the side", turn: 0, tilt: 10 }, 900],
  ["bottom", { turn: 30, tilt: -60 }, 900],
  ["spout-reach-low", { state: "opened", sizes: { "spout reach": 14.25, "spout tip": 28.5 }, turn: 0, tilt: 15 }, 900],
  ["spout-reach-high", { state: "opened", sizes: { "spout reach": 23.75, "spout tip": 40.375 }, turn: 0, tilt: 15 }, 900],
  ["screw-cap-corner", { options: screw, sizes: { width: 57, height: 57, "fin height": 5.7, "cap diameter": 20.52 }, turn: 90, tilt: 5 }, 900],
  ["tints-brown-blue", { options: { tints: { board: "brown", print: "blue" } } }, 900],
  ["far-opened", { state: "opened", view: "far" }, [160, 120]],
  ["back", { turn: 200, tilt: 30 }, 900],
];

const c = await start({ slot: 1 });
try {
  await c.view(1920, 1080);
  await c.call("Page.navigate", { url: `http://localhost:${c.port}/probes/tools/probe.html?object=milk-carton` });
  if (!(await c.until("window.probe && window.probe.ready", 30))) throw new Error(`the probe page didn't start: ${c.errors.join("; ")}`);
  const info = {};
  for (const [name, opts, size] of list) {
    info[name] = await c.ev(`window.probe.show(${JSON.stringify({ variant: "half gallon", ...opts })})`);
    const [w, h] = Array.isArray(size) ? size : [size, size];
    await c.shot(join(shots, `${name}.png`), { clip: { ...centre(w, h), scale: 1 } });
  }
  // Numbers: the screw cap's ladder, each damage's extent, and the cap against the fin at a range corner
  info.numbers = await c.ev(`(async () => {
    const P = await import("/probes/tools/probe.js"), kit = await import("/probes/milk-carton/build.js");
    const spec = await (await fetch("/probes/milk-carton/spec.json")).json();
    const out = {}, picks = { spout: "screw cap" };
    for (const state of ["sealed", "opened"]) {
      const steps = P.triangleSteps(kit.build, spec, kit.ladder, { variant: "half gallon", state, picks }, [100, 300]);
      const base = P.uvMask(kit.build(spec, { variant: "half gallon", state, picks }).group);
      out["steps " + state] = steps.map((s) => { const m = kit.build(spec, { variant: "half gallon", state, picks, step: s.step, skip: s.skip });
        const parts = m.group.userData.parts.join("|"), closure = P.closureTriangles(m.group), rows = Object.entries(kit.measure(m));
        return { step: s.step, what: s.what, triangles: s.triangles, closure, changes: s.changes, parts, newTexels: P.maskDiff(base, P.uvMask(m.group)).onlyDamaged,
          cap: rows.filter(([k]) => /cap|ring/.test(k)).map(([k, v]) => k + " " + (v.value ?? v.corners).toFixed(2)).join(", ") }; });
    }
    for (const damage of ["crushed from the side", "flattened", "torn"]) for (const pick of ["pull-out spout", "screw cap"]) {
      const m = kit.build(spec, { variant: "half gallon", damage, picks: { spout: pick } }), b = P.box(m.group), all = P.points(m.group);
      const walls = P.points(m.group, (o) => /wall$/.test(o.name)), mid = walls.filter((q) => Math.abs(q.y - m.d.Hw / 2) < 0.002);
      out[damage + ", " + pick] = { triangles: P.objectTriangles(m.group), closure: P.closureTriangles(m.group), parts: m.group.userData.parts.join("|"),
        size: [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z].map((v) => +(v * 1000).toFixed(1)), minY: +(b.min.y * 1000).toFixed(2),
        midWidth: mid.length ? +((Math.max(...mid.map((q) => q.x)) - Math.min(...mid.map((q) => q.x))) * 1000).toFixed(1) : null,
        midDepthAtCentre: mid.length ? +((Math.max(...mid.filter((q) => Math.abs(q.x) < 1e-4).map((q) => q.z)) - Math.min(...mid.map((q) => q.z))) * 1000).toFixed(1) : null,
        lowestTorn: damage === "torn" ? +(Math.min(...P.points(m.group, (o) => o.name === "right wall").filter((q) => Math.abs(q.z) < 0.04).map((q) => q.y)) * 1000).toFixed(1) : null };
    }
    // The cap against the fin, built at the default and at every corner of the ranges that move it (width, height, fin, cap);
    // and the cap square to its roof panel: the angle between the cap's axis and the panel's normal
    const capVsFin = (sizes) => {
      const m = kit.build(spec, { variant: "half gallon", picks, sizes });
      const cap = P.points(m.group, (o) => o.name === "screw cap"), fin = P.points(m.group, (o) => o.name === "fin");
      return +((Math.max(...cap.map((q) => q.y)) - Math.max(...fin.map((q) => q.y))) * 1000).toFixed(2);
    };
    out["cap top vs fin top, default"] = capVsFin({});
    const corners = [];
    for (const width of [57, 100]) for (const height of [width, 300]) for (const fin of [0.1, 0.18]) for (const cap of [0.3, 0.36])
      corners.push({ sizes: { width, height, "fin height": fin * width, "cap diameter": cap * width }, gap: capVsFin({ width, height, "fin height": fin * width, "cap diameter": cap * width }) });
    out["cap top vs fin top, corners"] = { count: corners.length, highest: Math.max(...corners.map((c) => c.gap)), lowest: Math.min(...corners.map((c) => c.gap)), worst: corners.reduce((a, c) => (c.gap > a.gap ? c : a)).sizes };
    {
      const m = kit.build(spec, { variant: "half gallon", picks }), g = (nm) => m.group.getObjectByName(nm).geometry.attributes.position;
      const roof = g("front roof"), q = [0, 1, 2].map((i) => new P.THREE.Vector3(roof.getX(i), roof.getY(i), roof.getZ(i)));
      const nrm = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])).normalize();
      const seen = new Set(), cap = P.points(m.group, (o) => o.name === "screw cap").map((p) => new P.THREE.Vector3(p.x, p.y, p.z))
        .filter((p) => { const k = p.toArray().map((v) => v.toFixed(7)).join(); return !seen.has(k) && seen.add(k); });   // each corner once
      const c = cap.reduce((a, p) => a.add(p), new P.THREE.Vector3()).divideScalar(cap.length);
      const top = cap.filter((p) => p.clone().sub(c).dot(nrm) > 0), ct = top.reduce((a, p) => a.add(p), new P.THREE.Vector3()).divideScalar(top.length);
      out["cap axis vs roof normal, degrees"] = +(ct.sub(c).angleTo(nrm) * 180 / Math.PI).toFixed(3);
    }
    // The gable's 45 degree scores against the ridge: the gable's apex height above the eaves, against half the width, at the ends
    for (const sizes of [{ width: 57 }, { width: 100 }, { width: 57, height: 57 }, { width: 100, height: 300 }]) {
      const m = kit.build(spec, { variant: "half gallon", sizes }), gp = P.points(m.group, (o) => o.name === "left gable"), fin = P.points(m.group, (o) => o.name === "fin");
      const eave = Math.min(...gp.map((q) => q.y)), apex = Math.max(...gp.map((q) => q.y)), ridge = Math.min(...fin.map((q) => q.y));
      out["scores, " + JSON.stringify(sizes)] = { scoreAngle: +(Math.atan2(apex - eave, m.d.W / 2) * 180 / Math.PI).toFixed(3), apexToRidge: +((ridge - apex) * 1000).toFixed(3), wallHeight: +(m.d.Hw * 1000).toFixed(1) };
    }
    // Torn: its new texels, and how many fall outside the inside half (the builder notes now keep the inside's spot)
    {
      const states = ["sealed", "opened"].flatMap((state) => ["pull-out spout", "screw cap"].map((spout) => P.uvMask(kit.build(spec, { variant: "half gallon", state, picks: { spout } }).group)));
      const whole = states.reduce((a, m) => a.map((v, i) => v | m[i]));
      const torn = P.uvMask(kit.build(spec, { variant: "half gallon", damage: "torn" }).group);
      out["torn new texels"] = P.maskDiff(whole, torn);
      out["torn new texels, inside half counted apart"] = P.maskDiff(whole, torn, [0, 0.06, 1, 0.526]);
      // How much of the texture any version uses: every state, pick and damage, at 512 by 512
      const all = [...["sealed", "opened"].flatMap((state) => ["pull-out spout", "screw cap"].map((spout) => ({ state, picks: { spout } }))),
        ...["crushed from the side", "flattened", "torn"].flatMap((damage) => ["pull-out spout", "screw cap"].map((spout) => ({ damage, picks: { spout } })))];
      const used = all.map((o) => P.uvMask(kit.build(spec, { variant: "half gallon", ...o }).group, 512)).reduce((a, m) => a.map((v, i) => v | m[i]));
      const m = kit.build(spec, { variant: "half gallon" }), sheet = m.d.sheetW * m.d.sheetH * m.lay.sc * m.lay.sc;
      out["texture, half gallon"] = { usedByAnyVersion: +(used.reduce((a, v) => a + v, 0) / used.length).toFixed(3), sheetBothHalves: +(2 * sheet).toFixed(3),
        sheetWidthShare: +(m.d.sheetW * m.lay.sc / 0.992).toFixed(3) };
    }
    // The texture's scale: texels per mm, on each variant
    for (const v of ["half gallon", "quart", "1 litre", "half pint"]) { const m = kit.build(spec, { variant: v }); out["texels per mm, " + v] = +(m.lay.sc * m.texSize / 1000).toFixed(3); }
    return out;
  })()`);
  writeFileSync(join(dir, "extra.json"), JSON.stringify(info, null, 2) + "\n");
  console.log(JSON.stringify(info.numbers, null, 1));
  if (c.errors.length) console.log("errors:", c.errors);
} finally { c.stop(); }
