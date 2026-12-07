// Probe: car tire. Views the shared runner doesn't take, for the owner's question "are 24 sides needed?":
// the tire at 12, 16, 20 and 24 sides (and 96, as a true circle to compare with), at the judging distance (2 m) and at 1 m,
// from the hero angle and from straight above (the outline a tire standing on its tread shows). For each it measures how round
// the outline is on screen: the outline's distance from the middle, found to a fraction of a pixel along 720 rays from the
// antialiased edge, and how far it swings. Also the tread picks, the whitewall and white lettering close up, and the damages at 2 m.
// Quick check on draft 0.3: the hole at its flats at every side count, the lettering from the hero angle, both sidewalls (from
// above and from below), and burned close up.
// Quick check on draft 0.4: the lettering (now 0.25 to 0.55 out) from the hero angle at 2 m and 1 m, and the bias ply with the
// whitewall (now 0.6 to 0.9) and white lettering together.
// Run after run.mjs: node field-guide/probes/car-tire/extra-shots.mjs
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { start, root } from "../../tools/chrome.mjs";

const dir = join(root, "probes/car-tire"), shots = join(dir, "shots");
const c = await start({ slot: 3 });
try {
  await c.view(1920, 1080);
  await c.call("Page.navigate", { url: `http://localhost:${c.port}/probes/tools/probe.html?object=car-tire` });
  if (!(await c.until("window.probe && window.probe.ready", 30))) throw new Error(`the probe page didn't start: ${c.errors.join("; ")}`);
  await c.ev(`(async () => {
    const P = await import("/probes/tools/probe.js"), kit = await import("/probes/car-tire/build.js");
    const spec = await (await fetch("/probes/car-tire/spec.json", { cache: "no-store" })).json();
    const view = document.getElementById("view");
    const draw = (o, { turn = 20, tilt = 30, distance = 2 } = {}) => {
      const m = kit.build(spec, o), b = P.box(m.group), target = b.getCenter(new P.THREE.Vector3());
      P.look(target, { turn, tilt, distance, fit: b, width: 1920, height: 1080 });
      P.draw([m.group]);
      return { m, target };
    };
    // How round the outline is: from straight above, the distance from the middle to the edge along 720 rays, each found to a
    // fraction of a pixel from the antialiased edge's coverage.
    const roundness = (o, distance) => {
      const { m, target } = draw(o, { turn: 0, tilt: 89.9, distance });
      const cv = document.createElement("canvas"); cv.width = 1920; cv.height = 1080;
      const ctx = cv.getContext("2d"); ctx.drawImage(view, 0, 0);
      const img = ctx.getImageData(0, 0, 1920, 1080).data;
      const px = (x, y) => { const i = (Math.round(y) * 1920 + Math.round(x)) * 4; return [img[i], img[i + 1], img[i + 2]]; };
      const bilin = (x, y) => { const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, a = px(x0, y0), b = px(x0 + 1, y0), c2 = px(x0, y0 + 1), d = px(x0 + 1, y0 + 1); return a.map((v, k) => v * (1 - fx) * (1 - fy) + b[k] * fx * (1 - fy) + c2[k] * (1 - fx) * fy + d[k] * fx * fy); };
      const bg = px(4, 4), dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      return { m, target, img, bilin, bg, dist };
    };
    window.extra = { spec, kit, P, draw, view, roundness };
  })()`);
  // The camera isn't exported by probe.js, so the middle and the radius on screen are found from the picture itself.
  const measureRound = async (o, distance) => c.ev(`(() => {
    const { m, bilin, bg, dist } = window.extra.roundness(${JSON.stringify(o)}, ${distance});
    const { P } = window.extra;
    // the middle: the box of every non-background pixel along the middle row and column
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
    return { sides: m.sides, triangles: P.triangles(m.group), radiusPx: +mean.toFixed(2), swingPx: +(Math.max(...radii) - Math.min(...radii)).toFixed(2), sdPx: +sd.toFixed(3) };
  })()`);

  // A row of crops at their real pixel size: each config drawn, then a window round the tire copied into one picture.
  const montage = async (name, configs, { w, h, distance, turn = 20, tilt = 30 }) => {
    const url = await c.ev(`(() => {
      const { draw, view } = window.extra, configs = ${JSON.stringify(configs)}, w = ${w}, h = ${h};
      const out = document.createElement("canvas"); out.width = w * configs.length; out.height = h;
      const ctx = out.getContext("2d");
      configs.forEach((o, i) => {
        draw(o, { turn: ${turn}, tilt: ${tilt}, distance: ${distance} });
        ctx.drawImage(view, (1920 - w) / 2, (1080 - h) / 2, w, h, i * w, 0, w, h);
        ctx.fillStyle = "#222"; ctx.font = "14px sans-serif"; ctx.fillText(o.label, i * w + 8, 18);
      });
      return out.toDataURL("image/png");
    })()`);
    writeFileSync(join(shots, `${name}.png`), Buffer.from(url.split(",")[1], "base64"));
  };

  const sidesList = [12, 16, 20, 24];
  const out = { roundness: {} };
  for (const variant of ["passenger", "light truck", "space saver"]) {
    out.roundness[variant] = {};
    for (const distance of [2, 1]) {
      out.roundness[variant][`${distance} m`] = [];
      for (const sides of [...sidesList, 96]) out.roundness[variant][`${distance} m`].push(await measureRound({ variant, sides }, distance));
    }
  }
  const slug = (t) => t.replace(/\W+/g, "-");
  for (const variant of ["passenger", "light truck"]) {
    const cfg = sidesList.map((sides) => ({ variant, sides, label: `${sides} sides` }));
    await montage(`sides-${slug(variant)}-hero-2m`, cfg, { w: 420, h: 300, distance: 2 });
    await montage(`sides-${slug(variant)}-hero-1m`, cfg, { w: 760, h: 560, distance: 1 });
    await montage(`sides-${slug(variant)}-above-2m`, cfg, { w: 420, h: 420, distance: 2, turn: 0, tilt: 89.9 });
    await montage(`sides-${slug(variant)}-low-2m`, cfg, { w: 420, h: 260, distance: 2, turn: 20, tilt: 8 });
  }
  await montage("treads-1m", [["passenger", "all season"], ["passenger", "highway ribs"], ["light truck", "all terrain"]].map(([variant, t]) => ({ variant, picks: { tread: t }, label: t })), { w: 760, h: 560, distance: 1 });
  await montage("treads-2m", [["passenger", "all season"], ["passenger", "highway ribs"], ["light truck", "all terrain"]].map(([variant, t]) => ({ variant, picks: { tread: t }, label: t })), { w: 420, h: 300, distance: 2 });
  await montage("whitewall-lettering-1m", [
    { variant: "passenger", label: "plain" },
    { variant: "bias ply", switches: { whitewall: true }, label: "bias ply, whitewall" },
    { variant: "light truck", tints: { lettering: "white" }, label: "light truck, white lettering" },
  ], { w: 760, h: 560, distance: 1.2 });
  await montage("whitewall-lettering-2m", [
    { variant: "bias ply", switches: { whitewall: true }, label: "whitewall" },
    { variant: "light truck", tints: { lettering: "white" }, label: "white lettering" },
  ], { w: 420, h: 300, distance: 2 });
  await montage("damage-2m", [
    { variant: "passenger", damage: "torn", label: "torn" },
    { variant: "passenger", damage: "burned", label: "burned" },
  ], { w: 520, h: 380, distance: 2 });
  await montage("variants-2m", ["passenger", "suv and pickup", "light truck", "space saver", "bias ply"].map((variant) => ({ variant, label: variant })), { w: 420, h: 320, distance: 2 });
  // Draft 0.3: the hole is measured at its flats. Each variant at 12, 16, 20 and 24 sides, and at the hole's range ends.
  out.holeAtFlats = await c.ev(`(() => {
    const { spec, kit } = window.extra, rows = [];
    for (const variant of ${JSON.stringify(["passenger", "suv and pickup", "light truck", "space saver", "bias ply"])}) for (const sides of [12, 16, 20, 24]) {
      const m = kit.build(spec, { variant, sides }), h = kit.measure(m)["hole diameter"];
      rows.push({ variant, sides, want: +m.sizes["hole diameter"].toFixed(2), flats: +h.flats.toFixed(2), corners: +h.corners.toFixed(2), pass: Math.abs(h.flats - m.sizes["hole diameter"]) <= 1 });
    }
    return rows;
  })()`);
  await montage("lettering-hero", [
    { variant: "passenger", tints: { lettering: "white" }, label: "passenger, white lettering, 2 m" },
    { variant: "bias ply", switches: { whitewall: true }, tints: { lettering: "white" }, label: "bias ply, whitewall and white lettering, 2 m" },
  ], { w: 560, h: 380, distance: 2 });
  await montage("lettering-hero-1m", [
    { variant: "passenger", tints: { lettering: "white" }, label: "passenger, white lettering, 1 m" },
    { variant: "bias ply", switches: { whitewall: true }, tints: { lettering: "white" }, label: "bias ply, whitewall and white lettering, 1 m" },
  ], { w: 1000, h: 640, distance: 1 });
  await montage("lettering-hero-black-1m", [
    { variant: "passenger", label: "passenger, black lettering, 1 m" },
    { variant: "bias ply", switches: { whitewall: true }, label: "bias ply, whitewall and black lettering, 1 m" },
  ], { w: 1000, h: 640, distance: 1 });
  // Both sidewalls share one spot, the lower strip running the other way: seen from the back, above and below, so the brand
  // faces the camera on each side. White lettering alone, and a whitewall with black lettering.
  const both = [
    { variant: "light truck", tints: { lettering: "white" }, label: "light truck, white lettering" },
    { variant: "bias ply", switches: { whitewall: true }, label: "bias ply, whitewall" },
  ];
  await montage("sidewalls-above", both.map((o) => ({ ...o, label: o.label + ", upper side from above, behind" })), { w: 760, h: 560, distance: 1.4, turn: 180, tilt: 70 });
  await montage("sidewalls-below", both.map((o) => ({ ...o, label: o.label + ", lower side from below, behind" })), { w: 760, h: 560, distance: 1.4, turn: 180, tilt: -70 });
  await montage("burned-1m", [
    { variant: "passenger", damage: "burned", label: "burned, hero angle, 1 m" },
  ], { w: 1100, h: 700, distance: 1 });
  await montage("burned-above-2m", [
    { variant: "passenger", damage: "burned", label: "burned, from above, 2 m" },
  ], { w: 560, h: 560, distance: 2, turn: 0, tilt: 70 });
  // Draft 0.4: the upper sidewall's profile at the front column (x = 0), as a share of the way out from the hole to the tread, with
  // its height and its slope down toward the tread. From the hero angle (30 degrees down) a back face past the bulge stays in
  // sight while it slopes less than 30 degrees. Also burned's material names.
  out.upperSidewall = await c.ev(`(() => {
    const { spec, kit, P } = window.extra, rows = {};
    for (const variant of ["passenger", "bias ply", "light truck", "space saver"]) {
      const m = kit.build(spec, { variant }), body = m.group.getObjectByName("body"), pos = body.geometry.attributes.position;
      const { R, rh, SW } = m.plan, pts = [];
      for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) * 1000, y = pos.getY(i) * 1000, z = pos.getZ(i) * 1000; if (Math.abs(x) < 0.01 && z > 0 && y > SW / 2) pts.push([z, y]); }
      const uniq = [...new Map(pts.map(([r, y]) => [r.toFixed(2), [r, y]])).values()].sort((a, b) => a[0] - b[0]);
      rows[variant] = uniq.map(([r, y], k) => { const nx = uniq[k + 1]; return { out: +((r - rh) / (R - rh)).toFixed(3), heightMm: +y.toFixed(1), slopeToNextDeg: nx ? +(Math.atan2(y - nx[1], nx[0] - r) * 180 / Math.PI).toFixed(1) : null }; });
    }
    return rows;
  })()`);
  out.burnedMaterials = await c.ev(`(() => { const { spec, kit, P } = window.extra, m = kit.build(spec, { variant: "passenger", damage: "burned" }); return { returned: m.material, meshes: P.materials(m.group).map((x) => x.name) }; })()`);
  writeFileSync(join(dir, "extra.json"), JSON.stringify(out, null, 2) + "\n");
  console.log(JSON.stringify(out, null, 1));
  if (c.errors.length) console.log("errors:", c.errors);
} finally { c.stop(); }
