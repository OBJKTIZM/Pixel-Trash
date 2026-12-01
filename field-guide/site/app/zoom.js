/* Zoom for any drawing: scroll, pinch or touch to zoom where you point, double-click to go back.
   A window's state is { z, x, y }: how far in, and which part of the picture is in the middle (0 to 1). */
export const makeZoom = () => ({ z: 1, x: 0.5, y: 0.5 });
const MAX = 14;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function settle(s) { const h = 0.5 / s.z; s.x = clamp(s.x, h, 1 - h); s.y = clamp(s.y, h, 1 - h); }
function at(s, u, v, z) {
  const px = s.x + (u - 0.5) / s.z, py = s.y + (v - 0.5) / s.z;
  s.z = clamp(z, 1, MAX);
  s.x = px - (u - 0.5) / s.z; s.y = py - (v - 0.5) / s.z;
  settle(s);
}
// Points a camera at the zoomed part. Call with the window's size in pixels, before drawing.
export function aimZoom(camera, s, w, h) {
  if (s.z === 1) { if (camera.view?.enabled) camera.clearViewOffset(); return false; }
  camera.setViewOffset(w, h, (s.x - 0.5 / s.z) * w, (s.y - 0.5 / s.z) * h, w / s.z, h / s.z);
  return true;
}
/* Adds the gestures. cellAt(event) gives the box of the window under the pointer.
   turn(dx, dy) is called for a plain drag, pan happens with Shift or the right button. */
export function zoomGestures(el, s, { cellAt, changed, turn, tap }) {
  const canScroll = () => { for (let e = el.parentElement; e; e = e.parentElement) if (/auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 4) return true; return false; };
  const uv = (box, x, y) => [(x - box.left) / box.width, (y - box.top) / box.height];
  el.addEventListener("wheel", (e) => {
    const box = cellAt(e);
    if (!box) return;
    if (!e.ctrlKey && canScroll()) return;      // a page that scrolls keeps scrolling; pinch still zooms
    e.preventDefault();
    at(s, ...uv(box, e.clientX, e.clientY), s.z * Math.exp(-clamp(e.deltaY, -60, 60) * (e.ctrlKey ? 0.012 : 0.004)));
    changed();
  }, { passive: false });
  el.addEventListener("dblclick", (e) => { if (!cellAt(e) || s.z === 1) return; Object.assign(s, makeZoom()); changed(); });
  el.addEventListener("contextmenu", (e) => { if (cellAt(e)) e.preventDefault(); });
  const points = new Map();
  let moved = 0, start = null;
  el.addEventListener("pointerdown", (e) => {
    const box = cellAt(e);
    if (!box || e.button === 1) return;
    points.set(e.pointerId, { x: e.clientX, y: e.clientY, box });
    moved = 0; start = e.target;
    el.setPointerCapture?.(e.pointerId);
  });
  el.addEventListener("pointermove", (e) => {
    const p = points.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    moved += Math.abs(dx) + Math.abs(dy);
    if (points.size === 2) {
      const [a, b] = [...points.values()], other = a === p ? b : a;
      const was = Math.hypot(p.x - other.x, p.y - other.y), now = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      at(s, ...uv(p.box, (e.clientX + other.x) / 2, (e.clientY + other.y) / 2), s.z * (now / Math.max(1, was)));
      changed();
    } else if (e.shiftKey || e.buttons === 2) { s.x -= dx / p.box.width / s.z; s.y -= dy / p.box.height / s.z; settle(s); changed(); }
    else turn?.(dx * 0.01 / Math.sqrt(s.z), dy * 0.01 / Math.sqrt(s.z));
    p.x = e.clientX; p.y = e.clientY;
  });
  for (const type of ["pointerup", "pointercancel"]) el.addEventListener(type, (e) => {
    const p = points.get(e.pointerId);
    points.delete(e.pointerId);
    if (p && type === "pointerup" && moved < 5 && e.button === 0) tap?.(e, start);
  });
}
