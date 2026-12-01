/* Photo match test: a spray can beside a stand-in for its photo, or a photo picked from this computer. */
import * as THREE from "three";
import { backdrop, contactPatch, disposeScene, el, fbm, makeBooth, rng, sun } from "../../app/booth.js";
import { countMesh } from "../../app/engine.js";
import { H, W, boxOf, cutOut, fitTo, makeCamera, maskOf, oklab, overlap, pointCamera } from "../../examples/lib/b14-match.js";
import { canvasOf, num, readable } from "../../examples/lib/b14-kit.js";
import { buildDetailed, loadLow } from "../../examples/lib/b14-spraycan.js";

const TRUTH = { yaw: 8, pitch: 21, roll: 0, lens: 32 }, BLUE = [46, 92, 235], ORANGE = [240, 120, 20];
const SIZE = { mid: 0.1, tall: 0.2 };
const BASE = 96;            // degrees the can is turned so that its label faces the camera at 0

const turned = (o) => { const g = new THREE.Group(); g.add(o); g.rotation.y = THREE.MathUtils.degToRad(BASE); return g; };
const shadows = (o) => { o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return o; };
function planks() {
  const c = canvasOf(1024), x = c.getContext("2d"), img = x.createImageData(1024, 1024);
  for (let j = 0; j < 1024; j++) for (let i = 0; i < 1024; i++) {
    const board = Math.floor(i / 256), g = fbm(i * 0.05 + board * 40, j * 0.004 + board * 9, 2, 4), f = fbm(i * 0.3, j * 0.012, board * 5, 2), gap = i % 256 < 3 ? 0.35 : 1, k = (0.72 + g * 0.5 + (f - 0.5) * 0.22) * gap * (0.92 + board * 0.04);
    img.data.set([150 * k, 112 * k, 76 * k, 255], (j * 1024 + i) * 4);
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
/* The stand-in: the detailed can on a table, with a camera's grain, vignette and white balance.
   Its outline is exact, because it is drawn a second time without the scene. */
function shootStandIn(booth, low, w = W, h = H) {
  const scene = new THREE.Scene(), can = shadows(turned(buildDetailed(low))), camera = makeCamera(), out = canvasOf(w, h), big = canvasOf(w * 2, h * 2);
  const table = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.03, 0.9), new THREE.MeshStandardMaterial({ map: planks(), roughness: 0.6 }));
  table.position.set(0, -0.015, -0.05); table.rotation.y = 0.35; table.receiveShadow = true;
  const wall = backdrop({ size: 1.2, color: 0x7f8a86, back: -0.9 });
  wall.position.y = -0.35;
  const patch = contactPatch(0.105, 0.105, 0.75);
  scene.environment = booth.env; scene.environmentIntensity = 0.75;
  const key2 = sun(scene, { intensity: 1.9, span: 0.4, position: [-0.8, 1.1, 1.3], mapSize: 2048 });
  key2.shadow.normalBias = 0.0015; key2.shadow.radius = 6;
  scene.add(can, table, wall, patch);
  pointCamera(camera, TRUTH, SIZE);
  booth.shoot(scene, camera, big);
  const x = readable(out);
  x.imageSmoothingQuality = "high";
  x.drawImage(big, 0, 0, w, h);
  const img = x.getImageData(0, 0, w, h), r = rng(5);
  for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i += 4) {
    const v = 1 - 0.34 * (((k - w / 2) / w) ** 2 + ((j - h / 2) / h) ** 2) * 2, n = (r() + r() - 1) * 9;
    img.data[i] = img.data[i] * v * 1.04 + n; img.data[i + 1] = img.data[i + 1] * v + n; img.data[i + 2] = img.data[i + 2] * v * 0.93 + n;
  }
  x.putImageData(img, 0, 0);
  // Its outline
  table.visible = wall.visible = patch.visible = false;
  const alone = canvasOf(W, H);
  booth.shoot(scene, camera, alone);
  const mask = maskOf(readable(alone).getImageData(0, 0, W, H).data), tris = countMesh(can).tris;
  scene.remove(wall);
  disposeScene(scene); wall.geometry.dispose(); wall.material.dispose();
  return { canvas: out, mask, tris };
}

/* A flat picture in a window. It goes through the booth, so it zooms like a model.
   near(): the part that must be seen, in the picture's pixels. at(event): the picture's pixel under the pointer. */
function showPicture(booth, source, near) {
  const map = new THREE.CanvasTexture(source), scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10), m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map, toneMapped: false })), back = new THREE.Matrix4();
  Object.assign(map, { colorSpace: THREE.SRGBColorSpace, minFilter: THREE.LinearFilter, generateMipmaps: false });
  m.position.set(W / 2, -H / 2, 0);
  camera.position.z = 5;
  scene.add(m);
  scene.onBeforeRender = (_, __, c) => back.copy(c.projectionMatrixInverse);
  return {
    changed() { map.needsUpdate = true; },
    draw(canvas) {
      const b = near(), k = Math.min(canvas.width / (b.x1 - b.x0), canvas.height / (b.y1 - b.y0)), x = canvas.width / 2 / k, y = canvas.height / 2 / k;
      // Stays on the picture while it is big enough to fill the window.
      const mid = (a, b2, half, most) => (half * 2 >= most ? most / 2 : Math.max(half, Math.min(most - half, (a + b2) / 2))), cx = mid(b.x0, b.x1, x, W), cy = mid(b.y0, b.y1, y, H);
      Object.assign(camera, { left: cx - x, right: cx + x, top: y - cy, bottom: -y - cy });
      camera.updateProjectionMatrix();
      booth.shoot(scene, camera, canvas);
    },
    at(e, canvas) { const r = canvas.getBoundingClientRect(), p = new THREE.Vector3(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2, 0).applyMatrix4(back); return [p.x, -p.y]; },
  };
}

export default {
  title: "Photo match test",
  intro: "A spray can model beside a reference picture, over it, and as a difference. There is no photo of this can, so the reference is rendered from a more detailed version. You can load a real one.",
  about: "Drawing a model from the same angle as a reference photo lets the two be compared directly, by outline and by color. It can catch wrong proportions and missing parts. It depends on matching the camera, since a different lens can make a good model fail.",
  sample: "Stand-in, not a photo",
  notes: "The render is always scaled to the reference's height, so wrong overall size can't be caught here. The match is the pixels inside both outlines, divided by the pixels inside either. The color difference is the average OKLab distance inside both, where 0 is identical. It includes the difference in lighting. A photo you load stays in this browser and is never uploaded. Its outline is found by removing the background, or by clicking around it.",
  tools: [
    { key: "yaw", label: "Turn", type: "slider", min: -180, max: 180, step: 1, value: -22, format: (v) => `${v}°` },
    { key: "pitch", label: "Camera height", type: "slider", min: -5, max: 60, step: 1, value: 6, format: (v) => `${v}°` },
    { key: "lens", label: "Lens", type: "slider", min: 24, max: 200, step: 1, value: 85, format: (v) => `${v} mm` },
    { key: "fit", label: "Fit to the outline", type: "action" },
    { key: "mix", label: "Overlay", type: "slider", min: 0, max: 100, step: 1, value: 50, format: (v) => `${v}%` },
    { key: "need", label: "Match needed", type: "slider", min: 85, max: 99.5, step: 0.5, value: 97, format: (v) => `${v}%` },
    { key: "fault", label: "Model", type: "choice", value: "none", options: [["none", "As made"], ["wide", "12% too wide"], ["nozzle", "Nozzle missing"]] },
    { key: "ref", label: "Reference", type: "choice", value: "stand", options: [["stand", "Stand-in"], ["photo", "Your photo"], ["trace", "Traced by hand"]] },
    { key: "load", label: "Load your photo", type: "action" },
    { key: "tol", label: "Background removed", type: "slider", min: 8, max: 90, value: 16 },
  ],
  async start(state, kit) {
    const low = await loadLow(), booth = makeBooth(), standIn = shootStandIn(booth, low), camera = makeCamera(), scene = new THREE.Scene();
    const model = shadows(turned(await loadLow()));
    scene.add(model);
    scene.environment = booth.env; scene.environmentIntensity = 0.8;
    sun(scene, { intensity: 1.7, span: 0.3, position: [-0.8, 1.1, 1.3] }).shadow.normalBias = 0.0015;
    const tris = countMesh(model).tris;
    let nozzle = null, photo = null, last = null;
    model.traverse((o) => { if (o.isMesh && o.material.name === "plastic") nozzle = o; });

    const A = canvasOf(W, H), B = canvasOf(W, H), C = canvasOf(W, H), E = canvasOf(W, H);
    const raw = canvasOf(W, H), aligned = canvasOf(W, H), scratch = canvasOf(W, H);
    for (const c of [raw, aligned, scratch]) readable(c);
    const own = () => state.ref !== "stand" && photo, reference = () => own() || standIn;
    // The stand-in is shown close. A loaded photo is shown whole.
    const all = { x0: 0, x1: W, y0: 0, y1: H }, box = boxOf(standIn.mask), wider = (a, b, k) => [(a + b) / 2 - ((b - a) * k) / 2, (a + b) / 2 + ((b - a) * k) / 2];
    const [x0, x1] = wider(box.x0, box.x1, 1.3), [y0, y1] = wider(box.y0, box.y1, 1.2), close = { x0: Math.max(0, x0), x1: Math.min(W, x1), y0: Math.max(0, y0), y1: Math.min(H, y1) };
    const pictures = [A, B, C, E].map((c) => showPicture(booth, c, () => (own() ? all : close)));
    // Renders the model and gives it the reference outline's height and base, so only shape and perspective are compared.
    function render(look) {
      const wide = state.fault === "wide" ? 1.12 : 1;
      model.scale.set(wide, 1, wide);
      nozzle.visible = state.fault !== "nozzle";
      pointCamera(camera, look, SIZE, 0.72);
      booth.shoot(scene, camera, raw);
      const have = boxOf(maskOf(readable(raw).getImageData(0, 0, W, H).data)), want = boxOf(reference().mask), x = readable(aligned);
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H);
      if (have && want) { const { k, dx, dy } = fitTo(want, have); x.imageSmoothingQuality = "high"; x.setTransform(k, 0, 0, k, dx, dy); x.drawImage(raw, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0); }
      const data = x.getImageData(0, 0, W, H).data;
      return { data, mask: maskOf(data) };
    }
    const lookOf = () => ({ yaw: state.yaw, pitch: state.pitch, roll: 0, lens: state.lens });

    // The outline of a mask, drawn 2 px wide
    function trace(x, mask, [r, g, b]) {
      const s = scratch.getContext("2d"), img = s.createImageData(W, H);
      for (let y = 1; y < H - 1; y++) for (let c = 1; c < W - 1; c++) { const i = y * W + c; if (mask[i] && !(mask[i - 1] && mask[i + 1] && mask[i - W] && mask[i + W])) for (const j of [i, i + 1, i + W]) img.data.set([r, g, b, 255], j * 4); }
      s.putImageData(img, 0, 0);
      x.drawImage(scratch, 0, 0);
    }
    // Draws the four pictures and measures them, once after each change.
    function work() {
      const ref = reference(), { data, mask } = render(lookOf()), want = ref.mask, match = overlap(want, mask);
      const a = A.getContext("2d"), b = B.getContext("2d"), c = C.getContext("2d"), e = E.getContext("2d");
      a.drawImage(ref.canvas, 0, 0);
      if (own()) trace(a, want, BLUE);
      if (own() && photo.points) { a.fillStyle = `rgb(${BLUE})`; a.strokeStyle = "#fff"; a.lineWidth = 1.5; for (const [px, py] of photo.points) { a.beginPath(); a.arc(px, py, 5, 0, 7); a.fill(); a.stroke(); } }
      b.fillStyle = "#8d918f"; b.fillRect(0, 0, W, H); b.drawImage(aligned, 0, 0);
      c.globalAlpha = 1; c.drawImage(ref.canvas, 0, 0);
      c.globalAlpha = state.mix / 100; c.drawImage(aligned, 0, 0); c.globalAlpha = 1;
      trace(c, want, BLUE); trace(c, mask, ORANGE);
      // Difference
      const q = readable(ref.canvas).getImageData(0, 0, W, H).data, img = e.createImageData(W, H);
      let sum = 0, n = 0, onlyA = 0, onlyB = 0;
      for (let i = 0; i < W * H; i++) {
        const k = i * 4;
        if (want[i] && mask[i]) {
          const [l, u, v] = oklab(q[k], q[k + 1], q[k + 2]), [l2, u2, v2] = oklab(data[k], data[k + 1], data[k + 2]), d = Math.hypot(l - l2, u - u2, v - v2), t = Math.min(1, d / 0.35);
          sum += d; n++;
          img.data.set([28 + 227 * t, 28 + 190 * t * t, 34 - 10 * t, 255], k);
        } else if (want[i]) { onlyA++; img.data.set([...BLUE, 255], k); } else if (mask[i]) { onlyB++; img.data.set([...ORANGE, 255], k); } else img.data.set([232, 232, 228, 255], k);
      }
      e.putImageData(img, 0, 0);
      for (const p of pictures) p.changed();
      return { shown: Math.floor(match * 1000) / 10, color: n ? sum / n : 0, n, onlyA, onlyB };
    }
    const now = () => (last ??= work()), changed = () => { last = null; kit.refresh(); };

    // Looks for a better outline match from where the sliders are, in smaller and smaller steps.
    function search() {
      const look = lookOf(), lens = (v) => Math.max(24, Math.min(200, v)), score = (q) => overlap(reference().mask, render(q).mask);
      let best = score(look), tries = 1;
      for (const step of [12, 6, 3, 1]) for (let pass = 0; pass < 2; pass++) for (const [k, s] of [["pitch", step], ["lens", step * 1.5], ["yaw", step * 1.5]]) for (const way of [1, -1]) {
        const q = { ...look, [k]: look[k] + s * way };
        q.lens = lens(q.lens); q.pitch = Math.max(-5, Math.min(60, q.pitch)); q.yaw = ((q.yaw + 540) % 360) - 180;
        const v = score(q); tries++;
        if (v > best + 1e-5) { best = v; Object.assign(look, q); }
      }
      kit.set({ pitch: Math.round(look.pitch), lens: Math.round(look.lens), yaw: Math.round(look.yaw) });
      kit.say(`Tried ${tries} views. The closest outline found: turn ${Math.round(look.yaw)}°, height ${Math.round(look.pitch)}°, lens ${Math.round(look.lens)} mm.`);
    }
    const cut = () => { photo.mask = cutOut(readable(photo.canvas).getImageData(0, 0, W, H).data, state.tol); };
    const help = () => kit.say(photo.points ? `Click around the edge of the can, in order. Points so far: ${photo.points.length}.` : "Move Background removed until the blue line follows the can. If it can't, trace it by hand.");
    const file = el("input", { type: "file", accept: "image/*", ariaLabel: "Load a photo from this computer" });
    file.addEventListener("change", async () => {
      const f = file.files[0];
      if (!f) return;
      try {
        const bitmap = await createImageBitmap(f), c = canvasOf(W, H), x = readable(c), k = Math.max(W / bitmap.width, H / bitmap.height);
        x.imageSmoothingQuality = "high";
        x.drawImage(bitmap, (W - bitmap.width * k) / 2, (H - bitmap.height * k) / 2, bitmap.width * k, bitmap.height * k);
        bitmap.close();
        photo = { canvas: c, mask: null, points: null };
        cut();
        if (!boxOf(photo.mask)) throw new Error("no outline");
        kit.set({ ref: "photo" });
        help();
      } catch { photo = null; kit.set({ ref: "stand" }); kit.say("That file couldn't be used. Try a JPEG or PNG with a plain background."); }
      file.value = "";
      changed();
    });
    // Tracing: a click on the photo adds a point. Everything else is left to the frame.
    const tracing = () => own() && photo.points;
    let canvas = null;
    function listen(c) {
      let from = null;
      canvas = c;
      c.addEventListener("pointerdown", (e) => { if (!tracing() || e.button || e.shiftKey || !e.isPrimary) return; from = [e.clientX, e.clientY]; e.stopPropagation(); });
      c.addEventListener("pointercancel", () => { from = null; });
      c.addEventListener("pointerup", (e) => {
        const still = from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 6;
        from = null;
        if (!still || !tracing()) return;
        const p = pictures[0].at(e, c);
        if (p[0] < 0 || p[1] < 0 || p[0] > W || p[1] > H) return;
        photo.points.push(p);
        if (photo.points.length > 2) {
          const x = readable(scratch);
          x.clearRect(0, 0, W, H); x.fillStyle = "#000"; x.beginPath(); for (const q of photo.points) x.lineTo(...q); x.fill();
          const m = maskOf(x.getImageData(0, 0, W, H).data);
          if (boxOf(m)) photo.mask = m;
        }
        help();
        changed();
      });
      c.addEventListener("dblclick", (e) => { if (tracing()) e.stopPropagation(); });      // two quick points, not a zoom reset
    }
    return {
      turn(dx, dy) { const k = 180 / Math.PI; kit.set({ yaw: Math.round(((state.yaw - dx * k + 540) % 360) - 180), pitch: Math.round(Math.max(-5, Math.min(60, state.pitch + dy * k))) }); changed(); },
      windows: [
        { label: () => (own() ? "Your photo" : "Reference: stand-in, not a photo"), aspect: 0.42, lines: () => (own() ? (photo.points ? "Click around the can" : "The blue line is the outline found in it") : `${num(standIn.tris)} triangles`), draw(c) { if (!canvas) listen(c); now(); c.style.cursor = tracing() ? "crosshair" : ""; pictures[0].draw(c); } },
        { label: "Render", aspect: 0.42, lines: () => { now(); return `The model, ${num(tris - (nozzle.visible ? 0 : countMesh(nozzle).tris))} triangles`; }, draw(c) { now(); pictures[1].draw(c); } },
        { label: "Overlay", aspect: 0.42, lines: "Blue line: reference. Orange line: render", draw(c) { now(); pictures[2].draw(c); } },
        { label: () => el("span", {}, `${now().shown.toFixed(1)}% outline match`), aspect: 0.42, lines: () => [el("span", { className: `state ${now().shown >= state.need ? "ok" : "no"}` }, now().shown >= state.need ? "Pass" : "Fail"), "Yellow: color differs. Blue: only reference. Orange: only render"], draw(c) { now(); pictures[3].draw(c); } },
      ],
      numbers: () => { const { n, onlyA, onlyB, color, shown } = now(); return [["Outline match", `${shown.toFixed(1)}%, needs ${state.need}%`], ["Pixels in either", num(n + onlyA + onlyB)], ["In both", num(n)], ["Only reference", num(onlyA)], ["Only render", num(onlyB)], ["Color difference", color.toFixed(3)]]; },
      update(key) {
        if (key === "load") return file.click();      // opens while the click is being handled, which browsers ask for
        if (key === "fit") search();
        else if (["yaw", "pitch", "lens", "fault"].includes(key)) kit.say("");
        else if (key === "ref") {
          if (state.ref !== "stand" && !photo) { kit.set({ ref: "stand" }); kit.say("Load your photo first. It stays in this browser."); }
          else if (photo) { photo.points = state.ref === "trace" ? [] : null; if (!photo.points) cut(); if (own()) help(); else kit.say(""); }
        } else if (key === "tol" && photo && !photo.points) { cut(); if (!boxOf(photo.mask)) { kit.set({ tol: 20 }); cut(); } }
        changed();
      },
    };
  },
};
