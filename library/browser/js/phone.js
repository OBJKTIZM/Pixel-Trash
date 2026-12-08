// The library on a phone (backlog, phase 3). The layout is phone.css; this is what a phone needs from a script.
// The owner's pick of mockups/side-panel.html (2026-12-07): top iii, opened by 1, panel A.
//
// The place, at the top: where you are, not a way to move about. The group you are in as a big word, the
// category in view under it, a little grey; as the gallery scrolls on, the new name slides in. A tap on it
// opens the panel. On a phone the gallery has no headings of its own: this is them.
//
// The search: a thin magnifier at the place's right. A tap turns the whole top bar into the computer's
// search (phone.css moves the left column there); its ✕, in the magnifier's place, closes it, as does
// leaving it empty.
//
// The panel of every group: the computer's own looping list, moved into a drawer from the left over the
// dimmed gallery. Turn the words and the gallery follows, live; a category link goes there and closes the
// panel. It opens by a swipe right anywhere on the gallery (not only from the edge: an iPhone's and
// Android's edge swipe is the browser's back, which a page can't stop), under the finger, or a tap on the
// place. The phone's back, a tap on the dimmed gallery, or a swipe left closes it.
//
// An open object's peek, on a phone, is the whole screen and has no full page (phone.css; full-page.js asks
// `phone` before opening one). If the window narrows to a phone while the full page is open, it closes.
import { groups } from './catalog.js';
import { state, list, el, phone } from './state.js';
import { relayoutList, startAwake } from './group-list.js';
import { fitQuery } from './results.js';
import { back, writeAddress } from './route.js';

export { phone };

const root = document.documentElement;

const MAGNIFIER = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20.5 20.5"/></svg>';

const place = document.createElement('nav');
place.className = 'phone-place';
place.setAttribute('aria-label', 'Where you are');
place.innerHTML = `<button class="phone-here" aria-label="Every group"><span class="phone-group"></span><span class="phone-category"></span></button>`
  + `<button class="phone-search-open" aria-label="Search">${MAGNIFIER}</button>`;
el.app.prepend(place);
const groupName = place.querySelector('.phone-group');
const categoryName = place.querySelector('.phone-category');

const panel = document.createElement('nav');
panel.className = 'phone-panel';
panel.setAttribute('aria-label', 'Every group');
const scrim = document.createElement('div');
scrim.className = 'phone-scrim';
panel.inert = true;
document.body.append(panel, scrim);


// ---- On a phone, or not
// The list and its links live in the panel on a phone, and in the left column otherwise.

function fitToWidth(initial) {
  const on = phone.matches;
  place.hidden = panel.hidden = scrim.hidden = !on;
  if (on) {
    panel.append(el.groupList, el.categoryLinks);
  } else if (el.groupList.parentElement !== el.sidebar) {   // back from a phone: home to the left column
    closePanel(true);
    closeSearch();
    el.sidebar.insertBefore(el.groupList, el.matches);
    el.sidebar.insertBefore(el.categoryLinks, el.matches);
  }
  if (!initial) relayoutList();   // at load the list is first measured once the fonts are in (js/main.js)
  shownGroup = shownCategory = null;
  fitAboveKeyboard();
}

phone.addEventListener('change', () => fitToWidth());
phone.addEventListener('change', () => { if (phone.matches && state.fullOpen) back(); });   // no full page on a phone: back to the peek


// ---- The keyboard
// An iPhone doesn't shrink the page for its keyboard: it slides the whole page up to keep the search in sight,
// and the top went off the screen (found on a phone, 2026-12-07). So while the keyboard is up, the page is
// fitted to what is left above it: phone.css sizes and places the body by --phone-height and --phone-top,
// the part of the screen still seen. Android's Chrome is asked to shrink the page itself (interactive-widget
// in index.html's viewport).

const seen = window.visualViewport;

function fitAboveKeyboard() {
  const keyboard = seen && phone.matches && innerHeight - seen.height > 80;   // less is the address bar coming and going
  if (keyboard) {
    root.style.setProperty('--phone-height', `${seen.height}px`);
    root.style.setProperty('--phone-top', `${seen.offsetTop}px`);
  } else {
    root.style.removeProperty('--phone-height');
    root.style.removeProperty('--phone-top');
  }
}

seen?.addEventListener('resize', fitAboveKeyboard);
seen?.addEventListener('scroll', fitAboveKeyboard);


// ---- The place: where you are
// Each frame (js/main.js). A new name slides in from below as the gallery goes down, from above as it goes up.

let shownGroup = null, shownCategory = null;

export function tickPlace() {
  if (place.hidden || !state.group) return;
  const group = state.group;
  const category = state.category || group.categories[0];
  if (group !== shownGroup) {
    slideIn(groupName, group.name, shownGroup && laterIn(group, shownGroup));
    shownGroup = group;
    shownCategory = null;
  }
  if (category !== shownCategory) {
    slideIn(categoryName, category.name, shownCategory && group.categories.indexOf(category) > group.categories.indexOf(shownCategory));
    shownCategory = category;
  }
}

// Whether the gallery went on to this group from that one, rather than back: the gallery loops, so the
// shorter way round.
function laterIn(now, before) {
  const count = groups.length;
  const step = ((groups.indexOf(now) - groups.indexOf(before)) % count + count) % count;
  return step <= count / 2;
}

// down: true slides in from below, false from above; null (the first name) just shows
function slideIn(name, text, down) {
  name.textContent = text;
  if (down === null || down === undefined) return;
  name.animate([{ opacity: 0, transform: `translateY(${down ? 10 : -10}px)` }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' });
}

place.querySelector('.phone-here').addEventListener('click', () => openPanel());


// ---- The search at the top

function openSearch() {
  el.sidebar.style.setProperty('--place-height', place.offsetHeight + 'px');   // on the bar alone: a setting on the root would touch every tile
  el.app.classList.add('search-open');
  fitQuery();   // it was measured while hidden, which shrank the word Search to its smallest
  el.searchInput.focus();   // in the tap itself, so a phone raises its keyboard
}

function closeSearch() {
  el.app.classList.remove('search-open');
}

place.querySelector('.phone-search-open').addEventListener('click', openSearch);

// The ✕ closes the search, as on the computer (js/results.js clears the query first)
el.searchClear.addEventListener('click', () => {
  if (!phone.matches) return;
  el.searchInput.blur();
  closeSearch();
});

// Left empty, it closes
el.searchInput.addEventListener('blur', () => setTimeout(() => {
  if (phone.matches && !el.searchInput.value && document.activeElement !== el.searchInput) closeSearch();
}, 150));


// ---- The panel of every group

let shown = 0;          // 0 shut, 1 open: how far out the panel is
let ownStep = false;    // opening added a step to the browser's history, so its back closes the panel
let closingStep = false;

// Light for the browser, as it runs every frame under the finger: only the panel and the dim layer change,
// and only their transform and opacity, which a phone moves without laying out or repainting the page.
// (First built 2026-12-07 with a setting on the page's root and a class there, which made the browser
// look again at every one of the gallery's ~1,900 tiles each frame: the slide stuttered on a phone.)
const panelWidth = () => innerWidth * .84;   // phone.css's width, worked out: asking the page would lay it all out first

function show(value) {
  shown = Math.max(0, Math.min(1, value));
  panel.style.transform = `translate3d(${((shown - 1) * 100).toFixed(3)}%,0,0)`;
  scrim.style.opacity = (shown * .38).toFixed(4);
}

// The panel's states, as classes on the panel and the dim layer themselves: open (out, or on its way),
// easing (gliding on its own), and, on the body, moving (under a finger)
const mark = (name, on) => {
  panel.classList.toggle(name, on);
  scrim.classList.toggle(name, on);
  if (name === 'open') panel.inert = !on;   // drawn off the screen while shut (phone.css): out of reach of the keys and screen readers
};
const isOpen = () => panel.classList.contains('open');

// Glide out or in from wherever the finger left it. Only the look: the history is openPanel's and closePanel's.
function slidePanel(open) {
  mark('easing', true);
  if (open && !isOpen()) {
    mark('open', true);
    prepare();
  }
  show(open ? 1 : 0);
  clearTimeout(slidePanel.timer);
  slidePanel.timer = setTimeout(() => {
    mark('easing', false);
    if (!open) mark('open', false);
  }, 340);
}

function openPanel() {
  if (!phone.matches || state.object) return;
  slidePanel(true);
  if (!ownStep) {
    try {
      history.pushState({ ...history.state, panel: true }, '');
      ownStep = true;
    } catch (e) {}
  }
}

function closePanel(instant) {
  if (!isOpen()) return;
  if (instant) {
    clearTimeout(slidePanel.timer);
    mark('open', false);
    mark('easing', false);
    document.body.classList.remove('panel-moving');
    show(0);
  } else {
    slidePanel(false);
  }
  if (ownStep) {
    ownStep = false;
    closingStep = true;
    history.back();
  }
}

// Before it shows: every word showing, as a fresh page starts on a computer. Not measured again here: that
// reads every name's width, a pause on a phone; the list is measured when the page or its width changes.
function prepare() {
  startAwake();
}

// The phone's back closes the panel. A close of our own went back too: the address is then written again,
// since a category picked in the panel was written into the step that went.
addEventListener('popstate', () => {
  if (closingStep) {
    closingStep = false;
    writeAddress();
    return;
  }
  if (ownStep && isOpen()) {
    ownStep = false;
    slidePanel(false);
  }
});

scrim.addEventListener('click', () => closePanel());
el.categoryLinks.addEventListener('click', e => {   // js/category-links.js glides the gallery there; the panel steps aside
  if (phone.matches && e.target.closest('button')) setTimeout(() => closePanel(), 120);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) closePanel(); });


// ---- The swipe
// A drag that goes sideways more than down follows the finger; one that goes down is left to the scroll, or
// to the list being turned.

let drag = null, swiped = false;

document.addEventListener('pointerdown', e => {
  if (e.button || !phone.matches) return;
  const target = e.target;
  if (!isOpen()) {
    if (!target.closest('.gallery') || state.object || state.search || el.app.classList.contains('search-open')) return;
  } else if (!target.closest('.phone-panel, .phone-scrim')) return;
  drag = { x: e.clientX, y: e.clientY, from: shown, sideways: false, trail: [[e.timeStamp, e.clientX]], listAt: list.position, id: e.pointerId };
}, true);

document.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.sideways) {
    if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
    if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    const opening = !isOpen();
    if (opening ? dx < 0 : dx > 0) { drag = null; return; }   // opening goes right, closing left
    drag.sideways = true;
    swiped = true;
    mark('easing', false);
    document.body.classList.add('panel-moving');
    if (opening) {
      mark('open', true);
      prepare();
    }
    // A finger that started on the list: the list lets go of it and stays where it was
    if (list.dragging) {
      list.dragging = false;
      el.groupList.classList.remove('dragging');
      list.position = list.target = drag.listAt;
    }
  }
  drag.trail.push([e.timeStamp, e.clientX]);
  if (drag.trail.length > 6) drag.trail.shift();
  show(drag.from + dx / panelWidth());
}, true);

function letGo(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const was = drag;
  drag = null;
  if (!was.sideways) return;
  document.body.classList.remove('panel-moving');
  const [firstTime, firstX] = was.trail[0], [lastTime, lastX] = was.trail[was.trail.length - 1];
  const speed = e.timeStamp - lastTime > 80 ? 0 : (lastX - firstX) / Math.max(8, lastTime - firstTime);   // px per ms, towards open
  const open = Math.abs(speed) > .4 ? speed > 0 : shown > (was.from ? .66 : .34);
  if (open) openPanel();
  else closePanel();
  setTimeout(() => { swiped = false; }, 0);
}
document.addEventListener('pointerup', letGo, true);
document.addEventListener('pointercancel', letGo, true);

// The click that ends a swipe opens nothing under it
document.addEventListener('click', e => {
  if (!swiped) return;
  e.preventDefault();
  e.stopPropagation();
  swiped = false;
}, true);

fitToWidth(true);
