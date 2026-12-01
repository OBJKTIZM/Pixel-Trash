/* Readable labels: one oil drum with two labels, rendered as it would appear on a 1080-line screen at 2, 10 and 30 m. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { contactPatch, disposeScene, el, makeBooth, makeTiles, sun } from "./lib/pilotb-booth.js";
import { STYLE, say, tarmac } from "./lib/b06-kit.js";
import { FUSSY, HEIGHT, RADIUS, READABLE, drumGeometry, drumMaterial, paintDrum } from "./lib/b06-drum.js";

const SCREEN = [1920, 1080], FOV = 60, FAR = [2, 10, 30], EYE = 1.6;
// Screen pixels per meter, for something facing the camera at this distance.
const perMeter = (d) => SCREEN[1] / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * d);

function makeScene(booth) {
  const scene = new THREE.Scene(), material = drumMaterial(el("canvas", { width: 4, height: 4 })), drum = new THREE.Mesh(drumGeometry(), material);
  scene.environment = booth.env;
  scene.environmentIntensity = 0.7;
  scene.background = new THREE.Color(0xb9bdbd);
  scene.fog = new THREE.Fog(0xb9bdbd, 30, 90);
  drum.castShadow = drum.receiveShadow = true;
  sun(scene, { span: 1.4, position: [-1.6, 3.2, 2.6], intensity: 1.9 });
  scene.add(drum, tarmac(160, { color: "#75736f" }), contactPatch(0.85, 0.85, 0.6));
  const camera = new THREE.PerspectiveCamera(FOV, SCREEN[0] / SCREEN[1], 0.1, 200), small = el("canvas"), v = new THREE.Vector3();
  return {
    paint(canvas) { material.map.dispose(); material.map.image = canvas; material.map.needsUpdate = true; },
    // The player stands d meters away and looks at the drum.
    stand(d) {
      camera.position.set(0, EYE, d);
      camera.lookAt(0, HEIGHT / 2, 0);
      camera.aspect = SCREEN[0] / SCREEN[1];
      camera.clearViewOffset();
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld(true);
    },
    // Height on screen of the name's capitals, from where their top and bottom land in the frame.
    nameHeight(d, { y, cap }) {
      this.stand(d);
      const low = v.set(0, y, RADIUS).project(camera).y, high = v.set(0, y + cap, RADIUS).project(camera).y;
      return ((high - low) / 2) * SCREEN[1];
    },
    // Renders part of a 1920 × 1080 frame: w × h pixels around the label.
    frame(d, w, h) {
      this.stand(d);
      v.set(0, HEIGHT / 2, RADIUS).project(camera);
      const x = Math.round(((v.x + 1) / 2) * SCREEN[0] - w / 2), y = Math.round(((1 - v.y) / 2) * SCREEN[1] - h / 2);
      // Same numbers as setViewOffset(1920, 1080, x, y, w, h), whatever the shape of the crop.
      const top = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * camera.near, px = (2 * top) / SCREEN[1], left = -px * SCREEN[0] / 2;
      camera.projectionMatrix.makePerspective(left + x * px, left + (x + w) * px, top - y * px, top - (y + h) * px, camera.near, camera.far);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      camera.aspect = w / h;                                // so the booth leaves the projection alone
      small.width = w; small.height = h;
      booth.shoot(scene, camera, small);
      return small;
    },
    free() { disposeScene(scene); },
  };
}

const CSS = `.b6-sides{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));gap:14px}
.b6-dist{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}
.b6-dist figure:first-child{grid-row:span 2}
.b6-dist figure{display:grid;grid-template-rows:1fr auto}
.b6-dist canvas{display:block;width:100%;height:100%;min-height:0;image-rendering:pixelated}
.b6-dist .b6-big{height:406px}.b6-dist .b6-low{height:172px}
@media(max-width:700px){.b6-dist{grid-template-columns:minmax(0,1fr)}.b6-dist .b6-low{height:190px}}`;
const START = { big: false, contrast: false, plain: false, few: false };
const lesson = {
  id: "readable-labels",
  title: "Readable labels",
  intro: "One oil drum, two labels, at three distances. Each true-size picture is cut from a 1920 × 1080 frame with a 60 degree view, one game pixel to one page pixel. The enlarged copies show the same pixels.",
  look: "At which distance does each label stop being words and become a mark, and what is left of it then? Fix one thing at a time on the second label: lettering size, contrast, lettering style, amount of detail. Which fix buys the most at 10 m, and is it the same one at 30 m? What would you need to keep on a can that is a seventh of this height? Contrast compares the name's two colors as painted, before light and dirt. There is no motion blur, sharpening or upscaling, and a screen with more lines would show more.",
  controls: [
    { key: "big", label: "Second label: big name", type: "toggle", value: false },
    { key: "contrast", label: "Second label: strong contrast", type: "toggle", value: false },
    { key: "plain", label: "Second label: plain bold capitals", type: "toggle", value: false },
    { key: "few", label: "Second label: less detail", type: "toggle", value: false },
  ],
  async body(root, { state }) {
    const booth = makeBooth(), shot = makeScene(booth), labels = [paintDrum(READABLE), paintDrum(state)];
    const sides = ["Readable", "Fussy"].map((name, k) => {
      const list = FAR.map((d, i) => ({ d, k, i, canvas: el("canvas", { className: i ? "b6-low" : "b6-big" }), cap: el("figcaption") })), head = el("h3", { textContent: name });
      return { list, head, box: el("div", {}, head, el("div", { className: "b6-dist" }, ...list.map((t) => el("figure", {}, t.canvas, t.cap)))) };
    });
    const wrap = el("div", { className: "b6" }, el("div", { className: "b6-sides" }, ...sides.map((s) => s.box)));
    root.append(el("style", { textContent: STYLE + CSS }), wrap);
    const all = sides.flatMap((s) => s.list);
    const draw = (t, c) => {
      const k = Math.max(1, Math.round(c.width / (c.clientWidth || c.width))), x = c.getContext("2d");
      shot.paint(labels[t.k].canvas);
      x.imageSmoothingEnabled = false;
      x.clearRect(0, 0, c.width, c.height);
      const w = Math.floor(c.width / k), h = Math.floor(c.height / k);
      if (t.i === 0) { x.drawImage(shot.frame(t.d, w, h), 0, 0, w * k, h * k); return; }
      // A true-size strip on the left, and the same pixels enlarged by a whole number on the right.
      const strip = 84, rest = w - strip, zoom = t.zoom = Math.max(1, Math.floor((rest * 0.92) / (0.57 * perMeter(t.d)))), fw = Math.ceil(rest / zoom) + 1, fh = Math.ceil(h / zoom) + 1;
      x.drawImage(shot.frame(t.d, strip, h), 0, 0, strip * k, h * k);
      x.save();
      x.beginPath(); x.rect(strip * k, 0, rest * k, h * k); x.clip();
      x.drawImage(shot.frame(t.d, fw, fh), (strip + Math.round((rest - fw * zoom) / 2)) * k, Math.round((h - fh * zoom) / 2) * k, fw * zoom * k, fh * zoom * k);
      x.restore();
      x.fillStyle = "#fff"; x.fillRect((strip - 1) * k, 0, 2 * k, h * k);
      t.caption();
    };
    for (const t of all) t.caption = () => {
      const cap = shot.nameHeight(t.d, labels[t.k]);
      t.cap.replaceChildren(el("b", { textContent: `${t.d} m` }), el("span", {}, "Name is ", el("strong", { textContent: `${cap < 10 ? cap.toFixed(1) : Math.round(cap)} px` }), " tall"), el("span", { textContent: t.i ? `Left: true size. Right: ${t.zoom ?? 1}×` : "True size" }));
    };
    const apply = () => {
      labels[1] = paintDrum(state);
      const on = ["big", "contrast", "plain", "few"].filter((k) => state[k]).length;
      ["Readable", on === 4 ? "Fussy, with all four fixes" : on ? `Fussy, with ${on} ${on > 1 ? "fixes" : "fix"}` : "Fussy"].forEach((name, k) => { sides[k].head.textContent = `${name}: name ${(labels[k].cap * 1000).toFixed(0)} mm tall, contrast ${labels[k].contrast.toFixed(1)} to 1`; });
      for (const t of all) t.caption();
    };
    apply();
    const run = makeTiles(wrap, all.map((t) => ({ canvas: t.canvas, draw: (c) => draw(t, c) })));
    return { update() { apply(); run.schedule(); }, dispose() { run.dispose(); shot.free(); booth.free(); } };
  },
};

let still = null;
async function makeStill() {
  const booth = makeBooth(), shot = makeScene(booth), sheet = el("canvas", { width: 640, height: 400 }), c = sheet.getContext("2d");
  c.imageSmoothingEnabled = false;
  [READABLE, FUSSY].forEach((look, k) => {
    shot.paint(paintDrum(look).canvas);
    c.drawImage(shot.frame(2, 320, 400), k * 320, 0);
    c.fillStyle = "#fff"; c.fillRect(k * 320 + 206, 236, 114, 92);
    c.drawImage(shot.frame(10, 56, 44), k * 320 + 208, 238, 112, 88);
  });
  say(c, "2 m", 14, 24, { size: 26, align: "left" });
  say(c, "10 m", 584, 350, { size: 26 });
  say(c, "10 m", 284, 350, { size: 26 });
  shot.free(); booth.free();
  return sheet.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= await makeStill();
  mountCard(stage, still, lesson);
}
