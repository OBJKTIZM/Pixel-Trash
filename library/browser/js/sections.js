// The right panel's sections, in Shape, Texture and the full page's stack: each a panel that folds (picked by the owner on 2026-12-05,
// from a trial page: see backlog.md). The heading is a row on the panel: the section's name and a chevron, and
// nothing else (the owner's ask, 2026-12-09; until then it also said in grey what the section held). Folded, the
// panel stays short, and any section can be open beside another.
// Which sections are open is kept while the page is open, so it holds from object to object.
//
// A section moves by its heading: drag it up or down, past the others, and let go (the owner asked for this,
// and not for sizing sections, on 2026-12-05). Alt with the up or down arrow moves it from the keyboard.
// The order is kept for the next visit, and every panel drawn later puts its sections in it (orderSections).

const open = new Map();   // section id → open or not, once someone has folded or opened it

// One section.
export function foldHtml(id, name, body, { startsOpen = false, title = '' } = {}) {
  const isOpen = open.get(id) ?? startsOpen;
  return `<section class="card fold${isOpen ? ' open' : ''}" data-section="${id}">
    <button class="fold-head" data-fold="${id}" aria-expanded="${isOpen}"${title ? ` title="${title}"` : ''}><span class="fold-name">${name}</span><i class="chevron" aria-hidden="true"></i></button>
    <div class="fold-body"><div class="fold-inner"><div class="fold-content">${body}</div></div></div>
  </section>`;
}

// A section as its place wants it. In the full page's stack, a panel that folds. In a phone's sheet, where a
// tab already names it, its contents alone on a panel.
export const sectionHtml = (id, name, body, { folds = true, title = '' } = {}) => (folds
  ? foldHtml(id, name, body, { title })
  : `<section class="card plain-section" data-section="${id}">${body}</section>`);

// Folds, at once, every section in "parent" that no one has opened or folded yet: on the full page every section
// starts folded (the owner's pick of mockups/panel-nav.html, 2026-12-08). One whose controls a part picked on the
// model brought forward (js/shape.js) stays open.
export function foldUntouched(parent) {
  parent.querySelectorAll('.fold[data-section].open').forEach(section => {
    if (open.has(section.dataset.section) || section.querySelector('.for-part')) return;
    const body = section.querySelector(':scope > .fold-body');
    body.style.transition = 'none';   // no folding to see: it was only just drawn
    section.classList.remove('open');
    section.querySelector(':scope > [data-fold]').setAttribute('aria-expanded', 'false');
    body.offsetHeight;
    body.style.transition = '';
  });
}

// A click on a section's heading folds or opens it, in place: nothing is drawn again.
document.addEventListener('click', e => {
  const head = e.target.closest('[data-fold]');
  if (!head || moved) return;
  const section = head.closest('.fold');
  const isOpen = !section.classList.contains('open');
  section.classList.toggle('open', isOpen);
  head.setAttribute('aria-expanded', isOpen);
  open.set(head.dataset.fold, isOpen);
});


// ---- The order

const KEY = 'pixel-trash-sections';
let order = [];   // section ids, in the order last left; those of every panel, since no two panels share an id
try { order = JSON.parse(localStorage.getItem(KEY))?.order || []; } catch {}

const foldsIn = parent => [...parent.children].filter(child => child.matches('.fold[data-section]'));

// Puts a panel's sections in the order kept. A section never moved keeps its place after the one drawn before it
// (so a stack drawn from several groups keeps each group's own order until a section is moved). Anything else
// in the panel (a note) stays where it is. Called by whoever draws a panel, once it is on the page.
export function orderSections(parent) {
  const folds = foldsIn(parent);
  if (folds.length < 2) return;
  const ranked = [...order];
  folds.forEach((fold, i) => {
    const id = fold.dataset.section;
    if (ranked.includes(id)) return;
    const before = folds.slice(0, i).reverse().find(each => ranked.includes(each.dataset.section));
    ranked.splice(before ? ranked.indexOf(before.dataset.section) + 1 : 0, 0, id);
  });
  const sorted = [...folds].sort((a, b) => ranked.indexOf(a.dataset.section) - ranked.indexOf(b.dataset.section));
  if (sorted.every((fold, i) => fold === folds[i])) return;
  const marks = folds.map(fold => {
    const mark = document.createComment('');
    fold.replaceWith(mark);
    return mark;
  });
  marks.forEach((mark, i) => mark.replaceWith(sorted[i]));
}

// The panel's sections, in their new order, take the place in the order kept where the first of them was, so
// a move in the peek's Shape leaves where the full page's stack put Shape among the other groups.
function keepOrder(parent) {
  const ids = foldsIn(parent).map(fold => fold.dataset.section);
  const first = order.findIndex(id => ids.includes(id));
  const rest = order.filter(id => !ids.includes(id));
  rest.splice(first < 0 ? 0 : order.slice(0, first).filter(id => !ids.includes(id)).length, 0, ...ids);
  order = rest;
  try { localStorage.setItem(KEY, JSON.stringify({ order })); } catch {}
}

// Moves a section before or after its neighbour, sliding the neighbour to its new place.
// Places are measured in the layout (offsetTop), so a neighbour still sliding doesn't count where it is drawn.
function swap(section, neighbour, before) {
  const from = neighbour.offsetTop;
  neighbour.parentNode.insertBefore(section, before ? neighbour : neighbour.nextSibling);
  neighbour.animate([{ transform: `translateY(${from - neighbour.offsetTop}px)` }, { transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.2, .7, .2, 1)' });
}

// ---- Dragging a heading

let drag = null;     // {section, from: the pointer's y, start: the section's top, dragging}
let moved = false;   // a drag just ended: the click that follows it doesn't fold the section

document.addEventListener('pointerdown', e => {
  const head = e.button === 0 && e.target.closest('.fold[data-section] > [data-fold]');
  if (!head || foldsIn(head.parentNode.parentNode).length < 2) return;
  drag = { head, section: head.parentNode, from: e.clientY, start: head.parentNode.offsetTop, dragging: false, pointer: e.pointerId };
});

document.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.pointer) return;
  const { section, head } = drag;
  if (!drag.dragging) {
    if (Math.abs(e.clientY - drag.from) < 5) return;   // a click, so far
    drag.dragging = true;
    head.setPointerCapture(e.pointerId);
    section.classList.add('moving');
    document.documentElement.classList.add('moving-section');
  }
  // The section follows the pointer; past the middle of a neighbour, it takes the neighbour's place
  const top = drag.start + e.clientY - drag.from, bottom = top + section.offsetHeight;
  const folds = foldsIn(section.parentNode), at = folds.indexOf(section);
  const above = folds[at - 1], below = folds[at + 1];
  if (above && top < above.offsetTop + above.offsetHeight / 2) swap(section, above, true);
  else if (below && bottom > below.offsetTop + below.offsetHeight / 2) swap(section, below, false);
  section.style.transform = `translateY(${top - section.offsetTop}px)`;
});

// How far the section is drawn from its place on the page now
const currentShift = section => new DOMMatrixReadOnly(getComputedStyle(section).transform).m42;

function drop(e) {
  if (!drag || e.pointerId !== drag.pointer) return;
  const { section, dragging: dragged } = drag;
  drag = null;
  if (!dragged) return;
  moved = true;
  setTimeout(() => { moved = false; });
  const by = currentShift(section);
  section.style.transform = '';
  section.classList.remove('moving');
  document.documentElement.classList.remove('moving-section');
  section.animate([{ transform: `translateY(${by}px)` }, { transform: 'none' }], { duration: 180, easing: 'cubic-bezier(.2, .7, .2, 1)' });
  keepOrder(section.parentNode);
}
document.addEventListener('pointerup', drop);
document.addEventListener('pointercancel', drop);

// Alt with an arrow moves the section whose heading has the keyboard
document.addEventListener('keydown', e => {
  if (!e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
  const head = e.target.closest?.('.fold[data-section] > [data-fold]');
  if (!head) return;
  const section = head.parentNode, folds = foldsIn(section.parentNode), at = folds.indexOf(section);
  const neighbour = folds[at + (e.key === 'ArrowUp' ? -1 : 1)];
  e.preventDefault();
  if (!neighbour) return;
  swap(section, neighbour, e.key === 'ArrowUp');
  head.focus();
  keepOrder(section.parentNode);
});
