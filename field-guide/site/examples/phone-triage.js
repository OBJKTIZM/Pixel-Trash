/* Phone triage: swipe, click or use the keyboard to approve or reject a batch of real renders. Four have a fault put in here. */
import * as THREE from "three";
import { countMesh } from "../viewer.js";
import { mountCard } from "../lesson.js";
import { disposeScene, makeBooth } from "./lib/pilotb-booth.js";
import { STYLE, calm, canvasOf, chip, el, makePhotos, num } from "./lib/b15-kit.js";
import { loadUpright, modelOf } from "./lib/b15-models.js";

const eachMesh = (o, fn) => o.traverse((m) => { if (m.isMesh) fn(m); });
// Faults are made from the real model, in memory. Files are never changed.
const FAULTS = {
  inside: { name: "Faces turned inside out", make(o) { eachMesh(o, (m) => { const g = (m.geometry = m.geometry.clone()), ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } m.material = m.material.clone(); m.material.side = THREE.FrontSide; }); } },
  mirror: { name: "Label printed backwards", make(o) { eachMesh(o, (m) => { const g = (m.geometry = m.geometry.clone()), uv = g.attributes.uv; if (uv && m.material.map) for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }); } },
  blank: { name: "Pictures missing", make(o) { eachMesh(o, (m) => { m.material = new THREE.MeshStandardMaterial({ color: 0xd8d8d8, roughness: 0.6 }); }); } },
  squash: { name: "Squashed to 60% height", make(o) { o.children[0].scale.y = 0.6; o.children[0].position.y *= 0.6; } },
};
const BATCH = [["cereal"], ["jar", "mirror"], ["tv"], ["paint", "inside"], ["shoe"], ["milk", "squash"], ["bear"], ["spray"], ["packet", "blank"], ["tin"], ["drum"], ["cig"]];
const W = 420, H = 424, SMALL = 132;

// A front picture with a back and a side picture under it.
function photograph(photos, object) {
  const c = canvasOf(W, H + SMALL + 4), x = c.getContext("2d"), big = canvasOf(W, H), half = (W - 4) / 2, small = canvasOf(half, SMALL);
  photos.put(object);
  photos.shoot(big, { yaw: 0, pitch: 0.2, pad: 1.22 }); x.drawImage(big, 0, 0);
  photos.shoot(small, { yaw: Math.PI, pitch: 0.2, pad: 1.24 }); x.drawImage(small, 0, H + 4);
  photos.shoot(small, { yaw: 1.2, pitch: 0.5, pad: 1.24 }); x.drawImage(small, half + 4, H + 4);
  return c;
}

const CSS = `${STYLE}
.b15-tri .side{display:grid;grid-template-columns:minmax(300px,370px) minmax(0,1fr);gap:20px;align-items:start}
.b15-tri .phone{border:9px solid light-dark(#17181a,#4a4d52);border-radius:38px;background:#f4f3ef;color:#171717;overflow:hidden;position:relative;box-shadow:0 8px 28px rgb(0 0 0/.22);user-select:none}
.b15-tri .bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 18px 6px;font-size:14px;font-weight:600}
.b15-tri .bar span{font-variant-numeric:tabular-nums;color:#55565a}
.b15-tri .prog{height:4px;background:#dcdad3;margin:0 18px;border-radius:2px;overflow:hidden}.b15-tri .prog i{display:block;height:100%;background:#2449d8;width:0}
.b15-tri .deck{position:relative;height:498px;margin:10px 12px 0;touch-action:pan-y;outline-offset:-3px;border-radius:18px}
.b15-tri .shot{position:absolute;inset:0;border-radius:18px;overflow:hidden;background:#fff;box-shadow:0 2px 10px rgb(0 0 0/.2);display:flex;flex-direction:column;cursor:grab;will-change:transform}
.b15-tri .shot:active{cursor:grabbing}
.b15-tri .shot canvas{width:100%;flex:1 1 0;min-height:0;object-fit:cover;pointer-events:none}
.b15-tri .shot .cap{padding:8px 14px 10px;font-size:13px;line-height:1.3;color:#55565a}.b15-tri .shot .cap b{display:block;font-size:16px;color:#171717}
.b15-tri .stamp{position:absolute;top:22px;padding:4px 14px;border:4px solid;border-radius:10px;font:800 26px Archivo,system-ui,sans-serif;background:rgb(255 255 255/.86);opacity:0;pointer-events:none}
.b15-tri .stamp.yes{left:16px;color:#11703f;transform:rotate(-12deg)}.b15-tri .stamp.nope{right:16px;color:#b3301a;transform:rotate(12deg)}
.b15-tri .keys{display:grid;grid-template-columns:1fr 74px 1fr;gap:8px;padding:12px 14px 16px}
.pt-lesson .b15-tri .keys button{min-height:52px;font-size:16px;font-weight:600;border:2px solid;border-radius:16px;padding:4px}
.pt-lesson .b15-tri .keys .r{color:#b3301a;border-color:#b3301a;background:#fff}.pt-lesson .b15-tri .keys .a{color:#fff;border-color:#11703f;background:#11703f}.pt-lesson .b15-tri .keys .u{color:#333;border-color:#c9c7c0;background:#fff;font-size:14px}
.pt-lesson .b15-tri .keys button:disabled{opacity:.4;cursor:default}
.b15-tri .done{position:absolute;inset:0;display:grid;place-content:center;text-align:center;gap:4px;padding:20px;font-size:15px;color:#55565a}.b15-tri .done b{font:800 26px/1.2 Archivo,system-ui,sans-serif;color:#171717}
.b15-tri .tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}
.b15-tri .t{border-radius:10px;overflow:hidden;background:var(--g1);font-size:12px;line-height:1.3;border:2px solid transparent;min-width:0}
.b15-tri .t canvas{width:100%;aspect-ratio:1;object-fit:cover;object-position:top}
.b15-tri .t div{padding:5px 7px 7px;color:var(--mute)}.b15-tri .t b{display:block;color:var(--ink);font-weight:400;font-size:13px}
.b15-tri .t.wait{border:2px dashed var(--line);background:none;min-height:150px;display:grid;place-items:center;color:var(--mute)}
.b15-tri .t.yes{border-color:var(--ok)}.b15-tri .t.nope{border-color:var(--no)}.b15-tri .t.nope canvas{filter:grayscale(.7) brightness(.82)}
.b15-tri .t .b15-chip{margin-top:3px;white-space:normal;border-radius:8px}
.b15-tri .stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(112px,1fr));gap:8px;margin-bottom:10px}
.b15-tri .stats div{padding:0;font-size:13px;color:var(--mute)}.b15-tri .stats b{display:block;font:400 22px/1.2 "IBM Plex Sans",sans-serif;color:var(--ink)}
.b15-tri kbd{font:600 12px ui-monospace,Menlo,monospace;border:1px solid var(--line);border-radius:5px;padding:1px 6px;color:var(--ink);background:var(--card)}
@media(max-width:820px){.b15-tri .t.wait{display:none}.b15-tri .side{grid-template-columns:minmax(0,1fr);gap:14px}.b15-tri .phone{border-width:5px;border-radius:26px}.b15-tri .deck{height:446px}}`;

async function body(root, { state }) {
  const wrap = el("div", { className: "b15 b15-tri" }), deck = el("div", { className: "deck", tabIndex: 0, role: "group", ariaLabel: "Render to review. Swipe, or use the left and right arrow keys. Backspace undoes." });
  const count = el("span"), prog = el("i"), button = (cls, text, label) => el("button", { type: "button", className: cls, textContent: text, ariaLabel: label });
  const no = button("r", "Reject", "Reject this render"), back = button("u", "Undo", "Undo the last decision"), yes = button("a", "Approve", "Approve this render");
  const phone = el("div", { className: "phone" }, el("div", { className: "bar" }, el("b", { textContent: "Batch of 12" }), count), el("div", { className: "prog" }, prog), deck, el("div", { className: "keys" }, no, back, yes));
  const summary = el("div"), live = el("span", { className: "pt-status", role: "status" });
  root.append(el("style", { textContent: CSS }), wrap);
  wrap.append(el("div", { className: "side" }, phone, el("div", {}, summary)));
  const booth = makeBooth(), photos = makePhotos(booth, { floor: 0xc9c5bd }), items = BATCH.map(([id, fault]) => ({ id, fault, name: modelOf(id).name }));
  let at = 0, decisions = [], dead = false, timers = new Set(), shownAt = performance.now(), busy = false;
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };

  async function renderAll() {
    for (const it of items) {
      const o = await loadUpright(it.id);
      if (dead) { disposeScene(o); return; }
      Object.assign(it, countMesh(o));
      if (it.fault) { FAULTS[it.fault].make(o); const b = new THREE.Box3().setFromObject(o, true); o.children[0].position.y -= b.min.y; }
      const s = new THREE.Box3().setFromObject(o, true).getSize(new THREE.Vector3());
      it.size = [s.x, s.y, s.z].map((v) => num(v * 100, v < 0.3 ? 1 : 0)).join(" × ");
      it.picture = photograph(photos, o);
      disposeScene(o);
      const i = items.indexOf(it);
      if (i >= at && i <= at + 1) draw();
      if (i < at || at >= items.length) sum();
      await new Promise((r) => later(r, 0));
      if (dead) return;
    }
    shownAt = performance.now();
  }
  const copyOf = (c, w = c.width, h = c.height) => { const o = canvasOf(w, h); o.getContext("2d").drawImage(c, 0, 0, w, (w * c.height) / c.width); o.setAttribute("aria-hidden", "true"); return o; };
  function card(i, under) {
    const it = items[i], box = el("div", { className: "shot" });
    if (it.picture) box.append(copyOf(it.picture));
    else box.append(el("div", { style: "flex:1;display:grid;place-items:center;color:#55565a", textContent: "Rendering…" }));
    box.append(el("div", { className: "cap" }, el("b", { textContent: it.name }), it.tris ? `${num(it.tris)} triangles, ${it.size} cm` : " "), el("div", { className: "stamp yes", textContent: "Approve" }), el("div", { className: "stamp nope", textContent: "Reject" }));
    if (under) { box.style.transform = "scale(.95) translateY(12px)"; box.inert = true; }
    return box;
  }
  let top = null;
  function draw() {
    deck.replaceChildren();
    const left = items.length - at;
    if (!left) {
      top = null;
      deck.append(el("div", { className: "done" }, el("b", { textContent: "Batch done" }), `${decisions.filter((d) => d.ok).length} approved, ${decisions.filter((d) => !d.ok).length} rejected`, el("span", { textContent: "Undo to change the last one" })));
    } else {
      if (left > 1) deck.append(card(at + 1, true));
      deck.append((top = card(at)));
    }
    count.textContent = `${Math.min(at + 1, items.length)} of ${items.length}`;
    prog.style.width = `${(at / items.length) * 100}%`;
    no.disabled = yes.disabled = !left; back.disabled = !decisions.length;
  }
  function pull(dx) {
    if (!top) return;
    top.style.transition = "none";
    top.style.transform = `translateX(${dx}px) rotate(${dx / 22}deg)`;
    top.querySelector(".yes").style.opacity = Math.max(0, Math.min(1, dx / 90));
    top.querySelector(".nope").style.opacity = Math.max(0, Math.min(1, -dx / 90));
  }
  function decide(ok) {
    if (busy || at >= items.length || !items[at].picture) return;
    const card = top, ms = performance.now() - shownAt;
    decisions.push({ i: at, ok, ms });
    live.textContent = `${items[at].name} ${ok ? "approved" : "rejected"}`;
    const finish = () => { busy = false; at++; shownAt = performance.now(); draw(); sum(); };
    if (calm()) return finish();
    busy = true;
    card.querySelector(ok ? ".yes" : ".nope").style.opacity = 1;
    card.style.transition = "transform .18s ease-in";
    card.style.transform = `translateX(${ok ? 125 : -125}%) rotate(${ok ? 14 : -14}deg)`;
    later(finish, 180);
  }
  function undo() { if (busy || !decisions.length) return; at = decisions.pop().i; shownAt = performance.now(); live.textContent = `Back to ${items[at].name}`; draw(); sum(); }
  let drag = null;
  deck.addEventListener("pointerdown", (e) => { if (e.button || !top || busy) return; drag = { x: e.clientX, y: e.clientY }; deck.setPointerCapture(e.pointerId); });
  deck.addEventListener("pointermove", (e) => { if (drag) pull(e.clientX - drag.x); });
  const drop = (e) => { if (!drag) return; const dx = e.type === "pointerup" ? e.clientX - drag.x : 0; drag = null; if (Math.abs(dx) > 80 && items[at]?.picture) decide(dx > 0); else if (top) { top.style.transition = calm() ? "none" : "transform .15s"; top.style.transform = ""; for (const s of top.querySelectorAll(".stamp")) s.style.opacity = 0; } };
  deck.addEventListener("pointerup", drop); deck.addEventListener("pointercancel", drop);
  deck.addEventListener("keydown", (e) => { const f = { ArrowRight: () => decide(true), ArrowLeft: () => decide(false), Backspace: undo }[e.key]; if (f) { e.preventDefault(); f(); } });
  no.addEventListener("click", () => decide(false)); yes.addEventListener("click", () => decide(true)); back.addEventListener("click", undo);

  function sum() {
    const ok = decisions.filter((d) => d.ok).length, faults = items.filter((i) => i.fault).length, over = decisions.length === items.length;
    const caught = decisions.filter((d) => !d.ok && items[d.i].fault).length, slow = decisions.reduce((n, d) => n + d.ms, 0) / Math.max(1, decisions.length) / 1000;
    const stat = (v, t) => el("div", {}, el("b", { textContent: v }), t);
    summary.replaceChildren(
      el("div", { className: "stats" }, stat(ok, "approved"), stat(decisions.length - ok, "rejected"), stat(items.length - decisions.length, "left"), stat(decisions.length ? `${num(slow, 1)} s` : "–", "average per render"), ...(over ? [stat(`${caught} of ${faults}`, "faults rejected")] : [])),
      ...(decisions.length ? [] : [el("p", { className: "fine" }, "Swipe right to approve, left to reject. Or click the buttons. Or click the picture once, then use ", el("kbd", { textContent: "←" }), " ", el("kbd", { textContent: "→" }), " and ", el("kbd", { textContent: "Backspace" }), " to undo.")]),
      el("div", { className: "tiles" }, ...decisions.map((d) => {
        const it = items[d.i], t = el("div", { className: `t ${d.ok ? "yes" : "nope"}` });
        if (it.picture) t.append(copyOf(it.picture, 150, 150 * it.picture.height / it.picture.width));
        t.append(el("div", {}, el("b", { textContent: it.name }), d.ok ? "Approved" : "Rejected", over && it.fault ? el("div", { style: "padding:0" }, chip(d.ok ? "no" : "ok", `${FAULTS[it.fault].name}${d.ok ? ", missed" : ""}`)) : ""));
        return t;
      }), ...items.slice(decisions.length).map((_, k) => el("div", { className: "t wait", textContent: decisions.length + k + 1 }))),
      el("p", { className: "fine", style: "margin-top:10px", textContent: over ? "Four faults were put in here: they are not in the pack's files. Rejecting anything else is your own call, and there is no right answer for it." : "Decisions stay on this page and are gone when you close it. Faults are shown once the batch is done." }), live);
  }
  draw(); sum();
  renderAll().catch((err) => { console.error(err); });
  return {
    update(s, k) { if (k === "again") { decisions = []; at = 0; draw(); sum(); shownAt = performance.now(); } },
    dispose() { dead = true; for (const t of timers) clearTimeout(t); photos.free({ models: false }); booth.free(); },
  };
}

const lesson = {
  id: "phone-triage",
  title: "Phone triage",
  intro: "A mock of a phone review: twelve real renders of models from this project, front, back and side. Approve or reject each one. Four have a fault put in here, for you to find.",
  look: "Go through it once as fast as you can, then again slowly. Which faults did a quick swipe miss? Was front, back and side enough to judge, and what else would you want on the card before saying yes?",
  controls: [{ key: "again", label: "Start the batch again", type: "action" }],
  body,
};

let still = null;
export async function mount(stage) {
  if (!still) {
    const booth = makeBooth(), photos = makePhotos(booth, { floor: 0xc9c5bd }), shots = [];
    for (const id of ["bear", "cereal", "spray"]) { const o = await loadUpright(id), c = canvasOf(230, 300); photos.put(o); photos.shoot(c, { yaw: 0, pitch: 0.2, pad: 1.2 }); disposeScene(o); shots.push(c); }
    const out = canvasOf(640, 400), x = out.getContext("2d");
    x.fillStyle = "#e9e7e0"; x.fillRect(0, 0, 640, 400);
    const put = (c, cx, cy, turn, mark) => {
      x.save(); x.translate(cx, cy); x.rotate(turn); x.shadowColor = "rgba(0,0,0,.35)"; x.shadowBlur = 18; x.fillStyle = "#fff"; x.beginPath(); x.roundRect(-122, -160, 244, 320, 18); x.fill(); x.shadowColor = "transparent";
      x.beginPath(); x.roundRect(-115, -153, 230, 306, 13); x.clip(); x.drawImage(c, -115, -153, 230, 306);
      if (mark) { x.font = "800 36px Arial, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.rotate(mark.turn); const w = x.measureText(mark.text).width + 26; x.fillStyle = "rgba(255,255,255,.9)"; x.strokeStyle = mark.color; x.lineWidth = 5; x.beginPath(); x.roundRect(-w / 2, -118, w, 52, 10); x.fill(); x.stroke(); x.fillStyle = mark.color; x.fillText(mark.text, 0, -91); }
      x.restore();
    };
    put(shots[2], 130, 205, -0.16, { text: "Reject", color: "#b3301a", turn: 0.06 });
    put(shots[1], 512, 205, 0.16, { text: "Approve", color: "#11703f", turn: -0.06 });
    put(shots[0], 320, 200, 0);
    still = out.toDataURL("image/jpeg", 0.9);
    photos.free({ models: false }); booth.free();
  }
  mountCard(stage, still, lesson);
}
