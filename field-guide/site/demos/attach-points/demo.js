/* Attach points: a lid on a bucket and a bag on a hook, joined by their socket frames. */
import * as THREE from "three";
import { el, makeBooth } from "../../app/booth.js";
import { makeView } from "../../examples/lib/b08-kit.js";
import { bars, freeMarks } from "../../examples/lib/b13-marks.js";
import { bag, board, bucket, hook, lid, measure, snapped } from "../../examples/lib/b13-sockets.js";
import { V } from "../../examples/lib/b13-view.js";

const TINT = "#1f5fa8";
/* turns: ways around the axis that fit (0 is any). base(pose) places the base. frame is the space to show. */
const CASES = {
  lid: { name: "Lid on bucket", piece: "lid", turns: 0, free: "Any, because it is round", make: () => ({ base: bucket(TINT), piece: lid(TINT) }), frame: { y: 0.225, reach: 0.235, rise: 0.23 }, view: { yaw: 0.35, pitch: 0.24 }, hand: { off: 0.15, side: 0.1, tilt: 24, turn: 20 },
    base: (pose) => (pose === "straight" ? new THREE.Matrix4() : new THREE.Matrix4().makeTranslation(-0.02, 0.06, 0).multiply(new THREE.Matrix4().makeRotationZ(-0.55))) },
  bag: { name: "Bag on hook", piece: "bag", turns: 2, free: "Two: out, or turned around", make: () => ({ base: hook(), piece: bag(), extra: board() }), frame: { y: 0.45, reach: 0.25, rise: 0.35 }, view: { yaw: 0.5, pitch: 0.12 }, hand: { off: 0.08, side: 0.09, tilt: 14, turn: 24 },
    base: (pose) => new THREE.Matrix4().makeTranslation(0, 0.66, 0).multiply(new THREE.Matrix4().makeRotationZ(pose === "straight" ? 0 : -0.5)) },
};
const rad = THREE.MathUtils.degToRad, clamp = THREE.MathUtils.clamp;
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

const cm = (v) => `${(v * 100).toFixed(1)} cm`, deg = (v) => `${Math.round(v)}°`, HAND = CASES.lid.hand;
export default {
  title: "Attach points",
  intro: "Two models, each with a socket: a point with three axes. Drag the lid, or use the sliders, to bring it close. When its socket is inside the ball and tilted less than the cone, it snaps.",
  about: "A socket is a point with a direction, stored in a model, that says where another piece goes and which way round. Two pieces snap when their sockets are close enough and tilted little enough. Placing by pivots instead leaves every pair to be fixed by hand. A round lid fits at any turn, and a bag on a hook doesn't.",
  notes: "Dragging the piece moves it in the socket's own plane. Dragging anything else turns the view. Piece = base × base socket × turn × piece socket, inverted. The bucket is borrowed from another card, and the rest is built in code. Nothing here simulates weight: a snapped bag keeps its angle to the hook.",
  tools: [
    { key: "which", label: "Pair", type: "choice", value: "lid", options: Object.entries(CASES).map(([k, c]) => [k, c.name]), set: ({ which }) => CASES[which].hand },
    { key: "pose", label: "Base", type: "choice", value: "straight", options: [["straight", "Straight"], ["tipped", "Tipped"]] },
    { key: "place", label: "Place by", type: "choice", value: "socket", options: [["socket", "Sockets"], ["pivot", "Pivots"]] },
    { key: "off", label: "Away", type: "slider", min: -0.02, max: 0.22, step: 0.002, value: HAND.off, format: cm },
    { key: "side", label: "Sideways", type: "slider", min: -0.2, max: 0.2, step: 0.002, value: HAND.side, format: cm },
    { key: "tilt", label: "Tilt", type: "slider", min: -60, max: 60, value: HAND.tilt, format: deg },
    { key: "turn", label: "Turn", type: "slider", min: -180, max: 180, value: HAND.turn, format: deg },
    { key: "distance", label: "Snap distance", type: "slider", min: 1, max: 15, step: 0.5, value: 6, format: (v) => `${v} cm` },
    { key: "angle", label: "Snap angle", type: "slider", min: 2, max: 60, value: 20, format: (v) => `${v}°` },
    { key: "show", label: "Show sockets", type: "switch", value: true },
  ],
  async start(state, kit) {
    const booth = makeBooth(), look = { ...CASES[state.which].view }, seen = new THREE.PerspectiveCamera();
    let scene = null, which = null, last = null, canvas = null;
    function place() {
      if (which !== state.which) {
        scene?.free();
        which = state.which; scene = makeScene(booth, which);
        Object.assign(look, scene.kind.view);
        // Remembers the camera as it was drawn, so the pointer still finds the piece when zoomed in.
        scene.view.scene.onBeforeRender = (_, __, camera) => { seen.projectionMatrixInverse.copy(camera.projectionMatrixInverse); seen.matrixWorld.copy(camera.matrixWorld); };
      }
      last = scene.set(state, state);
    }
    // Dragging the piece moves it in the socket's own plane. Anything else is left to the frame, which turns the view.
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    let drag = null;
    const aimRay = (e) => { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); scene.view.scene.updateMatrixWorld(true); ray.setFromCamera(ndc, seen); };
    const onPlane = () => { const world = scene.view.table.matrixWorld.clone().multiply(last.plane), inv = world.clone().invert(), o = ray.ray.origin.clone().applyMatrix4(inv), d = ray.ray.direction.clone().transformDirection(inv); if (Math.abs(d.z) < 0.15) return null; return o.addScaledVector(d, -o.z / d.z); };
    function listen(c) {
      canvas = c;
      c.addEventListener("pointerdown", (e) => {
        if (e.button || e.shiftKey || !e.isPrimary) return;
        aimRay(e);
        const hit = ray.intersectObject(scene.piece, true)[0], other = ray.intersectObject(scene.base, true)[0], at = onPlane();
        if (!hit || !at || (other && other.distance < hit.distance - 0.02)) return;
        drag = { at, off: state.off, side: state.side };
        c.setPointerCapture(e.pointerId);
        e.stopPropagation();
      });
      c.addEventListener("touchstart", (e) => { if (drag) e.preventDefault(); }, { passive: false });      // so the page doesn't scroll away under it
      c.addEventListener("pointermove", (e) => {
        if (!drag || !e.isPrimary) return;
        aimRay(e);
        const p = onPlane();
        if (!p) return;
        kit.set({ off: clamp(drag.off + p.y - drag.at.y, -0.02, 0.22), side: clamp(drag.side + p.x - drag.at.x, -0.2, 0.2) });
        place();
        kit.refresh();
      });
      for (const k of ["pointerup", "pointercancel"]) c.addEventListener(k, () => { drag = null; });
    }
    place();
    const word = () => {
      const { after, near, straight, isSnapped } = last;
      const [cls, text] = state.place === "pivot" ? ["no", `Placed by pivots, ${(after.distance * 100).toFixed(1)} cm off`] : isSnapped ? ["ok", "Snapped"] : ["", near ? "Free: turned or tilted too far" : straight ? "Free: too far away" : "Free: too far, and turned or tilted"];
      return el("span", { className: `state ${cls}` }, text);
    };
    const at = (p) => `${[p.x, p.y, p.z].map((v) => (v * 100).toFixed(1)).join(", ")} cm`;
    return {
      look, lo: -0.05, hi: 1.2, update: place,
      windows: [{
        label: () => scene.kind.name,
        lines: () => [word(), last.isSnapped || state.place === "pivot" ? "Pale blue: where your hand is" : "Red, green and blue bars: the socket axes. Green is the way it comes off"],
        draw(c) { if (!canvas) listen(c); scene.view.draw(c, look); },
      }],
      numbers: () => [
        ["Distance", `${cm(last.m.distance)}, snaps at ${state.distance} cm`],
        ["Angle", `${last.m.angle.toFixed(0)}°, snaps at ${state.angle}°`],
        ["Turns that fit", scene.kind.free],
        ["Base socket", at(last.baseAt)], ["Piece socket", at(last.after.from)], ["Piece pivot", at(V().setFromMatrixPosition(last.piece))],
        ["Gap left", `${(last.after.distance * 1000).toFixed(1)} mm, ${last.after.angle.toFixed(1)}°`],
      ],
    };
  },
};
