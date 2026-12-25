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
// The filters: an icon beside the magnifier raises them in a sheet from the bottom, the gallery changing above it
// as they are ticked (the owner's pick of mockups/phone-filter.html, B, 2026-12-23). The word Filter, how many are
// on, the ✕ and the lists are the computer's own (js/filters.js), moved into the sheet. The icon again, a tap on
// the gallery, a pull down on the sheet or the phone's back closes it.
//
// An open object's peek, on a phone, is the whole screen and has no tools beside its picture (phone.css; full-page.js
// asks `phone` before opening them). If the window narrows to a phone while they are open, they close. Held
// upright, the model is the whole screen and the tabs sit in a sheet over it; on its side, the picture is
// beside the tabs (at the end).
import { groups } from './catalog.js';
import { state, list, el, phone } from './state.js';
import { relayoutList, startAwake } from './group-list.js';
import { fitQuery } from './results.js';
import { back, writeAddress } from './route.js';
import { stepTiles } from './page-settings.js';
import { shownCategories, filtersOpen, setOpen as openFilters } from './filters.js';
import { stepObject } from './object.js';

export { phone };

const root = document.documentElement;

const MAGNIFIER = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20.5 20.5"/></svg>';
const FILTER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7.5H20M7 12H17M10 16.5H14"/></svg>';

const place = document.createElement('nav');
place.className = 'phone-place';
place.setAttribute('aria-label', 'Where you are');
place.innerHTML = `<button class="phone-here" aria-label="Every group"><span class="phone-group"></span><span class="phone-category"></span></button>`
  + `<button class="phone-filter-open" aria-label="Filters" aria-expanded="false"><span></span>${FILTER}</button>`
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
const sheet = document.createElement('div');
sheet.className = 'phone-filters';
sheet.setAttribute('role', 'dialog');
sheet.setAttribute('aria-label', 'Filters');
sheet.innerHTML = '<div class="phone-filters-top"></div>';
sheet.inert = true;
document.body.append(panel, scrim, sheet);


// ---- On a phone, or not
// The list and its links live in the panel on a phone, and in the left column otherwise.

function fitToWidth(initial) {
  const on = phone.matches;
  if (!initial) openFilters(false);   // shut from one layout to the other
  place.hidden = panel.hidden = scrim.hidden = sheet.hidden = !on;
  if (on) {
    panel.append(el.groupList, el.categoryLinks);
    sheet.firstChild.append(el.filter);
    sheet.append(el.filterPanel);
  } else if (el.groupList.parentElement !== el.sidebar) {   // back from a phone: home to the left column
    closePanel(true);
    closeSearch();
    el.sidebar.insertBefore(el.groupList, el.matches);
    el.sidebar.insertBefore(el.categoryLinks, el.matches);
    el.sidebar.append(el.filterPanel, el.filter);
  }
  if (!initial) relayoutList();   // at load the list is first measured once the fonts are in (js/main.js)
  shownGroup = shownCategory = null;
  fitAboveKeyboard();
}

phone.addEventListener('change', () => fitToWidth());
phone.addEventListener('change', () => { if (phone.matches && state.fullOpen) back(); });   // no tools beside the picture on a phone: back to the peek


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
  const category = state.category || shownCategories(group)[0] || group.categories[0];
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
  openFilters(false);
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

// The panel, or the filters' sheet, has a step of its own in the browser's history while it is open, so the phone's
// back closes it. Only one is open at a time: going from the sheet to the panel keeps the step.
let ownStep = false;      // the step is there
let closingStep = false;  // a close of our own is going back over it, which the browser does a moment later
let stepWanted = false;   // something opened in that moment: its step is added once the old one has gone

function takeStep() {
  if (closingStep) stepWanted = true;
  if (ownStep || closingStep) return;
  try {
    history.pushState({ ...history.state, panel: true }, '');
    ownStep = true;
  } catch (e) {}
}

function leaveStep() {
  stepWanted = false;
  if (!ownStep) return;
  ownStep = false;
  closingStep = true;
  history.back();
}

// Light for the browser, as it runs every frame under the finger: only the panel and the dim layer change,
// and only their transform and opacity, which a phone moves without laying out or repainting the page.
// (First built 2026-12-07 with a setting on the page's root and a class there, which made the browser
// look again at every one of the gallery's ~1,900 tiles each frame: the slide stuttered on a phone.)
const panelWidth = () => Math.min(innerWidth * .84, 300);   // phone.css's width, worked out: asking the page would lay it all out first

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
  takeStep();
  openFilters(false);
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
  leaveStep();
}

// Before it shows: every word showing, as a fresh page starts on a computer. Not measured again here: that
// reads every name's width, a pause on a phone; the list is measured when the page or its width changes.
function prepare() {
  startAwake();
}

// The phone's back closes the panel, or the filters' sheet. A close of our own went back too: the address is then written again,
// since a category picked in the panel was written into the step that went.
addEventListener('popstate', () => {
  if (closingStep) {
    closingStep = false;
    writeAddress();
    if (stepWanted) takeStep();
    stepWanted = false;
    return;
  }
  if (ownStep) {
    ownStep = false;
    if (isOpen()) slidePanel(false);
    if (filtersOpen()) {
      openFilters(false);
      writeAddress();   // the gallery may have moved with the filters
    }
  }
});

scrim.addEventListener('click', () => closePanel());
el.categoryLinks.addEventListener('click', e => {   // js/category-links.js glides the gallery there; the panel steps aside
  if (phone.matches && e.target.closest('button')) setTimeout(() => closePanel(), 120);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) closePanel(); });


// ---- The filters' sheet
// js/filters.js holds whether it is open, and says so here; what is ticked shows beside the icon.

const filterIcon = place.querySelector('.phone-filter-open');

document.addEventListener('filters-changed', () => {
  const open = filtersOpen(), many = el.filterCount.textContent;
  filterIcon.firstChild.textContent = many;
  filterIcon.classList.toggle('on', open || !!many);
  filterIcon.setAttribute('aria-label', many ? `Filters, ${many} on` : 'Filters');
  filterIcon.setAttribute('aria-expanded', open);
  if (open && !phone.matches) return;   // on a computer they open over the column; shutting still counts, as the window may just have stopped being a phone's
  sheet.classList.toggle('open', open);
  sheet.inert = !open;
  if (open) takeStep();
  else if (!isOpen()) leaveStep();
});

filterIcon.addEventListener('click', () => openFilters(!filtersOpen()));

// A tap on the gallery above it only closes it; a scroll scrolls, to see what is left
el.gallery.addEventListener('click', e => {
  if (!phone.matches || !filtersOpen()) return;
  e.stopPropagation();
  openFilters(false);
}, true);

// Pulled down by its top it follows the finger; past a quarter of its height, or flicked, it closes
let tug = null;
sheet.firstChild.addEventListener('pointerdown', e => {
  if (e.button || tug || e.target.closest('.filter-clear')) return;
  tug = { id: e.pointerId, y: e.clientY, by: 0, at: e.timeStamp };
  sheet.firstChild.setPointerCapture(e.pointerId);
  sheet.classList.add('pulled');
});
sheet.firstChild.addEventListener('pointermove', e => {
  if (e.pointerId !== tug?.id) return;
  tug.by = Math.max(0, e.clientY - tug.y);
  sheet.style.transform = `translate3d(0,${tug.by}px,0)`;
});
function letSheetGo(e) {
  if (e.pointerId !== tug?.id) return;
  const { by, at } = tug;
  tug = null;
  sheet.classList.remove('pulled');
  sheet.style.transform = '';
  if (e.type === 'pointerup' && (by > sheet.offsetHeight / 4 || (by > 24 && by / Math.max(8, e.timeStamp - at) > .5))) openFilters(false);
}
sheet.firstChild.addEventListener('pointerup', letSheetGo);
sheet.firstChild.addEventListener('pointercancel', letSheetGo);


// ---- The swipe
// A drag that goes sideways more than down follows the finger; one that goes down is left to the scroll, or
// to the list being turned.

let drag = null, swiped = false;

document.addEventListener('pointerdown', e => {
  if (e.button || !phone.matches) return;
  if (drag && drag.id !== e.pointerId) {   // a second finger: a pinch, not a swipe (below)
    if (drag.sideways) {
      document.body.classList.remove('panel-moving');
      if (drag.from) openPanel();
      else slidePanel(false);
    }
    drag = null;
    return;
  }
  if (pinch) return;
  const target = e.target;
  if (!isOpen()) {
    if (!target.closest('.gallery') || filtersOpen() || state.object || state.search || el.app.classList.contains('search-open')) return;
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


// ---- Pinch the gallery: the pictures' size
// The owner's pick (2026-12-07), in place of the computer's picture-size icon: fingers apart for bigger
// pictures (three columns, two, one), together for smaller. Each step as the fingers move far enough, the tiles
// gliding to their places as on a computer (js/page-settings.js). The page itself never zooms.

let pinch = null;
const fingersApart = touches => Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY) || 1;

document.addEventListener('touchstart', e => {
  if (!phone.matches || e.touches.length !== 2 || state.object || isOpen() || !e.target.closest('.gallery')) return;
  pinch = { apart: fingersApart(e.touches) };
}, { passive: true, capture: true });

document.addEventListener('touchmove', e => {
  if (!pinch) return;
  if (e.touches.length !== 2) return;
  if (e.cancelable) e.preventDefault();   // no scroll, and no zoom of the page
  const ratio = fingersApart(e.touches) / pinch.apart;
  if ((ratio > 1.35 || ratio < .74) && !(e.timeStamp - pinch.stepped < 350)) {   // a step, then a moment to see it
    stepTiles(ratio > 1 ? 1 : -1);
    pinch.apart = fingersApart(e.touches);   // the next step from here
    pinch.stepped = e.timeStamp;
  }
}, { passive: false, capture: true });

const endPinch = e => { if (pinch && e.touches.length === 0) pinch = null; };
document.addEventListener('touchend', endPinch, true);
document.addEventListener('touchcancel', endPinch, true);

// Safari zooms the page by its own gestures, not only by touches
document.addEventListener('gesturestart', e => { if (phone.matches && e.target.closest?.('.gallery')) e.preventDefault(); }, { passive: false });


// ---- The peek, open
// Held upright (the owner's pick of mockups/peek-sheet.html, 2026-12-08, after Apple Maps): the model is the
// whole screen, and the name and the tabs sit in a sheet over it (phone.css, .peek.sheet). It rests at three
// heights, low, middle and high; an object opens at the middle. A drag on the sheet moves it, until it is at
// its highest: there a drag on the tab scrolls it, and pulling down from the tab's top brings the sheet down.
// Let go and it settles at the nearest height, a flick taking it on; pulled down past its lowest, or flicked
// down from there, the object closes. As the sheet rises the model shrinks to stay in sight above it, and the
// foot's tools ride just above it. Only transforms change as it moves, so nothing is laid out again: the
// model is scaled, not drawn again at a new size.
// On its side (the owner's pick of mockups/peek-side.html, 2026-12-07: B, half): the picture beside the tabs,
// the screen's height, the tabs scrolling as a page; a swipe down closes it (at the end).

const peek = el.peek;
const sideways = matchMedia('(orientation: landscape) and (max-height: 500px)');
const asSheet = () => phone.matches && !sideways.matches;
const MIDDLE = .55, HIGH = .25;   // the sheet's top at the middle and high heights, of the screen's height
let screenHeight = 0, pictureTop = 0, headHeight = 0, high = 0, middle = 0, low = 0;
let sheetY = 0, at = 'middle', shownObject = null, fading = [];

// The phone's own room at the top and foot (the notch, the home bar), where the page reaches under them
const safe = document.createElement('div');
safe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)';
document.body.append(safe);

const yOf = name => (name === 'high' ? high : name === 'low' ? low : middle);
const clamp = (x, least, most) => Math.max(least, Math.min(most, x));

// The heights and the picture's box, worked out when an object opens or the screen changes size, and set on
// the peek alone
function fitPeek() {
  const top = peek.querySelector('.peek-top'), lower = peek.querySelector('.peek-lower');
  const on = asSheet() && !!top && !!lower;
  peek.classList.toggle('sheet', on);
  if (!on) {
    for (const name of ['--sheet-picture-top', '--sheet-picture-height', '--sheet-body']) peek.style.removeProperty(name);
    for (const part of peek.querySelectorAll('.peek-top, .peek-lower')) part.style.transform = '';
    const picture = peek.querySelector('.peek-picture');
    picture?.style.removeProperty('--model');
    picture?.style.removeProperty('--ride');
    picture?.classList.remove('shrunk');
    peek.querySelectorAll('.peek-picture .faded').forEach(each => { each.classList.remove('faded'); each.style.opacity = ''; });
    peek.classList.remove('at-high');
    return;
  }
  const room = getComputedStyle(safe);
  const below = parseFloat(room.paddingBottom) || 0;
  screenHeight = innerHeight;
  pictureTop = parseFloat(room.paddingTop) || 0;
  headHeight = top.offsetHeight;
  // Low: the name, the tab names and a line under them
  low = Math.round(screenHeight - (headHeight + (lower.querySelector('.lower-views')?.offsetHeight || 34) + 30 + below));
  middle = Math.min(Math.round(screenHeight * MIDDLE), low - 60);
  high = Math.min(Math.max(Math.round(screenHeight * HIGH), pictureTop + 90), middle - 60);
  peek.style.setProperty('--sheet-picture-top', pictureTop + 'px');
  peek.style.setProperty('--sheet-picture-height', (low - pictureTop) + 'px');
  peek.style.setProperty('--sheet-body', (screenHeight - high - headHeight) + 'px');
  measureFading();
  placeSheet(yOf(at));
}

// The tools at the top, where they sit untransformed, so they can fade as the riding tools come up to them
function measureFading() {
  const picture = peek.querySelector('.peek-picture');
  if (!picture) return;
  fading = [...picture.querySelectorAll(':scope > .picture-info, :scope > .close-peek')]
    .map(each => [each, pictureTop + each.offsetTop + Math.min(each.offsetHeight, 240)]);
}

// The sheet with its top at y, from the screen's top
function placeSheet(y) {
  sheetY = y;
  const top = peek.querySelector('.peek-top'), lower = peek.querySelector('.peek-lower'), picture = peek.querySelector('.peek-picture');
  if (!top || !lower || !picture || !peek.classList.contains('sheet')) return;
  top.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
  lower.style.transform = `translate3d(0, ${(y + headHeight).toFixed(1)}px, 0)`;
  // The model, scaled into the room above the sheet, never larger than at the lowest height. The viewer fits
  // the model's round bounds to its box's shorter side (js/viewer.js, aimAt), so the model needs no more height
  // than the screen's width: it only shrinks once the room above the sheet is less than that.
  const seen = Math.min(y, low);
  const scale = clamp((seen - pictureTop) / Math.min(innerWidth, low - pictureTop), .2, 1);
  const moved = seen < low - .5;
  if (moved) picture.style.setProperty('--model', `translate3d(0, ${((seen - low) / 2).toFixed(1)}px, 0) scale(${scale.toFixed(4)})`);
  else picture.style.removeProperty('--model');
  // Sizes, part names and the outline's points aren't placed for a moved model: they wait until it is back
  if (picture.classList.contains('shrunk') !== moved) picture.classList.toggle('shrunk', moved);
  picture.style.setProperty('--ride', `translate3d(0, ${(y - low).toFixed(1)}px, 0)`);
  for (const [each, bottom] of fading) {
    const fade = clamp((y - bottom - 52) / 24, 0, 1);
    each.style.opacity = fade < 1 ? fade.toFixed(3) : '';
    each.classList.toggle('faded', fade < .5);
  }
}

let glide = 0;
function slideTo(name, ms = 320) {
  cancelAnimationFrame(glide);
  at = name;
  if (name !== 'high') peek.querySelectorAll('.lower-pane').forEach(pane => { pane.scrollTop = 0; });
  // Whether the tab scrolls changes once the sheet is there: it lays the tab out again, which at the start
  // would hold up the glide's first frame
  const arrive = () => { if (peek.classList.contains('at-high') !== (name === 'high')) peek.classList.toggle('at-high', name === 'high'); };
  const from = sheetY, to = yOf(name), start = performance.now();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { placeSheet(to); arrive(); return; }
  const step = now => {
    const t = Math.min(1, (now - start) / ms), eased = 1 - (1 - t) ** 3;
    placeSheet(from + (to - from) * eased);
    if (t < 1) glide = requestAnimationFrame(step);
    else arrive();
  };
  glide = requestAnimationFrame(step);
}

// Closes it downward, through its own ✕, so the history agrees
function closeDown() {
  cancelAnimationFrame(glide);
  peek.style.transition = 'transform .28s cubic-bezier(.2,.8,.2,1)';
  peek.style.transform = 'translate3d(0, 100%, 0)';
  setTimeout(() => {
    peek.style.transition = 'none';   // already off the screen: it closes without sliding again
    peek.querySelector('[data-close]')?.click();
    requestAnimationFrame(() => requestAnimationFrame(() => { peek.style.transform = peek.style.transition = ''; }));
  }, 280);
}

// Each object opened draws the peek afresh: the sheet at the middle for a new one, where it was for the same one
new MutationObserver(() => {
  if (!phone.matches) return;
  if (state.object !== shownObject) at = 'middle';
  shownObject = state.object;
  peek.classList.toggle('at-high', at === 'high');
  fitPeek();
}).observe(el.peekBody, { childList: true });
new MutationObserver(() => { if (!peek.classList.contains('open')) shownObject = null; }).observe(peek, { attributes: true, attributeFilter: ['class'] });
// The info's numbers change its height: the fade follows
document.addEventListener('picture-changed', () => { if (peek.classList.contains('sheet')) { measureFading(); placeSheet(sheetY); } });
addEventListener('resize', () => { if (phone.matches && state.object) fitPeek(); });
phone.addEventListener('change', fitPeek);
sideways.addEventListener('change', fitPeek);
// A part picked on the model brings a low sheet up to the middle, to show its sliders
document.addEventListener('pick-part', () => { if (peek.classList.contains('sheet') && sheetY > middle + 2) slideTo('middle'); });


// ---- Dragging the sheet
let grab = null, dragged = false;
const ON_SLIDER = 'input, textarea, select, [role="slider"], [class*="slider"], [class*="range"]';

function begin(x, y, time, target, mouse = false) {
  grab = null;
  if (!peek.classList.contains('sheet') || !state.object || !target.closest?.('.peek-top, .peek-lower') || target.closest(ON_SLIDER)) return;
  cancelAnimationFrame(glide);
  grab = {
    x, y, from: sheetY, taken: false, mouse, trail: [[time, y]],
    head: !!target.closest('.peek-top, .lower-views'),
    pane: peek.querySelector('.lower-pane:not([hidden])'),
  };
}

// True if this move is the sheet's (the caller then stops the page from scrolling)
function follow(x, y, time) {
  if (!grab) return false;
  const dx = x - grab.x, dy = y - grab.y;
  const atHigh = sheetY <= high + 1;
  if (!grab.taken) {
    if (atHigh && !grab.head && grab.pane?.scrollTop > 0) { grab = null; return false; }   // the tab scrolls
    if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return true;
    if (Math.abs(dx) > Math.abs(dy)) { grab = null; return false; }   // sideways: not the sheet's
    if (atHigh && !grab.head && dy < 0) { grab = null; return false; }   // up, at the top: the tab scrolls
    // The sheet follows from where the finger first touched, so it stays under it rather than 6 px behind.
    // Nothing is changed on the page's root, nor whether the tab scrolls: either restyles or lays out much of
    // the page, a stall as the drag starts (measured 2026-12-08: 9,207 elements restyled, 40 ms with the CPU
    // slowed 4×). Only a mouse needs the text kept from being selected (a moved finger selects nothing).
    grab.taken = true;
    if (grab.mouse) peek.classList.add('sheet-dragging');
  }
  let to = grab.from + (y - grab.y);
  if (to < high) to = high - (high - to) * .25;   // above the highest, it gives a little and springs back
  placeSheet(to);
  grab.trail.push([time, y]);
  if (grab.trail.length > 6) grab.trail.shift();
  return true;
}

function end(time) {
  if (!grab) return;
  const was = grab;
  grab = null;
  if (!was.taken) return;
  if (was.mouse) peek.classList.remove('sheet-dragging');
  dragged = true;
  setTimeout(() => { dragged = false; }, 0);
  const [firstTime, firstY] = was.trail[0], [lastTime, lastY] = was.trail[was.trail.length - 1];
  const speed = time - lastTime > 80 ? 0 : (lastY - firstY) / Math.max(8, lastTime - firstTime);   // px per ms, downward
  if (sheetY > low + 70 || (speed > .5 && was.from >= low - 2 && sheetY > low + 8)) { closeDown(); return; }
  const aim = clamp(sheetY + speed * 220, high, low);
  slideTo(['high', 'middle', 'low'].reduce((best, name) => (Math.abs(yOf(name) - aim) < Math.abs(yOf(best) - aim) ? name : best)), 280);
}

peek.addEventListener('touchstart', e => {
  if (e.touches.length === 1) begin(e.touches[0].clientX, e.touches[0].clientY, e.timeStamp, e.target);
  else grab = null;
}, { passive: true });
peek.addEventListener('touchmove', e => {
  if (follow(e.touches[0].clientX, e.touches[0].clientY, e.timeStamp) && e.cancelable) e.preventDefault();
}, { passive: false });
peek.addEventListener('touchend', e => end(e.timeStamp));
peek.addEventListener('touchcancel', e => end(e.timeStamp));
// With a mouse (a narrow window on a computer), the same
peek.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && !e.button) begin(e.clientX, e.clientY, e.timeStamp, e.target, true); });
addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && grab) follow(e.clientX, e.clientY, e.timeStamp); });
addEventListener('pointerup', e => { if (e.pointerType === 'mouse') end(e.timeStamp); });
// The click that ends a grab opens nothing
peek.addEventListener('click', e => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);

// A swipe sideways on the sheet's head steps to the next object (leftward) or the previous, as its arrows do
let swipe = null;
peek.addEventListener('touchstart', e => {
  const target = e.target;
  swipe = peek.classList.contains('sheet') && e.touches.length === 1 && target.closest('.peek-top') && !target.closest('button')
    ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
}, { passive: true });
peek.addEventListener('touchend', e => {
  if (!swipe) return;
  const touch = e.changedTouches[0], dx = touch.clientX - swipe.x, dy = touch.clientY - swipe.y;
  swipe = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(dy)) stepObject(dx < 0 ? 1 : -1);
});


// ---- Swipe down to close, on its side
// On the name at any time, or anywhere but the picture (where a drag turns the model) while the peek is at
// its top, as an iPhone closes a sheet. A drag that starts downward is the swipe's from its first move, so the
// page never starts to scroll or bounce. The peek follows the finger, the gallery showing behind; let go past
// a quarter of the way, or flick, and it closes through its own ✕ (so the history agrees), else it springs back.

let pull = null;

peek.addEventListener('touchstart', e => {
  pull = null;
  if (!phone.matches || !sideways.matches || e.touches.length !== 1 || !state.object || e.target.closest('.peek-picture')) return;
  const onName = !!e.target.closest('.peek-top');
  if (!onName && peek.scrollTop > 1) return;
  const touch = e.touches[0];
  pull = { x: touch.clientX, y: touch.clientY, taken: false, dy: 0, trail: [[e.timeStamp, touch.clientY]] };
}, { passive: true });

peek.addEventListener('touchmove', e => {
  if (!pull) return;
  const touch = e.touches[0];
  const dx = touch.clientX - pull.x, dy = touch.clientY - pull.y;
  if (!pull.taken) {
    if (dy < -4 || (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy))) { pull = null; return; }   // a scroll up, or sideways
    if (e.cancelable) e.preventDefault();
    if (dy < 6) return;
    pull.taken = true;
    peek.style.transition = 'none';
  }
  if (e.cancelable) e.preventDefault();
  pull.dy = Math.max(0, dy);
  pull.trail.push([e.timeStamp, touch.clientY]);
  if (pull.trail.length > 6) pull.trail.shift();
  peek.style.transform = `translate3d(0, ${pull.dy.toFixed(1)}px, 0)`;
}, { passive: false });

function letGoOfPeek(e) {
  if (!pull) return;
  const was = pull;
  pull = null;
  if (!was.taken) return;
  const [firstTime, firstY] = was.trail[0], [lastTime, lastY] = was.trail[was.trail.length - 1];
  const speed = e.timeStamp - lastTime > 80 ? 0 : (lastY - firstY) / Math.max(8, lastTime - firstTime);   // px per ms, downward
  const close = speed > .5 || (speed > -.2 && was.dy > innerHeight * .25);
  peek.style.transition = 'transform .28s cubic-bezier(.2,.8,.2,1)';
  if (!close) {
    peek.style.transform = '';
    setTimeout(() => { peek.style.transition = ''; }, 300);
    return;
  }
  closeDown();
}
peek.addEventListener('touchend', letGoOfPeek);
peek.addEventListener('touchcancel', letGoOfPeek);

fitToWidth(true);
