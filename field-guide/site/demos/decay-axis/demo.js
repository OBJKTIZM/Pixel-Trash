/* Decay axis: one age value on a chip bag, from new to ruined. Six processes follow it, each on its own curve. */
import * as THREE from "three";
import { makeBooth, sun } from "../../app/booth.js";
import { groundDisc } from "../../examples/lib/b09-kit.js";
import { PROCESSES, TRIANGLES, makeBag, stateAt } from "../../examples/lib/b10-bag.js";

const AGES = [0, 0.25, 0.5, 0.75, 1], pct = (v) => `${Math.round(v * 100)}%`;

function bagScene(booth, age, step) {
  const scene = new THREE.Scene(), table = new THREE.Group(), bag = makeBag(age, step), floor = groundDisc("soil", 0.185, 9), camera = new THREE.PerspectiveCamera(24, 1, 0.05, 5);
  scene.environment = booth.env; scene.environmentIntensity = 0.8;
  sun(scene, { intensity: 2.2, span: 0.17, position: [0.28, 0.42, 0.22] });
  floor.position.y = -0.0006;
  table.add(bag.mesh, floor);
  scene.add(table);
  return {
    set: bag.set,
    draw(canvas, { yaw, pitch }, w = canvas.width, h = canvas.height, dx = 0, dy = 0) {
      table.rotation.y = yaw;
      const aspect = w / h, half = Math.tan((12 * Math.PI) / 180), tall = 0.104 * Math.sin(pitch) + 0.026, d = Math.max(tall / half, 0.112 / (half * aspect)) + 0.06;
      camera.position.set(0, 0.008 + Math.sin(pitch) * d, Math.cos(pitch) * d);
      camera.lookAt(0, 0.008, 0);
      booth.shoot(scene, camera, canvas, w, h, dx, dy);
    },
  };
}

// Every process's own curve over the age, and where it is now.
function drawCurves(canvas, age) {
  const c = canvas.getContext("2d"), { width: w, height: h } = canvas, k = w / (canvas.clientWidth || w), pad = 16 * k, row = (h - pad * 1.5) / PROCESSES.length, size = Math.min(14 * k, row * 0.34), s = stateAt(age);
  c.clearRect(0, 0, w, h);
  const ink = getComputedStyle(canvas).color;
  c.font = `400 ${size}px "IBM Plex Sans", sans-serif`; c.textBaseline = "alphabetic"; c.lineWidth = 2 * k; c.lineJoin = "round";
  PROCESSES.forEach(([key, label, curve], i) => {
    const top = pad * 0.75 + row * i, base = top + row - 5 * k, tall = row - size * 1.25 - 11 * k, full = w - pad * 2, x = (t) => pad + t * full;
    c.fillStyle = ink; c.textAlign = "left"; c.fillText(label, pad, top + size);
    c.textAlign = "right"; c.fillText(pct(s[key]), w - pad, top + size);
    c.beginPath();
    for (let j = 0; j <= 60; j++) c.lineTo(x(j / 60), base - curve(j / 60) * tall);
    c.strokeStyle = "#6f8cf5"; c.stroke();
    c.lineTo(x(1), base); c.lineTo(x(0), base); c.fillStyle = "rgba(143,169,255,.2)"; c.fill();
    c.fillStyle = ink; c.fillRect(x(age) - k, base - tall - 2 * k, 2 * k, tall + 4 * k);
  });
}

export default {
  title: "Decay axis",
  intro: "A chip bag with one age value. The large bag follows the slider, and the five below stay at fixed ages. The curves show what the one number drives, and when.",
  about: "One age value drives color, shape and tears together, so a whole range of conditions comes from one model and one number. Each effect has its own curve and starts at its own time. Tying them to one value keeps an item from looking like two ages at once.",
  notes: "The curves, the order and the ages are this card's guess, not measured from real litter. Shape, paint and tears are made from the age alone.",
  tools: [{ key: "age", label: "Age", type: "slider", min: 0, max: 1, step: 0.01, value: 0.5, format: pct }],
  async start(state) {
    const booth = makeBooth(), main = bagScene(booth, state.age, 1), strip = AGES.map((a) => bagScene(booth, a, 2));
    let made = state.age;
    return {
      look: { yaw: 0.35, pitch: 0.82 }, lo: 0.2, hi: 1.45,
      groups: [
        { windows: [
          { label: () => `Age ${pct(state.age)}`, lines: `${TRIANGLES.toLocaleString("en-US")} triangles at every age`, grow: 1.9, draw(c, look) { if (made !== state.age) main.set((made = state.age)); main.draw(c, look); } },
          { label: "What the age drives", lines: "From new on the left to ruined on the right", draw: (c) => drawCurves(c, state.age) },
        ] },
        { title: "Fixed ages", windows: AGES.map((a, i) => ({ label: a ? (a < 1 ? pct(a) : "Ruined") : "New", draw: (c, look) => strip[i].draw(c, look) })) },
      ],
    };
  },
};
