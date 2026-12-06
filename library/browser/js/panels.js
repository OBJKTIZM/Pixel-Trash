// Panels you can size by hand (backlog, phase 1). Every panel that sizes touches the picture, so its handle is a
// short pill on the picture's edge, shown while the pointer is over the picture (app.css). Drag it to size the panel; double-click it for the size the panel
// started at. A panel that folds goes away when dragged well below its least size, and opens again when
// dragged back out. Its handle also folds and opens it on a click (or Enter), so a double-click there does
// nothing more, and it points the way as an arrow while pointed at (app.css). Sizes are kept for the next visit.
//
// The size lives in a CSS variable, so the stylesheet decides what it moves. A panel the script never sized
// keeps the stylesheet's own size.

const KEY = 'pixel-trash-panels';
let kept = {};
try { kept = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch {} };

// What was kept for a panel: {size} in px, and {folded} for one that folds.
export const keptFor = name => kept[name] || {};

export function keep(name, values) {
  kept[name] = { ...kept[name], ...values };
  save();
}

export function forget(name) {
  delete kept[name];
  save();
}

// A handle on one edge of "host" (which must be positioned). Options:
//   name        what the size is kept as
//   edge        'left', 'right' or 'top': the panel's edge that moves, and so which way a drag grows it
//   at          'left', 'right' or 'bottom': where on host the pill sits (by default, the edge)
//   measure()   the panel's size now, in px
//   apply(px)   puts a size on the page (null: back to the stylesheet's)
//   min, max    the least and most size, in px, or functions that give them (the window may have changed)
//   fold        for a panel that folds: {set(folded)}, and it folds below half its least size
//   moved()     after each step of a drag, for anything that follows the size
export function addHandle(host, { name, edge, at = edge, measure, apply, min, max, fold, moved = () => {} }) {
  const handle = document.createElement('div');
  handle.className = `panel-handle panel-handle-at-${at}`;
  handle.tabIndex = 0;
  handle.setAttribute('role', 'separator');
  handle.setAttribute('aria-orientation', edge === 'top' ? 'horizontal' : 'vertical');
  handle.setAttribute('aria-label', 'Drag to size the panel. Double-click for its first size.');
  host.append(handle);
  const setFold = folded => {
    fold.set(folded);
    handle.classList.toggle('folded', folded);
    handle.setAttribute('aria-expanded', !folded);
  };
  if (fold) handle.classList.add('folds');

  const value = limit => (typeof limit === 'function' ? limit() : limit);
  const grows = edge === 'left' || edge === 'top' ? -1 : 1;   // a handle on the left edge grows the panel as it moves left
  const along = e => (edge === 'top' ? e.clientY : e.clientX);

  let drag = null;
  const size = px => {
    const least = value(min), most = Math.max(least, value(max));
    if (fold && px < least / 2) {
      // Folded: it keeps the size it had before the drag, to open at again
      const before = drag?.size || keptFor(name).size;
      if (before) apply(before);
      setFold(true);
      keep(name, { folded: true, ...(before ? { size: before } : {}) });
      return;
    }
    const sized = Math.round(Math.min(most, Math.max(least, px)));
    if (fold) setFold(false);
    apply(sized);
    keep(name, { size: sized, folded: false });
    moved();
  };

  handle.addEventListener('pointerdown', e => {
    if (e.button) return;
    e.preventDefault();
    drag = { from: along(e), size: fold && keptFor(name).folded ? 0 : measure(), moved: false };
    handle.setPointerCapture(e.pointerId);
    handle.classList.add('dragging');
    document.documentElement.classList.add(edge === 'top' ? 'sizing-rows' : 'sizing-columns');
  });
  handle.addEventListener('pointermove', e => {
    if (!drag) return;
    if (!drag.moved && Math.abs(along(e) - drag.from) < 3) return;   // a click, so far
    drag.moved = true;
    size(drag.size + (along(e) - drag.from) * grows);
  });
  const stop = e => {
    if (!drag) return;
    const clicked = !drag.moved && e.type === 'pointerup';
    drag = null;
    if (clicked && fold) toggle();
    handle.classList.remove('dragging');
    document.documentElement.classList.remove('sizing-rows', 'sizing-columns');
  };
  handle.addEventListener('pointerup', stop);
  handle.addEventListener('pointercancel', stop);

  // A click on a handle that folds: folded, it opens at the size it had; open, it folds
  const toggle = () => {
    const folded = !keptFor(name).folded;
    const { size: before } = keptFor(name);
    if (!folded && before) apply(before);
    setFold(folded);
    keep(name, { folded });
    moved();
  };

  handle.addEventListener('dblclick', () => {
    if (fold) return;   // two clicks there fold and open it again: nothing to put back
    forget(name);
    apply(null);
    moved();
  });

  // The arrow keys move it too, 16 px a press (64 with shift)
  handle.addEventListener('keydown', e => {
    if (fold && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      toggle();
      return;
    }
    const keys = edge === 'top' ? { ArrowUp: 1, ArrowDown: -1 } : { ArrowLeft: grows === -1 ? 1 : -1, ArrowRight: grows === -1 ? -1 : 1 };
    if (!(e.key in keys)) return;
    e.preventDefault();
    size(measure() + keys[e.key] * (e.shiftKey ? 64 : 16));
  });

  // A size kept from the last visit
  const { size: keptSize, folded } = keptFor(name);
  if (keptSize) apply(keptSize);
  if (fold) setFold(!!folded);
  return handle;
}
