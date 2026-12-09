// The full page: the peek's picture grows until the object fills the window. Three columns. Left: the
// gallery's objects as a small gallery of their own, so you can jump to any of them without leaving.
// Middle: the picture, as big as it gets. Right: four sections in one stack, Version, Shape, Texture and
// Export, each folded at first (the owner's picks of mockups/panel-nav.html, 2026-12-08: 1, and of
// mockups/panel-sections.html, 2026-12-09: four sections, where there were up to twelve).
// Esc, the ✕ or the browser's back go back to the peek, with the gallery where you left it.
import { groups, objectById, escapeHtml, nameHtml } from './catalog.js';
import { state, el, searching, phone } from './state.js';
import { reducedMotion, SLIDE } from './util.js';
import { specOf, versionText, changedCount, specMarkdown } from './specs.js';
import { exportName, exportModel } from './export.js';
import { fillShape, fillState, onShapeInput, onShapeClick } from './shape.js';
import { fillTexture, onTextureClick } from './texture.js';
import { foldHtml, foldUntouched, orderSections } from './sections.js';
import { addHandle } from './panels.js';
import { tileFor } from './gallery.js';
import { matchedObjects, fitQuery } from './results.js';
import { openObject, onObjectClick, versionsHtml, fitName, ICON_CLOSE, showPeekModel } from './object.js';
import { aboutHtml, fillNotes } from './about.js';
import { loadedViewer } from './models.js';
import { pictureHtml, showPicture } from './picture.js';
import { pictureTiles, holdStills } from './tile-pictures.js';
import { writeAddress, enterFullStep } from './route.js';

const page = el.fullPage;
const part = id => document.getElementById(id);   // the page's frame is built each time it opens

// The right panel's groups, one after another: their sections make one stack, with no heading between groups
const GROUPS = ['versions', 'shape', 'texture', 'export'];
const EXPERIMENT_GROUPS = ['about', 'export'];   // an object the experiment made (js/about.js)
// An object with no spec facts yet has nothing to say about its look, so it has no Texture
const groupsOf = object => (!object?.experiment ? (specOf(object).facts ? GROUPS : GROUPS.filter(key => key !== 'texture'))   // a pack model with more than one look shows them, as in the peek
  : object.experiment.looks?.length > 1 ? ['versions', ...EXPERIMENT_GROUPS]
  : object.experiment.rungs ? ['shape', ...EXPERIMENT_GROUPS] : EXPERIMENT_GROUPS);   // the cup's ladder: its rungs under Shape

let panelFor = null;         // the object the panel's groups were laid out for
let previewOpen = false;     // the spec preview stays open or folded as the version changes
let smallGallery = null;     // the small gallery itself, kept from one opening to the next: with every object in it, it is slow to build
let smallGalleryFor = null;  // which list it shows: every group, or a search
let smallGalleryHome = 0;    // where it was scrolled to when the page opened


// ---- Opening and closing
// The peek's picture grows into the full page's, and on the way back shrinks onto the peek again. The name
// travels along the top line with it, the peek's plus turns into the ✕ at the far right, and the search is
// in the same corner on both, so those never blink. What the two don't share comes and goes in turn, so they never show
// through each other: opening, the page behind goes dark first, then the two side columns rise from the
// bottom; closing, the columns go first and then the page behind comes back.

const FLIGHT = 420;        // how long the picture takes, in ms
let flight = null;         // the move still running: {moves, land}
let landing = Promise.resolve();   // settles when the last move is over, columns and all, or was cut short

// Finish a move at once, where it was going.
function land() {
  if (!flight) return;
  const { moves, done } = flight;
  flight = null;
  moves.forEach(move => move.cancel());
  setDown();
  done?.();
}

// The picture has arrived: the real one takes over from the stand-in.
function setDown() {
  loadedViewer()?.unpin();   // the model goes back into its picture
  page.querySelector('.picture-in-flight')?.remove();
  page.classList.remove('in-flight');
  el.peek.classList.remove('lifted');
}

// The side columns build in from the bottom: their blocks rise into place one after another, and go on
// settling gently after the picture has landed. "frame" is the column, "wait" how long before the first block starts.
function rise(blocks, frame, wait, moves) {
  const box = frame.getBoundingClientRect();
  const from = `translateY(${Math.round(box.height * .3)}px)`;
  let turn = 0;
  for (const block of blocks) {
    const at = block.getBoundingClientRect();
    if (at.bottom < box.top || at.top > box.bottom) continue;
    moves.push(block.animate({ transform: [from, 'none'], opacity: [0, 1] }, { delay: wait + turn++ * 45, duration: 750, easing: SLIDE.easing, fill: 'both' }));
  }
}

// The small gallery's blocks: its category names and blocks of pictures, out of the fade at its foot. Only
// the groups in view are looked into: the others are not drawn.
function smallGalleryBlocks(gallery) {
  const frame = gallery.getBoundingClientRect();
  const sections = [...gallery.querySelectorAll('.small-group')].filter(section => { const box = section.getBoundingClientRect(); return box.bottom > frame.top && box.top < frame.bottom; });
  return (sections.length ? sections : [gallery]).flatMap(section => [...section.querySelectorAll('h3, .small-grid, .note')]);
}

// The right panel's blocks: the sections in its stack
function panelBlocks(panel) {
  return [...(panel.querySelector('.panel-stack')?.children || [])];
}

// Where the peek's picture, name and plus are, to fly from or to.
function peekParts() {
  const find = selector => el.peek.querySelector(selector)?.getBoundingClientRect();
  const parts = { picture: find('.peek-picture'), name: find('.peek-top .object-name'), close: find('[data-open-full] svg') };
  return el.peek.classList.contains('open') && parts.picture && parts.name && parts.close ? parts : null;
}

function fly(peekAt, opening, done) {
  const picture = page.querySelector('.viewport'), name = page.querySelector('#full-title .object-name'), close = page.querySelector('.close-full svg');
  const here = { picture: picture.getBoundingClientRect(), name: name.getBoundingClientRect(), close: close.getBoundingClientRect() };
  const way = frames => (opening ? frames : [...frames].reverse());   // closing is opening run backwards
  // Opening, the picture starts gently, so the page behind is dark before it crosses it. Closing, it leaves
  // at once, so it is out of the way before the page behind is back.
  const timing = { duration: FLIGHT, easing: opening ? 'cubic-bezier(.45, 0, .15, 1)' : SLIDE.easing, fill: 'both' };
  const moves = [];

  // The picture: a stand-in flies between the two places, while both real ones wait empty.
  const box = at => ({ left: at.left + 'px', top: at.top + 'px', width: at.width + 'px', height: at.height + 'px' });
  const standIn = document.createElement('div');
  standIn.className = 'picture-in-flight';
  // The model rides in the stand-in, growing or shrinking with it; with no model, the stand-in says so.
  if (!loadedViewer()?.pin(standIn)) standIn.textContent = el.peek.querySelector('.peek-picture .no-picture')?.textContent || '';
  page.prepend(standIn);
  page.classList.add('in-flight');
  el.peek.classList.add('lifted');
  const pictureMove = standIn.animate(way([{ ...box(peekAt.picture), borderRadius: '14px' }, { ...box(here.picture), borderRadius: '16px' }]), timing);
  moves.push(pictureMove);

  // The name moves from its place in the peek to its place here.
  const from = (now, was) => `translate(${was.left - now.left}px, ${was.top - now.top}px) scale(${was.height / now.height})`;
  moves.push(name.animate({ transform: way([from(here.name, peekAt.name), 'none']), transformOrigin: ['0 0', '0 0'] }, timing));

  // The peek's plus turns an eighth and is the ✕ here, in the same corner. (The ✕ is drawn a little longer
  // than the plus, so it also grows by that much.)
  const middle = box => [box.left + box.width / 2, box.top + box.height / 2];
  const [x, y] = middle(peekAt.close), [toX, toY] = middle(here.close);
  moves.push(close.animate({ transform: way([`translate(${x - toX}px, ${y - toY}px) rotate(-45deg) scale(.909)`, 'none']) }, timing));

  // The page behind goes dark quickly, then the words on the picture fade in and the two side columns rise
  // from the bottom, the right one a moment after the left, once the picture has cleared it. On the way back
  // the columns go quickly, then the page behind returns.
  const ground = getComputedStyle(page).backgroundColor;
  const fade = (part, keyframes, delay, duration) => moves.push(part.animate(keyframes, { delay, duration, easing: 'ease-out', fill: 'both' }));
  fade(page, { backgroundColor: way(['transparent', ground]) }, opening ? 0 : 150, opening ? 130 : 250);
  for (const part of page.querySelectorAll((opening ? '' : '.small-gallery, .full-panel, ') + '.viewport > *')) {
    fade(part, { opacity: way([0, 1]) }, opening ? 200 : 0, opening ? 220 : 110);
  }
  const mine = flight = { moves, done };
  let risen = null;
  if (opening) {
    const gallery = page.querySelector('.small-gallery'), panel = page.querySelector('.full-panel');
    rise(smallGalleryBlocks(gallery), gallery, 150, moves);
    // The panel's sections rise once all of them are there (Shape and Texture may wait a moment for their
    // facts), so they come in as one column, each a beat after the one above, and none is there before the rest
    const began = performance.now();
    risen = panelReady.then(() => {
      if (flight !== mine) return null;
      const late = [];
      rise(panelBlocks(panel), panel, Math.max(0, 240 - (performance.now() - began)), late);
      moves.push(...late);
      return Promise.all(late.map(move => move.finished));
    });
  }

  if (opening) pictureMove.finished.then(() => { if (flight === mine) setDown(); }, () => {});   // the small gallery is still settling
  landing = Promise.all([...moves.map(move => move.finished), risen]).then(() => { if (flight === mine) land(); }, () => {});
  // What can wait does, until everything has landed: the version tiles' stills (each builds a model and draws
  // it), and the rest of the small gallery (fillRest, below). Mid-move, each made the page skip.
  holdStills(landing);
}

export function openFull(instant) {
  if (!state.object || state.fullOpen || phone.matches) return;   // a phone has no full page: its tools are under the peek's picture
  land();   // a close still running: it finishes first
  state.fullOpen = true;
  enterFullStep();   // a second step in the browser's history, so back goes to the peek first
  const peekAt = instant || reducedMotion.matches ? null : peekParts();
  page.hidden = false;
  renderFull();   // once it is showing, so the small gallery can bring the open object into view
  if (peekAt) fly(peekAt, true);
  writeAddress();
}

// "instant" also cuts short a close that is still running.
export function closeFull(instant) {
  if (!state.fullOpen) {
    if (instant) land();
    return;
  }
  land();   // an opening still running: it finishes first
  state.fullOpen = false;
  const empty = () => {
    el.sidebar.prepend(el.search);   // the search goes back to the main page's corner, where it looks the same
    fitQuery();
    page.hidden = true;
    smallGallery?.remove();   // kept for next time
    page.innerHTML = '';
    showPeekModel();   // the model is the peek's again
  };
  const peekAt = instant || reducedMotion.matches ? null : peekParts();
  if (peekAt) fly(peekAt, false, empty);
  else empty();
  writeAddress();
}


// ---- Drawing it

// The frame is built once when the page opens. Stepping to another object fills its parts again, and the
// small gallery keeps its place, only moving which one is lit.
function frameHtml() {
  return `<div class="full-search" id="full-search"></div>
  <div class="title-row" id="full-title"></div>
  <div class="full-close"><button class="icon-button close-full" data-close aria-label="Back to the peek">${ICON_CLOSE}</button></div>
  <nav class="small-gallery" id="small-gallery" aria-label="Objects"></nav>
  <section class="full-view" id="full-view"></section>
  <aside class="full-panel"><div class="tab-body" id="tab-body"></div></aside>`;
}

export function renderFull() {
  const object = state.object;
  const opening = !page.firstChild;
  if (opening) {
    page.innerHTML = frameHtml();
    if (smallGallery) {
      part('small-gallery').replaceWith(smallGallery);
    } else {
      smallGallery = part('small-gallery');
      smallGallery.addEventListener('scroll', fadeSmallGalleryTop, { passive: true });
    }
  }
  if (el.search.parentElement !== part('full-search')) {
    part('full-search').append(el.search);   // the search comes along, in the same corner (also when the page opens again while it is still closing)
    fitQuery();
  }
  page.classList.toggle('searching', searching());

  const name = escapeHtml(object.name);
  part('full-title').innerHTML = `<div><h1 class="object-name" data-close title="${name}">${nameHtml(object)}</h1></div>`;
  fitName(document.querySelector('#full-title .object-name'));

  part('full-view').innerHTML = `<div class="viewport">${pictureHtml()}</div>`;
  addColumnHandles();   // their pills sit on the picture, drawn afresh here
  showFullPicture();

  const gallery = part('small-gallery');
  const showing = searching() ? 'search:' + el.searchInput.value : 'every group';
  const changed = smallGalleryFor !== showing;
  if (changed) {
    smallGalleryFor = showing;
    smallGalleryTurn++;   // a filling still under way is for the list before
    gallery.innerHTML = smallGalleryHtml();
    if (searching()) pictureTiles(gallery);
  }
  if (changed || opening) {
    gallery.scrollTop = 0;
    // Browsing, it holds every group: it starts at the open object's, with the others above and below.
    const group = searching() ? null : gallery.querySelector(`[data-group="${state.group.id}"]`);
    if (group) {
      fillGroup(group);
      reserveRoom(gallery, group);
      gallery.scrollTop = group.querySelector('h3').getBoundingClientRect().top - gallery.getBoundingClientRect().top - 4;
      // The groups that show from there are filled now, to rise with the page; the others once it has landed
      const frame = gallery.getBoundingClientRect();
      for (const section of gallery.querySelectorAll('.small-group:not([data-filled])')) {
        const box = section.getBoundingClientRect();
        if (box.bottom > frame.top && box.top < frame.bottom) fillGroup(section);
      }
      if (changed) fillRest(gallery, group);
    }
    smallGalleryHome = gallery.scrollTop;
    fadeSmallGalleryTop();
  }
  gallery.querySelectorAll('.small-tile').forEach(tile => tile.classList.toggle('on', tile.dataset.object === object.id));
  const lit = gallery.querySelector('.small-tile.on');
  if (lit) {
    // Out of sight, or in the fade at the bottom: bring it up.
    const tile = lit.getBoundingClientRect(), frame = gallery.getBoundingClientRect();
    if (tile.top < frame.top + 24 || tile.bottom > frame.bottom - frame.height * .2) gallery.scrollTop += tile.top - frame.top - frame.height * .3;
  }
  renderPanel(opening);
}

// The picture, with its tools and info on it
function showFullPicture() {
  showPicture(page.querySelector('.viewport'));
}

// The side columns' widths can be dragged, on the edges they share with the picture: the small gallery from
// 160 to 420 px, the right panel from 280 to 640 px (and never past a third or so of the window, in app.css).
// A double-click puts a column back to its first width. Both are kept for the next visit.
function addColumnHandles() {
  const column = (name, variable, measure) => ({
    name,
    measure,
    apply: px => (px == null ? page.style.removeProperty(variable) : page.style.setProperty(variable, px + 'px')),
    moved: () => fitName(document.querySelector('#full-title .object-name')),
  });
  // On the picture's two side edges, which every object draws afresh
  const picture = page.querySelector('.viewport');
  addHandle(picture, { ...column('full-left', '--full-left', () => part('small-gallery').offsetWidth), edge: 'right', at: 'left', min: 160, max: 420 });
  addHandle(picture, { ...column('full-right', '--full-right', () => page.querySelector('.full-panel').offsetWidth), edge: 'left', at: 'right', min: 280, max: 640 });
}

// The small gallery fades at the top once it has been scrolled from where it started. The fade is shallow:
// enough to soften the cut edge under the search, not to dim the first name or row.
function fadeSmallGalleryTop() {
  smallGallery.style.setProperty('--top-fade', Math.min(14, Math.abs(smallGallery.scrollTop - smallGalleryHome)) + 'px');
}

// The browser only draws the groups in view (see .small-group in app.css), which keeps the page quick to
// open with the whole library in the small gallery. For the others it needs a height to hold their place:
// worked out here from how many pictures each has, so nothing shifts when they are drawn. "shown" is a
// group that is drawn, to measure a name in.
function reserveRoom(gallery, shown) {
  const style = getComputedStyle(gallery);
  // The width to a part of a pixel (clientWidth rounds it, which put a tall group a few pixels out)
  const width = gallery.getBoundingClientRect().width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const across = Math.max(1, Math.floor((width + 8) / (58 + 8)));   // as .small-grid lays them out: 58px at least, 8px apart
  const tile = (width - 8 * (across - 1)) / across;
  const categoryName = shown.querySelector('h3').offsetHeight + 8;
  gallery.querySelectorAll('.small-group').forEach((section, i) => {
    let height = 0;
    groups[i].categories.forEach((category, j) => {
      const rows = Math.ceil(category.objects.length / across);
      height += (i || j ? 22 : 0) + categoryName + rows * tile + Math.max(0, rows - 1) * 8;
    });
    section.style.containIntrinsicBlockSize = `auto ${Math.round(height)}px`;
    // A group not filled yet holds the same room, so the groups after it are where they will be
    section.style.height = section.hasAttribute('data-filled') ? '' : `${Math.round(height)}px`;
  });
}

// Every object, small: group after group, its objects under their category names. The small gallery runs
// through the whole library, so you can go anywhere from here. While searching, only what was found.
//
// Browsing, the groups are written empty and filled a few at a time (2026-12-09). Writing all 1,800 tiles as
// the page opened took its first frames, while the picture was flying: frames of 367, 167 and 117 ms on a
// slower computer (review-2026-12-09.md). So only the groups that show are filled before the move (fillGroup),
// and the rest when the page has landed and the browser has a moment (fillRest), each empty one holding its
// room meanwhile (reserveRoom). Once filled the small gallery is kept, as before.
const smallGrid = objects => `<div class="small-grid">${objects.map(object => {
  const dot = object.started ? '<span class="spec-dot" title="Spec started"></span>' : '';
  return `<button class="small-tile${object === state.object ? ' on' : ''}" data-object="${object.id}" aria-label="${escapeHtml(object.name)}"><span class="small-picture">${dot}<span class="small-caption">${escapeHtml(object.name)}</span></span></button>`;
}).join('')}</div>`;

function smallGalleryHtml() {
  if (!searching()) return groups.map(group => `<section class="small-group" data-group="${group.id}"></section>`).join('');
  const found = matchedObjects();
  return found.length ? `<h3>Found</h3>${smallGrid(found)}` : `<p class="note">Nothing called “${escapeHtml(el.searchInput.value.trim())}” yet.</p>`;
}

// One group's categories and tiles, written into its empty section, and their pictures asked for.
function fillGroup(section) {
  if (section.hasAttribute('data-filled')) return;
  const group = groups.find(each => each.id === section.dataset.group);
  section.innerHTML = group.categories.map(category => `<h3>${escapeHtml(category.name)}</h3>${smallGrid(category.objects)}`).join('');
  section.setAttribute('data-filled', '');
  section.style.height = '';
  pictureTiles(section);
}

// The groups not filled yet, nearest the open one first, a group or a few each time the browser is idle, once
// the opening move is over. They are out of view, so the browser doesn't draw them: filling one is only
// writing it. Stops if the small gallery came to show another list meanwhile.
let smallGalleryTurn = 0;
const whenIdle = work => (window.requestIdleCallback ? requestIdleCallback(work, { timeout: 600 }) : setTimeout(work, 40));
async function fillRest(gallery, from) {
  const mine = smallGalleryTurn;
  await null;      // openFull starts the flight just after drawing the page
  await landing;
  const sections = [...gallery.querySelectorAll('.small-group')], start = sections.indexOf(from);
  const waiting = sections.filter(section => !section.hasAttribute('data-filled'))
    .sort((a, b) => Math.abs(sections.indexOf(a) - start) - Math.abs(sections.indexOf(b) - start));
  const some = idle => {
    if (mine !== smallGalleryTurn) return;
    if (flight) return void landing.then(() => whenIdle(some));   // the page is closing or opening again: after it
    do fillGroup(waiting.shift()); while (waiting.length && idle?.timeRemaining?.() > 6);
    if (waiting.length) whenIdle(some);
  };
  if (waiting.length) whenIdle(some);
}

// ---- The right panel: every group's sections in one stack, Versions and Export folding like the rest, and every
// section folded at first, saying on one line what it holds (the owner's pick of mockups/panel-nav.html,
// 2026-12-08: 1, the versions a strip each). One opened stays open from object to object, as in the peek.

// The panel holds one stack, every section a child of it, so a section moves anywhere in it (the owner's ask,
// 2026-12-08). Each group (Version, Shape, Texture, Export, or an experiment's About) is drawn first in a hidden
// box of its own, by its own code (js/shape.js, js/texture.js...), and its section is then moved into the stack,
// marked with its group, in the order kept (js/sections.js). Shape still finds its controls there (its box's
// "stackedIn"). The boxes come before the stack, so while a group draws again, its new parts are the ones found
// first on the page.
//
// The sections arrive together (the owner's report, 2026-12-09: some were there first and others came in after).
// Shape and Texture wait a moment for their facts, so nothing goes into the stack until every group is drawn:
// then all of them go in at once, in one frame, and the sections of an object that has others (an experiment's
// model has only About and Export) leave in that same frame. Until then the panel shows what it showed.

let panelReady = Promise.resolve();   // settles when the panel last asked for is all in its stack
let panelTurn = 0;

// Lays out the boxes and the stack, then fills them. Another object, or the page opening, starts at the top; the
// same object again keeps the panel where it was scrolled.
function renderPanel(opening) {
  const body = part('tab-body');
  if (!body || !state.object) return;
  const object = state.object, keys = groupsOf(object);
  if (!stackOf()) body.innerHTML = '<div class="panel-stack"></div>';
  const stack = stackOf();
  body.querySelectorAll(':scope > .panel-group').forEach(box => { if (!keys.includes(box.dataset.group)) box.remove(); });
  for (const key of keys) {
    if (groupBox(key)) continue;
    const box = document.createElement('div');
    box.className = 'panel-group';
    box.dataset.group = key;
    box.hidden = true;
    box.stackedIn = stack;
    stack.before(box);
  }
  const another = opening || panelFor !== object;
  panelFor = object;
  stack.inert = another;   // the last object's controls, for the moment they are still shown
  const mine = ++panelTurn;
  panelReady = fillGroups(keys, () => {
    if (mine !== panelTurn) return;
    body.className = 'tab-body' + (specOf(object).isTemplate ? ' is-template' : '');
    stack.querySelectorAll(':scope > [data-group]').forEach(item => { if (!keys.includes(item.dataset.group)) item.remove(); });
    stack.inert = false;
    if (another) body.scrollTop = 0;
  });
}

const groupBox = key => page.querySelector(`.panel-group[data-group="${key}"]`);
const stackOf = () => page.querySelector('.panel-stack');

// Draws these groups, each in its box, and once all are drawn moves them into the stack together. "first" runs
// just before they go in. Settles when they are in, or when the object changed meanwhile and they were dropped.
function fillGroups(keys, first) {
  const object = state.object;
  return Promise.all(keys.map(drawGroup)).catch(() => {}).then(() => {
    if (state.object !== object || !state.fullOpen) return;
    first?.();
    keys.forEach(stackGroup);
  });
}

// One group's section, drawn into its box. Shape and Texture may wait a moment for their facts.
function drawGroup(key) {
  const box = groupBox(key);
  if (!box) return null;
  const object = state.object, spec = specOf(object);
  if (key === 'versions') {
    box.innerHTML = foldHtml('versions', 'Version', versionsHtml(spec));
    pictureTiles(box);
    return fillState(box);
  }
  if (key === 'about') {
    box.innerHTML = foldHtml('about', 'About', aboutHtml(object));
    fillNotes(object, box);
  } else if (key === 'export') {
    const contents = exportHtml(object, spec);
    box.innerHTML = foldHtml('export', 'Export', contents);
    box.firstElementChild.drawnFrom = contents;
  } else if (key === 'shape') {
    return fillShape(box);
  } else if (key === 'texture') {
    return fillTexture(box);
  }
  return null;
}

// Moves a group's newly drawn section into the stack, in place of its old one: folded unless opened before, after
// the groups that come before it, then every section put in the order kept.
function stackGroup(key) {
  const box = groupBox(key), stack = stackOf();
  if (!box?.firstElementChild || !stack) return;   // a drawing overtaken by a later one leaves its box empty
  if (key === 'export') {
    // Asked for after every change to the shape or the colors. Once in the stack it stays there, and only its
    // contents change, when what they say has changed: nothing in the panel is taken out and put back
    const there = stack.querySelector(':scope > [data-section="export"]'), drawn = box.firstElementChild;
    if (there) {
      if (there.drawnFrom !== drawn.drawnFrom) {
        there.querySelector('.fold-content').replaceChildren(...drawn.querySelector('.fold-content').childNodes);
        there.drawnFrom = drawn.drawnFrom;
      }
      box.replaceChildren();
      return;
    }
  }
  foldUntouched(box);
  stack.querySelectorAll(`:scope > [data-group="${key}"]`).forEach(item => item.remove());
  const items = [...box.children];
  items.forEach(item => { item.dataset.group = key; });
  const keys = groupsOf(state.object);
  const before = [...stack.children].filter(item => keys.indexOf(item.dataset.group) < keys.indexOf(key)).at(-1);
  if (before) before.after(...items);
  else stack.prepend(...items);
  box.replaceChildren();
  if (key === 'shape') {   // a part picked on the model fades the other controls: the stack carries that now
    stack.classList.toggle('focused', box.classList.contains('focused'));
    box.classList.remove('focused');
  }
  orderSections(stack);
}

// A version was picked: each tile shows the open version with one choice changed, and Shape, Texture and
// Export follow it.
export function versionPicked() {
  if (!state.fullOpen) return;
  showFullPicture();
  const versions = stackOf()?.querySelector('[data-section="versions"]');
  if (versions) {
    pictureTiles(versions);
    fillState(versions);   // a variant has its own states
  }
  fillGroups(['shape', 'texture', 'export']);
}


// ---- Shape: built from the spec's facts, in js/shape.js. A slider's drag changes the panel in place and
// builds the model again, at most once a frame.

page.addEventListener('input', onShapeInput);

let redrawing = false;
document.addEventListener('shape-changed', ({ detail }) => {
  if (!state.fullOpen) return;
  if (detail.version) {
    // A preset was chosen, or the sizes went back to standard: the picture and the panel
    versionPicked();
    return;
  }
  if (redrawing) return;
  redrawing = true;
  requestAnimationFrame(() => {
    redrawing = false;
    showFullPicture();
    fillGroups(['export']);   // its model's line counts the sizes changed
  });
});


// ---- Export: a row for each thing to take (the owner's pick of mockups/export-tab.html, 2026-12-08: B, the
// downloads first, the preview a row that opens downward, no link to edit the spec). The model, as one .glb
// file with its setting inside (js/export.js, the same as the picture's export icon); the spec file; the spec,
// copied for an AI; and the spec as text. Each row says in one line what it gives.

// What an experiment's export is, by level (js/export.js)
const EXPERIMENT_EXPORT = {
  bare: 'Built here from the builder\'s code, as the picture shows it: its parts, materials and texture. Inside, which model it is; nothing here can be changed.',
  card: 'The experiment\'s own file, as it was made: its parts, material and texture. It has no setting to put inside, since nothing here can be changed.',
  pack: 'The owner\'s own file, as it was made, at the look chosen: its parts, materials and textures. CC0, like the rest of the library.',
  full: 'The probe\'s model, built here as the library\'s own are, at the variant and state the experiment used, whole. Inside, which model it is.',
  cup: 'Built here from the experiment\'s generator at the rung Shape is on: its two parts, one material and its three textures. Inside, which rung it is.',
};
const MODEL_TITLE = 'The model as the picture shows it, with its parts, materials and textures, and the setting it was made at inside, so it can be opened again at that setting';

const ICON = {
  down: '<svg class="export-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/></svg>',
  copy: '<svg class="export-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/></svg>',
  open: '<svg class="export-icon export-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg>',
};

// One row: its name, a line on what it gives, and its icon at the right, where "Saved" or "Copied" shows a moment
const exportRow = (name, line, act, icon, { off = false, title = '', extra = '' } = {}) =>
  `<button class="export-row" ${act}${off ? ' disabled' : ''}${title ? ` title="${escapeHtml(title)}"` : ''}${extra}>
    <span class="export-row-name">${name}</span><span class="export-row-line">${line}</span>${ICON[icon]}<span class="export-row-state" hidden></span>
  </button>`;

export function exportHtml(object, spec) {
  const file = escapeHtml(exportName(object));
  if (spec.modelOnly) {
    return `<div class="export"><div class="export-rows">${exportRow('Model', file, 'data-export-model', 'down')}</div>
      <p class="note export-note">${EXPERIMENT_EXPORT[object.experiment.level] || ''}</p></div>`;
  }
  const changed = changedCount(object);
  const holds = `${versionText(spec).toLowerCase().replaceAll(' · ', ', ')} · ${changed ? `${changed} size${changed > 1 ? 's' : ''} changed` : 'standard sizes'}`;
  const off = !!spec.isTemplate;
  const specLine = off ? 'No spec yet' : 'With this version on top';
  return `<div class="export"><div class="export-rows">
    ${exportRow('Model', `${file} · ${escapeHtml(holds)}`, 'data-export-model', 'down', { off, title: MODEL_TITLE })}
    ${exportRow('Spec file', `${escapeHtml(object.id)}.md · ${specLine.toLowerCase()}`, 'data-download-spec', 'down', { off })}
    ${exportRow('Spec for AI', off ? specLine : 'Copies the spec, with this version on top', 'data-copy-spec', 'copy', { off })}
    ${exportRow('Preview spec', off ? 'The template every spec follows' : 'The spec as it is copied', 'data-preview-spec', 'open', { extra: ` aria-expanded="${previewOpen}"` })}
    <div class="export-preview"${previewOpen ? '' : ' hidden'}><pre>${escapeHtml(specMarkdown(object, spec))}</pre></div>
  </div></div>`;
}

// Copies text, falling back to the older way where the clipboard is not allowed.
function copyText(text) {
  const olderWay = () => {
    const box = document.createElement('textarea');
    box.value = text;
    box.style.cssText = 'position:fixed;opacity:0';
    document.body.append(box);
    box.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch (e) {}
    box.remove();
    return copied;
  };
  return navigator.clipboard ? navigator.clipboard.writeText(text).then(() => true, olderWay) : Promise.resolve(olderWay());
}

function downloadSpec(object) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([specMarkdown(object, specOf(object))], { type: 'text/markdown' }));
  link.download = object.id + '.md';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}


// ---- Clicks and hovers

page.addEventListener('click', e => {
  if (onObjectClick(e)) return;
  const on = selector => e.target.closest(selector);
  const object = state.object;

  const smallTile = on('.small-tile');
  if (smallTile) {
    const other = objectById(smallTile.dataset.object);
    if (other !== object) openObject(other, tileFor(other));
    return;
  }
  if (onShapeClick(e) || onTextureClick(e)) return;
  onExportClick(e);
});

// For a moment an Export row says how it went, in place of its icon
function rowSays(row, text, ms) {
  const says = row.querySelector('.export-row-state');
  if (!says) return;
  says.textContent = text;
  says.hidden = false;
  row.classList.add('saying');
  clearTimeout(row.sayTimer);
  row.sayTimer = setTimeout(() => { says.hidden = true; row.classList.remove('saying'); }, ms);
}

// A click in Export, here or in the peek: the model, the spec file, the spec for an AI, or the preview.
// "redraw" draws Export again. True if it was one.
export function onExportClick(e, redraw) {
  const on = selector => e.target.closest(selector);
  const object = state.object;
  const exportRowHit = on('[data-export-model]');
  if (exportRowHit) {
    exportModel().then(({ name, problem }) => {
      rowSays(exportRowHit, problem || 'Saved', 1600);
      if (name) exportRowHit.title = name;
    });
    return true;
  }
  const downloadRow = on('[data-download-spec]');
  if (downloadRow) {
    downloadSpec(object);
    rowSays(downloadRow, 'Saved', 1400);
    return true;
  }
  const copyRow = on('[data-copy-spec]');
  if (copyRow) {
    copyText(specMarkdown(object, specOf(object))).then(copied => rowSays(copyRow, copied ? 'Copied' : 'Copy failed', 1400));
    return true;
  }
  const previewRow = on('[data-preview-spec]');
  if (previewRow) {
    previewOpen = !previewOpen;
    previewRow.setAttribute('aria-expanded', previewOpen);
    const box = previewRow.parentElement.querySelector('.export-preview');
    if (box) box.hidden = !previewOpen;
    return true;
  }
  return false;
}
