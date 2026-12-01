/* Attach points: a lid on a bucket and a bag on a hook, joined by their socket frames. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { el, makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { canvas, makeView, tile } from "./lib/b08-kit.js";
import { frame } from "./lib/b13-glb.js";
import { bars, freeMarks } from "./lib/b13-marks.js";
import { bag, board, bucket, hook, lid, measure, snapped } from "./lib/b13-sockets.js";
import { STYLE, V, chip } from "./lib/b13-view.js";

const TINT = "#1f5fa8";
/* turns: ways around the axis that fit (0 is any). base(pose) places the base. frame is the space to show. */
const CASES = {
  lid: { name: "Lid on bucket", turns: 0, free: "Round, so any turn fits", make: () => ({ base: bucket(TINT), piece: lid(TINT) }), frame: { y: 0.225, reach: 0.235, rise: 0.23 }, view: { yaw: 0.35, pitch: 0.24 }, hand: { off: 0.15, side: 0.1, tilt: 24, turn: 20 },
    base: (pose) => (pose === "straight" ? new THREE.Matrix4() : new THREE.Matrix4().makeTranslation(-0.02, 0.06, 0).multiply(new THREE.Matrix4().makeRotationZ(-0.55))) },
  bag: { name: "Bag on hook", turns: 2, free: "Two ways fit: facing out or turned around", make: () => ({ base: hook(), piece: bag(), extra: board() }), frame: { y: 0.45, reach: 0.25, rise: 0.35 }, view: { yaw: 0.5, pitch: 0.12 }, hand: { off: 0.08, side: 0.09, tilt: 14, turn: 24 },
    base: (pose) => new THREE.Matrix4().makeTranslation(0, 0.66, 0).multiply(new THREE.Matrix4().makeRotationZ(pose === "straight" ? 0 : -0.5)) },
};
const START = { which: "lid", pose: "straight", distance: 6, angle: 20, place: "socket", show: true };
const rad = THREE.MathUtils.degToRad;
// Where the hand holds the piece: away from the base socket along and across its axis, tilted and turned.
function handMatrix(kind, base, baseSocket, pieceSocket, h) {
  const local = new THREE.Matrix4().makeTranslation(h.side, h.off, 0).multiply(new THREE.Matrix4().makeRotationZ(-rad(h.tilt))).multiply(new THREE.Matrix4().makeRotationY(rad(h.turn)));
  return base.clone().multiply(baseSocket).multiply(local).multiply(pieceSocket.clone().invert());
}

function makeScene(booth, which) {
  const kind = CASES[which], made = kind.make(), root = new THREE.Group(), ghostRoot = new THREE.Group();
  made.base.object.matrixAutoUpdate = made.piece.object.matrixAutoUpdate = false;
  root.add(made.base.object, made.piece.object, ghostRoot);
  if (made.extra) root.add(made.extra);
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0x2f5bff, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  made.piece.object.traverse((o) => { if (o.isMesh) { const m = new THREE.Mesh(o.geometry, ghostMat); m.matrixAutoUpdate = false; o.updateMatrix(); m.matrix.copy(o.matrix); m.userData.noShadow = true; ghostRoot.add(m); } });
  ghostRoot.matrixAutoUpdate = false;
  const view = makeView(booth, root, { frame: { ...kind.frame }, patch: false, sunPower: which === "bag" ? 1.25 : 1.7, env: which === "bag" ? 0.55 : 0.75, pad: 1.02, sunFrom: which === "bag" ? [-0.9, 1.6, 2.2] : undefined });
  view.light.shadow.mapSize.set(2048, 2048);
  const marks = new THREE.Group();
  root.add(marks);
  const axes = (m, size, r) => { const g = new THREE.Group(); for (const [axis, color] of [[V(size), 0xff3b30], [V(0, size), 0x18a558], [V(0, 0, size), 0x2f5bff]]) g.add(bars([[V(), axis]], r, color, 0.55)); g.matrixAutoUpdate = false; g.matrix.copy(m); return g; };
  return {
    kind, view, marks,
    // Places everything and returns what was measured.
    set(s, h) {
      const base = kind.base(s.pose), bs = made.base.socket, ps = made.piece.socket, held = handMatrix(kind, base, bs, ps, h), m = measure(base, bs, held, ps, kind.turns), near = m.distance * 100 <= s.distance, straight = m.angle <= s.angle;
      let piece = held, isSnapped = false;
      if (s.place === "pivot") piece = base.clone(); else if (near && straight) { piece = snapped(base, bs, ps, m.fit); isSnapped = true; }
      const after = measure(base, bs, piece, ps, kind.turns);
      Object.assign(view.frame, kind.frame, which === "bag" && s.place === "pivot" ? { y: 0.62, rise: 0.6 } : {});
      made.base.object.matrix.copy(base); made.piece.object.matrix.copy(piece); ghostRoot.matrix.copy(held);
      ghostRoot.visible = isSnapped || s.place === "pivot";
      [...marks.children].forEach((c) => { marks.remove(c); freeMarks(c); });
      if (s.show) {
        const wb = base.clone().multiply(bs), wp = piece.clone().multiply(ps);
        marks.add(axes(wb, 0.085, 0.0042), axes(wp, 0.06, 0.0028));
        // The zone that snaps: a ball of the snap distance, and a cone of the snap angle
        const ok = isSnapped ? 0x18a558 : 0xf0a81c, ball = new THREE.Mesh(new THREE.SphereGeometry(s.distance / 100, 28, 18), new THREE.MeshBasicMaterial({ color: ok, transparent: true, opacity: 0.2, depthWrite: false, depthTest: false, toneMapped: false }));
        ball.position.setFromMatrixPosition(wb); ball.renderOrder = 4;
        marks.add(ball);
        const len = 0.13, spread = Math.tan(rad(Math.min(80, s.angle))) * len, rim = Array.from({ length: 24 }, (_, i) => V(Math.cos(i / 24 * 6.2832) * spread, len, Math.sin(i / 24 * 6.2832) * spread)), k = Math.min(1, 0.16 / Math.hypot(len, spread));
        rim.forEach((p) => p.multiplyScalar(k));
        const cone = bars([...rim.map((p, i) => [p, rim[(i + 1) % 24]]), ...[0, 6, 12, 18].map((i) => [V(), rim[i]])], 0.0016, ok, 0.5);
        cone.matrixAutoUpdate = false; cone.matrix.copy(wb);
        marks.add(cone);
        if (after.distance > 0.002) marks.add(bars([[after.to, after.from]], 0.0022, 0xff8a00, 0.6));
      }
      return { m, after, near, straight, isSnapped, baseAt: V().setFromMatrixPosition(base.clone().multiply(bs)), plane: base.clone().multiply(bs), piece };
    },
    free() { [...marks.children].forEach(freeMarks); ghostMat.dispose(); view.free(); },
    piece: made.piece.object, base: made.base.object,
  };
}

const CSS = `${STYLE}
.b13-att .b8-tiles{--n:1;--m:1;--h:clamp(300px,66vh,800px);--hm:290px}
.b13-att .b8-tiles canvas{touch-action:none}
.b13-att .gauge{display:grid;grid-template-columns:78px minmax(0,1fr) 62px;gap:8px;align-items:center;font-size:13px;color:var(--mute);margin:6px 0}
.b13-att .gauge>b{color:var(--ink);text-align:right;font-variant-numeric:tabular-nums}
.b13-att .track{position:relative;height:14px;border-radius:4px;background:var(--g2)}
.b13-att .track u{position:absolute;inset:0 auto 0 0;background:var(--okbg);border-radius:4px;border-right:2px solid var(--ok)}.b13-att .track i{position:absolute;top:-3px;bottom:-3px;width:5px;border-radius:3px;background:var(--ink)}
.b13-att .hand{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 14px}.b13-att .hand .pt-range input{width:100%}.b13-att .hand .pt-range{min-height:0}
.b13-att .now{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 6px}.b13-att .now .b13-chip{font-size:14px;padding:3px 12px}
.b13-att .right{display:grid;gap:12px}`;

const lesson = {
  id: "attach-points",
  title: "Attach points",
  intro: "Two models, each with a socket: a point with three axes. Drag the lid, or use the sliders, to bring it close. When its socket is inside the ball and tilted less than the cone, it snaps. Drag the background to turn the view.",
  look: "Find the snap distance and angle that feel fair: when is it too eager, and when is it annoying? Tip the bucket over: what had to change for the lid to still fit? Place it by pivots instead: where does each piece land, and what would you have to store to fix that by hand? Turn the bag and the lid all the way around: why does only one of them care? The bucket is borrowed from another card, and the rest is built in code. Nothing here simulates weight: a snapped bag keeps its angle to the hook.",
  controls: [
    { key: "which", label: "Pair", type: "choice", value: START.which, options: Object.entries(CASES).map(([k, c]) => [k, c.name]) },
    { key: "pose", label: "Base", type: "choice", value: START.pose, options: [["straight", "Straight"], ["tipped", "Tipped"]] },
    { key: "place", label: "Place by", type: "choice", value: START.place, options: [["socket", "Sockets"], ["pivot", "Pivots"]] },
    { key: "distance", label: "Snap distance", type: "range", min: 1, max: 15, step: 0.5, value: START.distance, format: (v) => `${v} cm` },
    { key: "angle", label: "Snap angle", type: "range", min: 2, max: 60, value: START.angle, format: (v) => `${v}°` },
    { key: "show", label: "Show sockets", type: "toggle", value: START.show },
  ],
  async body(root, { state }) {
    const wrap = el("div", { className: "b8 b13 b13-att" }), t = tile(""), row = el("div", { className: "b8-tiles" }, t.fig), status = el("div", { className: "pt-card" }), hands = el("div", { className: "hand" });
    root.append(el("style", { textContent: CSS }), wrap);
    await frame();
    if (!wrap.isConnected) return {};
    const booth = makeBooth();
    let scene = null, which = null, hand = {}, last = null, look = {};
    const SLIDERS = [["off", "Away", -0.02, 0.22, 0.002, (v) => `${(v * 100).toFixed(1)} cm`], ["side", "Sideways", -0.2, 0.2, 0.002, (v) => `${(v * 100).toFixed(1)} cm`], ["tilt", "Tilt", -60, 60, 1, (v) => `${Math.round(v)}°`], ["turn", "Turn", -180, 180, 1, (v) => `${Math.round(v)}°`]];
    const inputs = SLIDERS.map(([key, label, min, max, step, format]) => {
      const out = el("output"), input = el("input", { type: "range", min, max, step, ariaLabel: label });
      input.addEventListener("input", () => { hand[key] = Number(input.value); out.textContent = format(hand[key]); place(); });
      hands.append(el("label", { className: "pt-range" }, el("span", {}, `${label} `, out), input));
      return () => { input.value = hand[key]; out.textContent = format(hand[key]); };
    });
    const back = el("button", { type: "button", textContent: "Start again" });
    back.addEventListener("click", () => { hand = { ...scene.kind.hand }; inputs.forEach((f) => f()); place(); });
    wrap.append(el("div", { className: "b8-side", style: "--cols:minmax(0,1.25fr) minmax(0,1fr)" }, row, el("div", { className: "right" }, el("div", { className: "pt-card" }, el("h3", { textContent: "The piece in your hand" }), hands, back), status)));
    const run = makeTiles(row, [{ canvas: t.canvas, draw: (c) => scene?.view.draw(c, look) }]);

    const gauge = (name, v, limit, most, text) => el("div", { className: "gauge" }, el("span", { textContent: name }), el("div", { className: "track" }, el("u", { style: `width:${Math.min(100, (100 * limit) / most)}%` }), el("i", { style: `left:calc(${Math.min(100, (100 * v) / most)}% - 2px)` })), el("b", { textContent: text }));
    function place() {
      if (which !== state.which) {
        scene?.free();
        which = state.which; scene = makeScene(booth, which); hand = { ...scene.kind.hand }; look = { ...scene.kind.view };
        inputs.forEach((f) => f());
      }
      last = scene.set(state, hand);
      const { m, after, near, straight, isSnapped, piece } = last, pivot = state.place === "pivot";
      const say = pivot ? ["no", `Placed by pivots, ${(after.distance * 100).toFixed(1)} cm off`] : isSnapped ? ["ok", "Snapped"] : ["off", near ? "Free: turned or tilted too far" : straight ? "Free: too far away" : "Free: too far, and turned or tilted"];
      const p = V().setFromMatrixPosition(piece), f = (v) => (v * 100).toFixed(1);
      status.replaceChildren(el("div", { className: "now" }, chip(...say)),
        gauge("Distance", m.distance * 100, state.distance, 25, `${(m.distance * 100).toFixed(1)} cm`), gauge("Angle", m.angle, state.angle, 90, `${m.angle.toFixed(0)}°`),
        el("p", { className: "fine", textContent: `Green is the range that snaps. ${scene.kind.free}.` }),
        el("table", { className: "pt-table" }, el("tbody", {}, ...[["Base socket", [last.baseAt.x, last.baseAt.y, last.baseAt.z].map(f).join(", ") + " cm"], ["Piece socket after", [after.from.x, after.from.y, after.from.z].map(f).join(", ") + " cm"], ["Piece pivot after", [p.x, p.y, p.z].map(f).join(", ") + " cm"], ["Gap left", `${(after.distance * 1000).toFixed(1)} mm, ${after.angle.toFixed(1)}°`]].map(([a, b]) => el("tr", {}, el("td", { textContent: a }), el("td", { className: "num", textContent: b }))))),
        el("p", { className: "fine", textContent: "Piece = base × base socket × turn × piece socket, inverted." }));
      t.title.textContent = scene.kind.name;
      t.say(isSnapped ? "Pale blue: where your hand is" : pivot ? "Pale blue: where your hand is" : "Red, green and blue bars: the socket axes. Green is the way it comes off");
      run.schedule();
    }
    // Dragging the piece moves it in the socket's own plane. Dragging anything else turns the view.
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    let drag = null;
    const aimRay = (e) => { const r = t.canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); scene.view.place(t.canvas.width / t.canvas.height, look); scene.view.scene.updateMatrixWorld(true); scene.view.camera.updateMatrixWorld(); ray.setFromCamera(ndc, scene.view.camera); };
    const onPlane = () => { const world = scene.view.table.matrixWorld.clone().multiply(last.plane), inv = world.clone().invert(), o = ray.ray.origin.clone().applyMatrix4(inv), d = ray.ray.direction.clone().transformDirection(inv); if (Math.abs(d.z) < 0.15) return null; return o.addScaledVector(d, -o.z / d.z); };
    t.canvas.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      aimRay(e);
      const hit = ray.intersectObject(scene.piece, true)[0], other = ray.intersectObject(scene.base, true)[0], at = onPlane();
      drag = hit && at && !(other && other.distance < hit.distance - 0.02) ? { at, off: hand.off, side: hand.side } : { x: e.clientX, y: e.clientY };
      t.canvas.setPointerCapture(e.pointerId);
    });
    t.canvas.addEventListener("pointermove", (e) => {
      if (!drag) return;
      if (drag.at) { aimRay(e); const p = onPlane(); if (!p) return; hand.off = THREE.MathUtils.clamp(drag.off + p.y - drag.at.y, -0.02, 0.22); hand.side = THREE.MathUtils.clamp(drag.side + p.x - drag.at.x, -0.2, 0.2); inputs.forEach((f) => f()); place(); }
      else { look.yaw += (e.clientX - drag.x) * 0.01; look.pitch = THREE.MathUtils.clamp(look.pitch + (e.clientY - drag.y) * 0.01, -0.05, 1.2); drag = { x: e.clientX, y: e.clientY }; run.schedule(); }
    });
    for (const k of ["pointerup", "pointercancel"]) t.canvas.addEventListener(k, () => { drag = null; });
    place();
    return { update: place, dispose() { run.dispose(); scene?.free(); booth.free(); } };
  },
};

let still = null;
function makeStill() {
  const booth = makeBooth(), out = canvas(640, 400), x = out.getContext("2d"), s = makeScene(booth, "lid"), c = canvas(320, 400);
  [{ ...s.kind.hand }, { off: 0.03, side: 0.02, tilt: 6, turn: 20 }].forEach((h, i) => { s.set(START, h); s.view.draw(c, s.kind.view); x.drawImage(c, i * 320, 0); });
  s.free(); booth.free();
  return out.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= makeStill();
  mountCard(stage, still, lesson);
}
