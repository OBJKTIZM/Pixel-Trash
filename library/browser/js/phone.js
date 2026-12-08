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
// `phone` before opening one). If the window narrows to a phone while the full page is open, it closes. It
// scrolls as one page, the picture shrinking as the tabs rise, and a swipe down closes it (at the end).
import { groups } from './catalog.js';
import { state, list, el, phone } from './state.js';
import { relayoutList, startAwake } from './group-list.js';
import { fitQuery } from './results.js';
import { back, writeAddress } from './route.js';
import { stepTiles } from './page-settings.js';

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
// The owner's pick of mockups/peek-phone.html (2026-12-07): A, a quarter, resting where left, rising from
// the bottom. The peek scrolls as one page (phone.css). As the tabs rise, the picture shrinks from the
// bottom, down to a quarter of the screen, the whole model staying in sight, smaller; the info and the tools
// at its foot rise with it. Only the picture's clip and the transforms of the model and the tools change as
// it scrolls, so nothing is laid out again: the model is scaled, not drawn again at a new size. The sliders
// icon goes to the tools and back. A swipe down on the name, or under the picture while it is whole, closes it.

const peek = el.peek;
// A phone on its side (the owner's pick of mockups/peek-side.html, 2026-12-07: B, half): the picture beside the
// tabs, the screen's height, and it doesn't shrink. phone.css has the same query.
const sideways = matchMedia('(orientation: landscape) and (max-height: 500px)');
const LEAST = .25;   // the picture at its smallest, of the screen's height
let pictureHeight = 0, least = 0;

// The picture's full height and its least, worked out when an object opens or the screen changes size, and
// set on the peek alone
function fitPeek() {
  if (!phone.matches) {
    for (const name of ['--picture-height', '--least', '--peek-height']) peek.style.removeProperty(name);
    shrink(0);
    return;
  }
  const height = innerHeight;
  const top = peek.querySelector('.peek-top')?.offsetHeight || 60;
  pictureHeight = Math.round((height - top) * .6);
  least = Math.round(height * LEAST);
  peek.style.setProperty('--picture-height', pictureHeight + 'px');
  peek.style.setProperty('--least', least + 'px');
  peek.style.setProperty('--peek-height', height + 'px');
  shrink(peek.scrollTop);
}

// How far the picture is cut from the bottom, for how far the peek has scrolled
function shrink(scrolled) {
  const picture = peek.querySelector('.peek-picture');
  if (!picture) return;
  const canvas = picture.querySelector('.viewer-canvas');
  const foot = picture.querySelectorAll('.picture-tools.at-bottom-right, .picture-info');
  const column = picture.querySelector('.picture-tools.at-top-right');
  const cut = phone.matches && !sideways.matches ? Math.max(0, Math.min(pictureHeight - least, scrolled)) : 0;
  const seen = pictureHeight - cut;
  // Square, the ground inside it round (phone.css); a pixel lower than its ground, so no hairline of what
  // scrolls under shows between it and the tab names
  picture.style.clipPath = cut > 1 ? `inset(0 0 ${cut - 1}px 0)` : '';
  if (cut) picture.style.setProperty('--cut', cut + 'px');
  else picture.style.removeProperty('--cut');
  if (canvas) canvas.style.transform = cut ? `translate3d(0, ${(-cut / 2).toFixed(1)}px, 0) scale(${(seen / pictureHeight).toFixed(4)})` : '';
  foot.forEach(each => { each.style.transform = cut ? `translate3d(0, ${-cut}px, 0)` : ''; });
  // The column of tools at the top right fades as the foot's tools come up to it
  if (column) column.style.opacity = cut ? Math.max(0, Math.min(1, (seen - 215) / 30)).toFixed(3) : '';
  if (picture.classList.contains('shrunk') !== cut > 1) picture.classList.toggle('shrunk', cut > 1);
  if (phone.matches) markSliders(picture, cut > (pictureHeight - least) / 2);
}

function markSliders(picture, atTools) {
  const sliders = picture.querySelector('[data-lower-tools]');
  if (!sliders || sliders.classList.contains('on') === atTools) return;
  sliders.classList.toggle('on', atTools);
  sliders.setAttribute('aria-pressed', atTools);
  sliders.title = atTools ? 'Back to the picture' : 'Versions, shape, texture and export';
}

peek.addEventListener('scroll', () => shrink(peek.scrollTop), { passive: true });
peek.addEventListener('click', () => { if (phone.matches) requestAnimationFrame(() => shrink(peek.scrollTop)); });   // a tab picked marks the sliders afresh (js/object.js)
new MutationObserver(() => { if (phone.matches) fitPeek(); }).observe(peek, { childList: true });   // each object draws the peek afresh
addEventListener('resize', () => { if (phone.matches && state.object) fitPeek(); });
phone.addEventListener('change', fitPeek);
sideways.addEventListener('change', fitPeek);

// The sliders icon: to the tools, or back to the whole picture (on a computer it folds the area away; js/object.js)
document.addEventListener('lower-tools', () => {
  if (!phone.matches || sideways.matches || !state.object) return;
  const tools = pictureHeight - least;
  peek.scrollTo({ top: peek.scrollTop < tools / 2 ? tools : 0, behavior: 'smooth' });
});


// ---- Swipe down to close
// On the name at any time, or anywhere but the picture (where a drag turns the model) while the peek is at
// its top, as an iPhone closes a sheet. A drag that starts downward is the swipe's from its first move, so the
// page never starts to scroll or bounce. The peek follows the finger, the gallery showing behind; let go past
// a quarter of the way, or flick, and it closes through its own ✕ (so the history agrees), else it springs back.

let pull = null;

peek.addEventListener('touchstart', e => {
  pull = null;
  if (!phone.matches || e.touches.length !== 1 || !state.object || e.target.closest('.peek-picture')) return;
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
  peek.style.transform = 'translate3d(0, 100%, 0)';
  setTimeout(() => {
    peek.style.transition = 'none';   // already off the screen: it closes without sliding again
    peek.querySelector('[data-close]')?.click();
    requestAnimationFrame(() => requestAnimationFrame(() => { peek.style.transform = peek.style.transition = ''; }));
  }, 280);
}
peek.addEventListener('touchend', letGoOfPeek);
peek.addEventListener('touchcancel', letGoOfPeek);

fitToWidth(true);
