/* Phone triage: swipe, click or use the keyboard to approve or reject a batch of real renders. Four have a fault put in here. */
import * as THREE from "three";
import { countMesh } from "../../app/engine.js";
import { disposeScene, makeBooth } from "../../app/booth.js";
import { calm, canvasOf, el, makePhotos, num } from "../../examples/lib/b15-kit.js";
import { loadUpright, modelOf } from "../../examples/lib/b15-models.js";

const eachMesh = (o, fn) => o.traverse((m) => { if (m.isMesh) fn(m); });
// Faults are made from the real model, in memory. Files are never changed.
const FAULTS = {
  inside: { name: "Faces turned inside out", make(o) { eachMesh(o, (m) => { const g = (m.geometry = m.geometry.clone()), ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } m.material = m.material.clone(); m.material.side = THREE.FrontSide; }); } },
  mirror: { name: "Label printed backwards", make(o) { eachMesh(o, (m) => { const g = (m.geometry = m.geometry.clone()), uv = g.attributes.uv; if (uv && m.material.map) for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }); } },
  blank: { name: "Pictures missing", make(o) { eachMesh(o, (m) => { m.material = new THREE.MeshStandardMaterial({ color: 0xd8d8d8, roughness: 0.6 }); }); } },
  squash: { name: "Squashed to 60% height", make(o) { o.children[0].scale.y = 0.6; o.children[0].position.y *= 0.6; } },
};
const BATCH = [["cereal"], ["jar", "mirror"], ["tv"], ["paint", "inside"], ["shoe"], ["milk", "squash"], ["bear"], ["spray"], ["packet", "blank"], ["tin"], ["drum"], ["cig"]];
const W = 630, H = 636, SMALL = 198;

// A front picture with a back and a side picture under it.
function photograph(photos, object) {
  const c = canvasOf(W, H + SMALL + 4), x = c.getContext("2d"), big = canvasOf(W, H), half = (W - 4) / 2, small = canvasOf(half, SMALL);
  photos.put(object);
  photos.shoot(big, { yaw: 0, pitch: 0.2, pad: 1.22 }); x.drawImage(big, 0, 0);
  photos.shoot(small, { yaw: Math.PI, pitch: 0.2, pad: 1.24 }); x.drawImage(small, 0, H + 4);
  photos.shoot(small, { yaw: 1.2, pitch: 0.5, pad: 1.24 }); x.drawImage(small, half + 4, H + 4);
  return c;
}

const CSS = `.tri{--ok:light-dark(#11703f,#63d69c);--no:light-dark(#b3301a,#ff9c84);display:grid;grid-template-columns:minmax(300px,400px) minmax(0,1fr);gap:14px 28px;height:calc(100dvh - 118px);min-height:560px}
.tri-phone{border:9px solid light-dark(#17181a,#4a4d52);border-radius:38px;background:#f4f3ef;color:#171717;overflow:hidden;box-shadow:0 8px 28px rgb(0 0 0/.22);user-select:none;display:grid;grid-template-rows:auto auto minmax(0,1fr) auto;min-height:0}
.tri-bar{display:flex;justify-content:space-between;gap:8px;padding:12px 18px 6px;font-size:14px;font-weight:600}.tri-bar span:last-child{font-variant-numeric:tabular-nums;color:#55565a}
.tri-prog{height:4px;background:#dcdad3;margin:0 18px;border-radius:2px;overflow:hidden}.tri-prog i{display:block;height:100%;background:#2449d8;width:0}
.tri-deck{position:relative;min-height:0;margin:10px 12px 0;touch-action:pan-y;border-radius:18px;outline:0}
.tri-phone:has(.tri-deck:focus-visible){border-color:var(--blue)}
.tri-shot{position:absolute;inset:0;border-radius:18px;overflow:hidden;background:#fff;box-shadow:0 2px 10px rgb(0 0 0/.2);display:flex;flex-direction:column;cursor:grab}.tri-shot:active{cursor:grabbing}
.tri-shot canvas{display:block;width:100%;flex:1 1 0;min-height:0;object-fit:cover;pointer-events:none}
.tri-cap{padding:8px 14px 10px;font-size:13px;line-height:1.3;color:#55565a}.tri-cap b{display:block;font-size:16px;color:#171717}
.tri-stamp{position:absolute;top:22px;padding:4px 14px;border:4px solid;border-radius:10px;font:800 26px Archivo,system-ui,sans-serif;background:rgb(255 255 255/.86);opacity:0;pointer-events:none}
.tri-stamp.yes{left:16px;color:#11703f;transform:rotate(-12deg)}.tri-stamp.nope{right:16px;color:#b3301a;transform:rotate(12deg)}
.tri-keys{display:flex;justify-content:space-between;padding:12px 22px 16px;font-size:15px;font-weight:600}.tri-keys span:first-child{color:#b3301a}.tri-keys span:last-child{color:#11703f}
.tri-done{position:absolute;inset:0;display:grid;place-content:center;text-align:center;gap:4px;padding:20px;font-size:15px;color:#55565a}.tri-done b{font:800 26px/1.2 Archivo,system-ui,sans-serif;color:#171717}
.tri-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-template-rows:repeat(3,minmax(0,1fr));gap:12px;min-height:0}
.tri-t{display:grid;grid-template-rows:minmax(0,1fr) auto;gap:5px;min-height:0;font-size:12px;line-height:1.3;color:var(--mute)}
.tri-t>canvas{display:block;width:100%;height:100%;min-height:0;object-fit:cover;object-position:50% 12%;border-radius:8px}
.tri-t b{display:block;font-weight:400;font-size:13px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tri-t em{font-style:normal;display:block;min-height:2.6em}.tri-t .yes,.tri-t .found{color:var(--ok)}.tri-t .nope,.tri-t .missed{color:var(--no)}
.tri-t.no>canvas{filter:grayscale(.7) brightness(.82)}.tri-t.wait{border:1.5px dashed var(--line);border-radius:8px;grid-template-rows:1fr;place-items:center;font-size:13px}
@media(max-width:760px){.tri{display:block;height:auto}.tri-phone{border-width:5px;border-radius:26px;height:600px;margin-bottom:20px}.tri-tiles{grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:none;grid-auto-rows:210px}.tri-t.wait{display:none}}`;

export default {
  title: "Phone triage",
  intro: "A mock of a phone review: twelve real renders of models from this project, front, back and side. Approve or reject each one. Four have a fault put in here.",
  sample: "Mock phone. The faults are put in here and are not in the files",
  about: "Most review is a quick yes or no, so it can be done on a phone in spare minutes. A few fixed views per item keep it fast and make items comparable. Speed has a cost: some faults show only on a slower look, or from a side that isn't pictured.",
  notes: "Swipe right to approve, left to reject. Or use the tools. Or use ← and →, and Backspace to undo (click the phone first if you used a tool). Faults are shown once the batch is done. Rejecting anything else is your own call, and there is no right answer for it. Decisions stay on this page and are gone when you close it.",
  tools: [
    { key: "no", label: "Reject", type: "action" },
    { key: "yes", label: "Approve", type: "action" },
    { key: "undo", label: "Undo", type: "action" },
    { key: "again", label: "Start the batch again", type: "action" },
  ],
  start(state, kit) {
    const booth = makeBooth(), photos = makePhotos(booth, { floor: 0xc9c5bd }), items = BATCH.map(([id, fault]) => ({ id, fault, name: modelOf(id).name }));
    const deck = el("div", { className: "tri-deck", tabIndex: 0, role: "group", ariaLabel: "Render to review. Swipe, or use the left and right arrow keys. Backspace undoes." }), count = el("span"), prog = el("i"), tiles = el("div", { className: "tri-tiles" });
    let at = 0, decisions = [], shownAt = performance.now(), busy = false, top = null, drag = null, round = 0;

    async function renderAll() {
      for (const it of items) {
        const o = await loadUpright(it.id);
        Object.assign(it, countMesh(o));
        if (it.fault) { FAULTS[it.fault].make(o); const b = new THREE.Box3().setFromObject(o, true); o.children[0].position.y -= b.min.y; }
        const s = new THREE.Box3().setFromObject(o, true).getSize(new THREE.Vector3());
        it.size = [s.x, s.y, s.z].map((v) => num(v * 100, v < 0.3 ? 1 : 0)).join(" × ");
        it.picture = photograph(photos, o);
        disposeScene(o);
        const i = items.indexOf(it);
        if (i >= at && i <= at + 1) draw();
        if (i < at || at >= items.length) sum();
        await new Promise((r) => setTimeout(r, 0));
      }
      shownAt = performance.now();
    }
    const copyOf = (c, w = c.width, h = c.height) => { const o = canvasOf(w, h); o.getContext("2d").drawImage(c, 0, 0, w, (w * c.height) / c.width); o.setAttribute("aria-hidden", "true"); return o; };
    function card(i, under) {
      const it = items[i], box = el("div", { className: "tri-shot" });
      if (it.picture) box.append(copyOf(it.picture));
      else box.append(el("div", { style: "flex:1;display:grid;place-items:center;color:#55565a", textContent: "Rendering…" }));
      box.append(el("div", { className: "tri-cap" }, el("b", { textContent: it.name }), it.tris ? `${num(it.tris)} triangles, ${it.size} cm` : " "), el("div", { className: "tri-stamp yes", textContent: "Approve" }), el("div", { className: "tri-stamp nope", textContent: "Reject" }));
      if (under) { box.style.transform = "scale(.95) translateY(12px)"; box.inert = true; }
      return box;
    }
    function draw() {
      deck.replaceChildren();
      const left = items.length - at;
      if (!left) {
        top = null;
        deck.append(el("div", { className: "tri-done" }, el("b", { textContent: "Batch done" }), `${decisions.filter((d) => d.ok).length} approved, ${decisions.filter((d) => !d.ok).length} rejected`, el("span", { textContent: "Undo to change the last one" })));
      } else {
        if (left > 1) deck.append(card(at + 1, true));
        deck.append((top = card(at)));
      }
      count.textContent = `${Math.min(at + 1, items.length)} of ${items.length}`;
      prog.style.width = `${(at / items.length) * 100}%`;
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
      const card = top, ms = performance.now() - shownAt, mine = round;
      decisions.push({ i: at, ok, ms });
      kit.say(`${items[at].name} ${ok ? "approved" : "rejected"}`);
      const finish = () => { if (mine !== round) return; busy = false; at++; shownAt = performance.now(); draw(); sum(); };
      if (calm()) return finish();
      busy = true;
      card.querySelector(ok ? ".yes" : ".nope").style.opacity = 1;
      card.style.transition = "transform .18s ease-in";
      card.style.transform = `translateX(${ok ? 125 : -125}%) rotate(${ok ? 14 : -14}deg)`;
      setTimeout(finish, 180);
    }
    function undo() { if (busy || !decisions.length) return; at = decisions.pop().i; shownAt = performance.now(); kit.say(`Back to ${items[at].name}`); draw(); sum(); }
    deck.addEventListener("pointerdown", (e) => { if (e.button || !top || busy) return; drag = { x: e.clientX, y: e.clientY }; deck.setPointerCapture(e.pointerId); });
    deck.addEventListener("pointermove", (e) => { if (drag) pull(e.clientX - drag.x); });
    const drop = (e) => { if (!drag) return; const dx = e.type === "pointerup" ? e.clientX - drag.x : 0; drag = null; if (Math.abs(dx) > 80 && items[at]?.picture) decide(dx > 0); else if (top) { top.style.transition = calm() ? "none" : "transform .15s"; top.style.transform = ""; for (const s of top.querySelectorAll(".tri-stamp")) s.style.opacity = 0; } };
    deck.addEventListener("pointerup", drop); deck.addEventListener("pointercancel", drop);
    deck.addEventListener("keydown", (e) => { const f = { ArrowRight: () => decide(true), ArrowLeft: () => decide(false), Backspace: undo }[e.key]; if (f) { e.preventDefault(); f(); } });

    function sum() {
      const over = decisions.length === items.length;
      tiles.replaceChildren(...decisions.map((d) => {
        const it = items[d.i], t = el("div", { className: `tri-t ${d.ok ? "" : "no"}` });
        t.append(it.picture ? copyOf(it.picture, 300, (300 * it.picture.height) / it.picture.width) : el("span"));
        t.append(el("div", {}, el("b", { textContent: it.name }), el("span", { className: d.ok ? "yes" : "nope", textContent: d.ok ? "Approved" : "Rejected" }), over ? el("em", { className: it.fault ? (d.ok ? "missed" : "found") : "", textContent: it.fault ? `${FAULTS[it.fault].name}${d.ok ? ", missed" : ""}` : "" }) : ""));
        return t;
      }), ...items.slice(decisions.length).map((_, k) => el("div", { className: "tri-t wait", textContent: decisions.length + k + 1 })));
      kit.refresh();
    }
    renderAll().catch((e) => console.error(e));
    return {
      css: CSS,
      mount(box) {
        box.append(el("div", { className: "tri" },
          el("div", { className: "tri-phone" }, el("div", { className: "tri-bar" }, el("span", {}, "Batch of 12"), count), el("div", { className: "tri-prog" }, prog), deck, el("div", { className: "tri-keys", ariaHidden: "true" }, el("span", {}, "← Reject"), el("span", {}, "Approve →"))),
          tiles));
        draw(); sum();
        deck.focus({ preventScroll: true });          // or the arrow keys would leave for the next demo
      },
      numbers() {
        const ok = decisions.filter((d) => d.ok).length, faults = items.filter((i) => i.fault).length, caught = decisions.filter((d) => !d.ok && items[d.i].fault).length, slow = decisions.reduce((n, d) => n + d.ms, 0) / Math.max(1, decisions.length) / 1000;
        return [["Approved", `${ok}`], ["Rejected", `${decisions.length - ok}`], ["Left", `${items.length - decisions.length}`], ["Average per render", decisions.length ? `${num(slow, 1)} s` : "–"], ...(decisions.length === items.length ? [["Faults rejected", `${caught} of ${faults}`]] : [])];
      },
      update(key) {
        if (key === "yes") decide(true);
        if (key === "no") decide(false);
        if (key === "undo") undo();
        if (key === "again") { round++; busy = false; decisions = []; at = 0; kit.say(""); draw(); sum(); shownAt = performance.now(); }
      },
    };
  },
};
