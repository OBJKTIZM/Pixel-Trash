/* Hero angle: models at the default angle and at an angle stored in their spec, which you can turn and replace. */
import * as THREE from "three";
import { makeBooth } from "../../app/booth.js";
import { RAD, canvasOf, copyOf, frameAngle, loadProps, makeSet, nameOf, patchFor, pointsOf, shadowed, turnOf } from "../../examples/lib/b16-kit.js";

const DEFAULT = { yaw: 0, pitch: 12 }, LENS = 24, THUMB = 64;
// Degrees. yaw: the camera's place around the model. pitch: how far it looks down.
const STORED = {
  bear: { yaw: 68, pitch: 8 },
  crisps: { yaw: 18, pitch: 62 },
  sprayBottle: { yaw: 64, pitch: 14 },
  trolley: { yaw: 38, pitch: 24 },
  mug: { yaw: 34, pitch: 34 },
  cereal: { yaw: 20, pitch: 48 },
};
const IDS = Object.keys(STORED);
const saved = new Map();                                   // kept until the page is closed
const angleOf = (id) => saved.get(id) ?? STORED[id];
const say = ({ yaw, pitch }) => `turn ${turnOf(yaw)}°, tilt ${Math.round(pitch)}°`;

async function makeModels(booth) {
  const list = new Map(), camera = new THREE.PerspectiveCamera(LENS, 1);
  const objects = await loadProps(IDS);
  IDS.forEach((id, i) => {
    const copy = shadowed(copyOf(objects[i])), box = new THREE.Box3().setFromObject(copy, true).getSize(new THREE.Vector3()), span = Math.max(box.x, box.y, box.z) * 1.1;
    const set = makeSet(booth, { span, floor: null, mapSize: 512 });
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(span * 8, span * 8).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.3 }));
    shade.receiveShadow = true;
    set.scene.background = new THREE.Color(0xc9c6bf);
    set.table.add(copy, patchFor(copy, 0.45), shade);
    list.set(id, { set, copy, points: pointsOf(copy) });
  });
  return {
    // The light turns with the camera, so every angle is lit from the upper left.
    draw(id, { yaw, pitch }, canvas, w = canvas.width, h = canvas.height, dx = 0, dy = 0) {
      const m = list.get(id), y = yaw * RAD, l = m.set.light.position.length(), [a, b, c] = [-0.5, 0.75, 0.6];
      frameAngle(camera, m.points, y, pitch * RAD, w / h, 0.84);
      m.set.light.position.set(a * Math.cos(y) + c * Math.sin(y), b, -a * Math.sin(y) + c * Math.cos(y)).setLength(l);
      m.set.scene.environmentRotation.y = y;
      booth.shoot(m.set.scene, camera, canvas, w, h, dx, dy);
    },
  };
}


export default {
  title: "Hero angle",
  intro: "Six models at the same default angle, and at an angle stored in each one's spec as two numbers. Drag to turn the third picture, and save your own.",
  about: "An item is easy to recognize from some angles and hard from others. Storing the best one in the spec, as two numbers, means every thumbnail and card can use it without anyone setting up a camera. The difference matters most in small pictures.",
  notes: "Both numbers are in degrees, measured from the side of the model that faces +Z in its file: turn is the camera's place around it, tilt is how far it looks down. Every picture uses the same lens, the same share of the frame and a light that stays at the camera's upper left. The stored angles were picked by eye for this example. Angles you save last until this page is closed.",
  tools: [
    { key: "item", label: "Model", type: "choice", value: "bear", options: IDS.map((id) => [id, nameOf(id)]) },
    { key: "save", label: "Save this angle", type: "action" },
    { key: "undo", label: "Back to the stored angle", type: "action" },
    { key: "small", label: `Thumbnails at ${THUMB} pixels`, type: "switch", value: false },
  ],
  async start(state, kit) {
    const models = await makeModels(makeBooth()), kept = new Map();
    let mine = { ...angleOf(state.item) };
    // One thumbnail, kept until its angle or size changes.
    function thumb(id, row, angle, px) {
      const at = `${row} ${id}`, key = `${angle.yaw} ${angle.pitch} ${px}`;
      if (kept.get(at)?.key !== key) {
        const out = canvasOf(px);
        if (state.small) { const t = canvasOf(THUMB * 4), x = out.getContext("2d"); models.draw(id, angle, t); x.imageSmoothingQuality = "high"; x.drawImage(t, 0, 0, px, px); }
        else models.draw(id, angle, out);
        kept.set(at, { key, out });
      }
      return kept.get(at).out;
    }
    function drawSet(x, w, h, row, angle) {
      const gap = 8, fit = Math.max(40, Math.min((w - gap * 2) / 3, (h - gap) / 2)), s = state.small ? THUMB : Math.floor(fit), left = (w - s * 3 - gap * 2) / 2, top = (h - s * 2 - gap) / 2, px = state.small ? THUMB : Math.min(1024, Math.round(s * x.getTransform().a));
      IDS.forEach((id, i) => {
        const at = [left + (i % 3) * (s + gap), top + Math.floor(i / 3) * (s + gap), s, s];
        x.drawImage(thumb(id, row, angle(id), px), ...at);
        if (id === state.item) { x.strokeStyle = "#2f6bff"; x.lineWidth = 2; x.strokeRect(...at); }
      });
    }
    return {
      turn(dx, dy) { mine = { yaw: turnOf(mine.yaw - dx / RAD), pitch: Math.max(-10, Math.min(89, mine.pitch + dy / RAD)) }; kit.say(""); kit.refresh(); },
      windows: [
        { label: "Default angle", lines: say(DEFAULT), draw: (c) => models.draw(state.item, DEFAULT, c) },
        { label: "Angle in the spec", lines: () => `${say(angleOf(state.item))}${saved.has(state.item) ? ", saved by you" : ""}`, draw: (c) => models.draw(state.item, angleOf(state.item), c) },
        { label: "Yours: drag to turn", lines: () => say(mine), draw: (c) => models.draw(state.item, mine, c) },
      ],
      maps: [
        { label: "All six at the default angle", lines: () => (state.small ? `${THUMB} pixels each` : ""), aspect: 1.5, draw: (x, w, h) => drawSet(x, w, h, "default", () => DEFAULT) },
        { label: "All six at their own angles", lines: () => (state.small ? `${THUMB} pixels each` : ""), aspect: 1.5, draw: (x, w, h) => drawSet(x, w, h, "own", angleOf) },
      ],
      numbers: () => IDS.map((id) => [nameOf(id), say(angleOf(id))]),
      update(key) {
        kit.say("");
        if (key === "save") { saved.set(state.item, { yaw: turnOf(mine.yaw), pitch: Math.round(mine.pitch) }); kit.say(`Saved for the ${nameOf(state.item).toLowerCase()}`); }
        if (key === "undo") saved.delete(state.item);
        if (key === "undo" || key === "item") mine = { ...angleOf(state.item) };
      },
    };
  },
};
