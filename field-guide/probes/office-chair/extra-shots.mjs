// Extra shots and numbers the shared runner doesn't take: each variant from the side in every state (the back's lean and gap,
// the lift, the tilt), from the lever's side (-X, the sitter's right) lowered and raised, the casters close up, the executive's
// loop arm tab and bent arm, and the range corners counted by kind of problem, the high-back executive's own back ranges included
// (the runner tries the object's ranges only). Every variant with every arms and base option it offers is counted too. Draft 0.4:
// the tab close up and magnified, and the fixes measured (the tab, the bent arm and spine, the caster, the column's spare length).
// Run after run.mjs: node field-guide/probes/office-chair/extra-shots.mjs
import { join } from "node:path";
import { writeFileSync } from "node:fs";
import { start, root } from "../../tools/chrome.mjs";

const dir = join(root, "probes/office-chair"), shots = join(dir, "shots");
const centre = (w, h) => ({ x: (1920 - w) / 2, y: (1080 - h) / 2, width: w, height: h });
const slug = (t) => t.replace(/\W+/g, "-");

const c = await start({ slot: 1 });
try {
  await c.view(1920, 1080);
  await c.call("Page.navigate", { url: `http://localhost:${c.port}/probes/tools/probe.html?object=office-chair` });
  if (!(await c.until("window.probe && window.probe.ready", 30))) throw new Error(`the probe page didn't start: ${c.errors.join("; ")}`);
  for (const variant of ["task chair", "high-back executive", "mesh back"]) for (const state of ["lowered", "raised", "tilted back"]) {
    await c.ev(`window.probe.show(${JSON.stringify({ variant, state, turn: 90, tilt: 0 })})`);
    await c.shot(join(shots, `side-${slug(variant)}-${slug(state)}.png`), { clip: { ...centre(900, 900), scale: 1 } });
  }
  // The lever's side: -X, the sitter's right (draft 0.3)
  for (const variant of ["task chair", "high-back executive", "mesh back"]) for (const state of ["lowered", "raised"]) {
    await c.ev(`window.probe.show(${JSON.stringify({ variant, state, turn: -90, tilt: 0 })})`);
    await c.shot(join(shots, `lever-${slug(variant)}-${slug(state)}.png`), { clip: { ...centre(900, 900), scale: 1 } });
  }
  // The casters close up: one front leg, its caster and the hub, built alone (the build's own "keep" extra), from the hero angle
  // and from the side
  for (const [name, turn, tilt] of [["caster-close.png", 35, 15], ["caster-side.png", 90, 0], ["caster-front.png", 0, 5]]) {
    await c.ev(`window.probe.show(${JSON.stringify({ variant: "task chair", options: { keep: "^(caster wheels|caster hood) 2$" }, turn, tilt })})`);
    await c.shot(join(shots, name), { clip: { ...centre(900, 900), scale: 1 } });
  }
  // The executive's loop arm and its tab, from above and behind the +X side
  await c.ev(`window.probe.show(${JSON.stringify({ variant: "high-back executive", options: { keep: "^(arm (bar|pad) right|back cushion|back shell|seat cushion)$" }, turn: 115, tilt: 55 })})`);
  await c.shot(join(shots, "loop-arm-tab.png"), { clip: { ...centre(900, 900), scale: 1 } });
  // Draft 0.4: the tab close up, the +X arm and the back only, from straight above and from behind the +X side
  // (the pad left out, so the tab shows), from behind the +X side and from above it
  // and each magnified four times round the tab
  for (const [name, turn, tilt, x, y] of [["loop-arm-tab-close.png", 150, 20, 830, 720], ["loop-arm-tab-above.png", 100, 70, 975, 745]]) {
    await c.ev(`window.probe.show(${JSON.stringify({ variant: "high-back executive", options: { keep: "^(arm bar right|back shell|back cushion)$" }, turn, tilt })})`);
    await c.shot(join(shots, name), { clip: { ...centre(900, 900), scale: 1 } });
    await c.shot(join(shots, name.replace(".png", "-x4.png")), { clip: { x: x - 100, y: y - 100, width: 200, height: 200, scale: 4 } });
  }
  for (const damage of ["bent", "snapped"]) {
    await c.ev(`window.probe.show(${JSON.stringify({ variant: "high-back executive", damage, turn: 90, tilt: 0 })})`);
    await c.shot(join(shots, `side-high-back-executive-${damage}.png`), { clip: { ...centre(900, 900), scale: 1 } });
    await c.ev(`window.probe.show(${JSON.stringify({ variant: "high-back executive", damage })})`);   // the hero angle
    await c.shot(join(shots, `hero-high-back-executive-${damage}.png`), { clip: { ...centre(900, 900), scale: 1 } });
  }
  // The casters and base, low and close: the camera at the judging distance, looking at the front legs
  await c.ev(`window.probe.show(${JSON.stringify({ variant: "task chair", view: "near", tilt: 8, turn: 20 })})`);
  await c.shot(join(shots, "near-low.png"), { clip: { ...centre(480, 360), scale: 1 } });
  await c.ev(`window.probe.show(${JSON.stringify({ variant: "task chair", tilt: 60, turn: 20 })})`);
  await c.shot(join(shots, "from-above.png"), { clip: { ...centre(900, 900), scale: 1 } });

  // The range corners by kind, for the object and for the high-back executive's own sizes and ranges
  const corners = await c.ev(`(async () => {
    const spec = await (await fetch("../office-chair/spec.json")).json(), kit = await import("../office-chair/build.js"), P = await import("./probe.js");
    const tally = (variant) => {
      const r = P.resolve(spec.facts, variant), names = Object.keys(r.defs).filter((k) => r.defs[k].range), kinds = {};
      let broken = 0;
      for (let mask = 0; mask < 1 << names.length; mask++) {
        const sizes = { ...r.sizes };
        names.forEach((n, i) => { const g = P.rangeOf(spec.facts, n, sizes, r.defs[n]); sizes[n] = g[(mask >> i) & 1]; });
        names.forEach((n) => { const g = P.rangeOf(spec.facts, n, sizes, r.defs[n]); sizes[n] = Math.min(Math.max(sizes[n], g[0]), g[1]); });
        const probs = kit.fits(spec, sizes);
        if (probs.length) broken++;
        for (const t of probs) { const k = t.replace(/[-\\d.]+/g, "#"); kinds[k] = (kinds[k] || 0) + 1; }
      }
      return { variant, tested: 1 << names.length, broken, kinds };
    };
    return [tally(null), tally("high-back executive")];
  })()`);
  // Every variant with every arms and base option: the runner builds each option on one variant only
  const combos = await c.ev(`(async () => {
    const spec = await (await fetch("../office-chair/spec.json")).json(), kit = await import("../office-chair/build.js"), P = await import("./probe.js"), out = [];
    for (const variant of Object.keys(spec.facts.variants)) for (const arms of P.optionsFor(spec.facts, variant, "arms")) for (const base of P.optionsFor(spec.facts, variant, "base"))
      for (const state of ["lowered", "raised", "tilted back"]) {
        const m = kit.build(spec, { variant, state, picks: { arms, base } });
        out.push({ variant, arms: m.arms, base, state, triangles: P.objectTriangles(m.group) });
      }
    return out;
  })()`);
  // Draft 0.4's fixes measured: the tab against the back's side, the bent arm and spine, the caster, the column's spare length
  const fixes = await c.ev(`(async () => {
    const spec = await (await fetch("../office-chair/spec.json")).json(), kit = await import("../office-chair/build.js"), P = await import("./probe.js");
    const ptsOf = (g, re) => { const out = []; g.updateMatrixWorld(true); g.traverse((m) => { if (!m.isMesh || !re.test(m.name)) return; const A = m.geometry.attributes.position; for (let i = 0; i < A.count; i++) out.push([A.getX(i) * 1000, A.getY(i) * 1000, A.getZ(i) * 1000]); }); return out; };
    const lo = (l, k) => Math.min(...l.map((q) => q[k])), hi = (l, k) => Math.max(...l.map((q) => q[k]));
    const out = {};
    for (const variant of ["high-back executive", "task chair", "mesh back"]) {
      const m = kit.build(spec, { variant, picks: { arms: "loop arms" } }), arm = ptsOf(m.group, /^arm bar right$/), back = ptsOf(m.group, /^back (shell|cushion|frame)$/);
      // the back's points at the tab's height, within its 35 mm
      const y0 = m.plan.armTop - 25 - m.plan.t, y1 = m.plan.armTop - 25, band = back.filter((q) => q[1] > y0 && q[1] < y1 && q[0] > 0);
      const tabIn = arm.filter((q) => q[1] > y0 - 1 && q[1] < y1 + 1), xBackMax = hi(band, 0);
      const tabRun = tabIn.filter((q) => q[2] < lo(tabIn, 2) + 40);
      out[variant + ", loop arms: tab"] = { tabInnerFace: Math.min(...tabRun.map((q) => q[0])).toFixed(1), backSideX: xBackMax.toFixed(1), tabBackEnd: lo(arm, 2).toFixed(1), backBackFaceAtTabHeight: lo(band, 2).toFixed(1), backFrontAtTabHeight: hi(band, 2).toFixed(1) };
    }
    for (const damage of ["bent", "snapped"]) {
      const m = kit.build(spec, { variant: "high-back executive", damage }), arm = ptsOf(m.group, /^arm bar right$/), pad = ptsOf(m.group, /^arm pad right$/), seat = ptsOf(m.group, /^seat (cushion|shell)$/), back = ptsOf(m.group, /^back (shell|cushion)$/);
      out["executive " + damage] = { armMaxX: hi(arm, 0).toFixed(1), armMinZ: lo(arm, 2).toFixed(1), seatHalfWidth: (hi(seat, 0)).toFixed(1), seatTop: hi(seat, 1).toFixed(1), padLowest: lo(pad, 1).toFixed(1), padInnerX: lo(pad, 0).toFixed(1), backParts: back.length };
    }
    {
      const a = kit.build(spec, { variant: "task chair", picks: { arms: "none" } }), b = kit.build(spec, { variant: "task chair", picks: { arms: "none" }, damage: "bent" });
      // the same vertices before and after: those along the back's top edge as built
      const la = ptsOf(a.group, /^back (shell|cushion)$/), lb = ptsOf(b.group, /^back (shell|cushion)$/), y = hi(la, 1), ids = la.map((q, i) => (q[1] > y - 30 ? i : -1)).filter((i) => i >= 0);
      const avg = (l, k) => ids.reduce((s, i) => s + l[i][k], 0) / ids.length, dx = avg(lb, 0) - avg(la, 0), dz = avg(lb, 2) - avg(la, 2);
      out["task chair bent: the back's top moves"] = { towardX: dx.toFixed(1), towardBack: (-dz).toFixed(1), degreesFromX: (Math.atan2(-dz, dx) * 180 / Math.PI).toFixed(1) };
    }
    {
      const m = kit.build(spec, { variant: "task chair" }), hood = ptsOf(m.group, /caster/), legs = ptsOf(m.group, /^leg/);
      out.caster = { casterTop: hi(hood, 1).toFixed(1), legLowest: lo(legs, 1).toFixed(1), column: (m.plan.colLen).toFixed(1), lift: m.sizes.lift, spare: (m.plan.colLen - m.sizes.lift - 30).toFixed(1) };
      const t = kit.build(spec, { variant: "task chair", sizes: { "seat height": 380, "seat thickness": 100, lift: 127 } });
      out["tightest corner"] = { column: t.plan.colLen.toFixed(1), liftPlusKeep: 157, spare: (t.plan.colLen - 157).toFixed(1) };
      const e = kit.build(spec, { variant: "high-back executive" });
      out["executive column"] = { column: e.plan.colLen.toFixed(1), spare: (e.plan.colLen - e.sizes.lift - 30).toFixed(1) };
    }
    return out;
  })()`);
  writeFileSync(join(dir, "extra.json"), JSON.stringify({ corners, combos, fixes }, null, 2) + "\n");
  console.log(JSON.stringify(fixes, null, 1));
  console.log(JSON.stringify(corners, null, 1));
  console.log(combos.map((x) => `${x.variant}, ${x.arms}, ${x.base}, ${x.state}: ${x.triangles}`).join("\n"));
  if (c.errors.length) console.log("errors:", c.errors);
} finally { c.stop(); }
