// The chosen group's categories, as links under its word, with a line beside them that fills as the
// gallery scrolls through the group. They come in as the rest of the list fades out, and travel with the
// words when the group changes.
//
// The link of the category in view is a little bigger and lit, like a lens on the list. One link at a time:
// in the last part of a category it hands over to the next one, which grows as the old one shrinks. The words
// really change size, so they stay sharp and make room, and the line beside them follows.
// (Tried 2026-12-04 and dropped: scaling the words in place, which read as a glitch since nothing made
// room; and a smooth lens over several words, which left two half-big words between categories.)
import { state, list, el, searching } from './state.js';
import { escapeHtml } from './catalog.js';
import { clamp, ease, approach } from './util.js';
import { browse, isBrowsing, watchGallery, glideToCategory } from './gallery.js';
import { onListWheel } from './group-list.js';
import { shownCategories } from './filters.js';

const links = el.categoryLinks;
const buttons = () => [...links.querySelectorAll('button')];

let linksFor = null;    // the group the links are showing
let swapping = false;   // one group's links are leaving so the next group's can come in
let direction = 1;      // which way the list last moved
let shown = 0;          // 0 to 1: how far the links have come in
let shift = 0;          // how far they are from their place, in px, while swapping
let point = 0;          // where the gallery is in the group, in links: 1.5 is halfway through the second category
let pointShown = 0;     // the same, eased, so the wheel's steps glide
let drawn = null;       // the point the links were last drawn for

const BASE_SIZE = 18;   // a link's size, as in app.css
const GROW = 3;         // how much bigger the one in view is, in px
const HAND_OVER = .7;   // how far through a category the next link starts to take over

// Put in the chosen group's links. Done only once the old ones have faded out.
function fill() {
  el.categoryLinksList.innerHTML = shownCategories(state.group).map(category => `<button data-category="${category.id}">${escapeHtml(category.name)}</button>`).join('');
  linksFor = state.group;
  browse.marked = null;
  links.style.removeProperty('--line-top');
  links.style.removeProperty('--progress');
  drawn = null;
  pointShown = point = 0;
  watchGallery();
  pointShown = point;   // a new group's links start where the gallery is, without gliding there
}

// Fill the links at once, without waiting for a fade, as when a search closes.
export function showLinksNow() {
  if (state.group && isBrowsing()) fill();
}

// The view is being built again: the links belong to no group until they are filled.
export function forgetLinks(empty) {
  if (empty) el.categoryLinksList.innerHTML = '';
  linksFor = null;
  swapping = false;
}

// Mark the link of the category in view.
export function markLink(categoryId) {
  buttons().forEach(button => button.classList.toggle('on', button.dataset.category === categoryId));
}

// How far the gallery has scrolled through the group, in links. Drawn on the next frame.
// "section" is the category at the top of the gallery, and y is where the gallery is scrolled to.
export function showProgress(section, y) {
  const all = buttons();
  const sections = browse.sections;
  const i = sections.indexOf(section);
  if (!section || !all[i] || !browse.block) return;
  if (linksFor?.id !== browse.block.dataset.group) return;   // the links are for another group, for a moment, while the gallery catches up

  // A category is done when the next one's heading reaches the top; the last one, when the next group's does.
  const nextSection = sections[i + 1], nextBlock = browse.block.nextElementSibling;
  const end = nextSection ? nextSection.offsetTop
    : nextBlock ? nextBlock.offsetTop
    : section.offsetTop + section.offsetHeight;
  point = i + clamp((y - section.offsetTop) / Math.max(1, end - section.offsetTop));
}

// Sizes the links for the point, then puts the line beside them where they now are: its ends at the first
// and last link, and its mark from the middle of the link in view toward the next one's.
function drawLinks() {
  const all = buttons();
  if (!all.length) return;
  const i = clamp(Math.floor(pointShown), 0, all.length - 1), part = pointShown - i;
  const over = all[i + 1] ? ease(clamp((part - HAND_OVER) / (1 - HAND_OVER))) : 0;   // the last link keeps it
  all.forEach((button, k) => {
    const near = k === i ? 1 - over : k === i + 1 ? over : 0;
    button.style.fontSize = (BASE_SIZE + GROW * near).toFixed(2) + 'px';
    button.style.setProperty('--near', near.toFixed(3));
  });

  const middle = button => button.offsetTop + button.offsetHeight / 2;
  const first = all[0], last = all[all.length - 1];
  const from = middle(all[i]);
  const to = all[i + 1] ? middle(all[i + 1]) : all[i].offsetTop + all[i].offsetHeight - 6;
  links.style.setProperty('--line-top', (first.offsetTop + 9) + 'px');
  links.style.setProperty('--line-bottom', (last.offsetTop + last.offsetHeight - 9) + 'px');
  links.style.setProperty('--progress', (from + (to - from) * part) + 'px');
}

// One frame: the links come in with the curtain, as the rest of the list fades out, once the word is nearly
// on the line. A new group's links are put in only once the old ones have gone. They travel with the words:
// out the way the old word goes, and in from where the new one comes, while it is still arriving.
export function tickLinks(dt) {
  const group = state.group;
  if (list.target !== list.position) direction = Math.sign(list.target - list.position);
  if (linksFor && linksFor !== group) swapping = true;
  if (group && !searching() && linksFor !== group && shown < .03 && isBrowsing()) fill();

  const settled = Math.abs(list.target - list.position) < list.rowHeight * (swapping ? .45 : .08);
  const ready = !searching() && !!group && list.wakeTo === 0 && !list.dragging && linksFor === group && settled;
  const goal = ready ? clamp(1 - list.wake * 1.4) : 0;
  if (shown !== goal) {
    shown = approach(shown, goal, dt, goal > shown ? (swapping ? 16 : 10) : 24, .004);
    links.style.setProperty('--shown', ease(shown).toFixed(3));
  }
  if (swapping && linksFor === group && shown === 1) swapping = false;

  const newShift = swapping ? (linksFor === group ? 1 : -1) * direction * (1 - ease(shown)) * list.rowHeight * .4 : 0;
  if (newShift !== shift) {
    shift = newShift;
    links.style.setProperty('--shift', shift.toFixed(1) + 'px');
  }
  if (links.classList.contains('on') !== shown > .5) links.classList.toggle('on', shown > .5);   // clickable once mostly in

  pointShown = approach(pointShown, point, dt, 14, .0005);
  if (pointShown !== drawn && linksFor) {
    drawn = pointShown;
    drawLinks();
  }
}

links.addEventListener('click', e => {
  const button = e.target.closest('[data-category]');
  if (button) glideToCategory(button.dataset.category);
});

// The links sit over the list: scrolling on them turns it too.
links.addEventListener('wheel', onListWheel, { passive: false });
