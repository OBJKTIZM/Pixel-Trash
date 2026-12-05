// The looping list of groups: large words on the left that glide when you scroll, drag or flick them.
// The word on the line, high in the column, is the chosen group. At rest only that word shows; the rest
// fade in while the mouse is over the list, or while you drag or use the keys. A fresh page starts with
// the whole list showing.
import { groups } from './catalog.js';
import { state, list, el } from './state.js';
import { mod, mix, ease, approach } from './util.js';
import { chooseGroup } from './gallery.js';
import { back } from './route.js';

const reel = el.groupList;
const slots = [];        // the word elements, reused as the list turns: {el, label, group, selected}
let line = 0;            // how far down the column the chosen word sits
let height = 0;          // the column's height
let chosenRow = -1;      // the group on the line when the list was last drawn
let curtainWake = -1;    // the wake value the curtain was last drawn for

function addSlot() {
  const word = document.createElement('div');
  word.className = 'group-word';
  word.setAttribute('role', 'option');
  word.innerHTML = '<span></span>';
  reel.appendChild(word);
  const slot = { el: word, label: word.firstChild, group: -1, selected: false };
  slots.push(slot);
  return slot;
}

// The list is as wide as its longest group name, so the gallery sits right beside it. The category links
// under the word must fit on one line too.
function fitWidth() {
  const probe = document.createElement('div');
  probe.className = 'group-word';
  probe.style.cssText = 'visibility:hidden;width:max-content;right:auto';
  probe.innerHTML = '<span></span>';
  reel.appendChild(probe);
  let widestWord = 0;
  for (const group of groups) {
    probe.firstChild.textContent = group.name;
    widestWord = Math.max(widestWord, probe.firstChild.getBoundingClientRect().width);
  }
  const edge = parseFloat(getComputedStyle(probe).paddingLeft);
  probe.remove();

  const link = document.createElement('button');
  link.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap';
  el.categoryLinks.appendChild(link);
  let widestLink = 0;
  for (const group of groups) {
    for (const category of group.categories) {
      link.textContent = category.name;
      widestLink = Math.max(widestLink, link.getBoundingClientRect().width);
    }
  }
  link.remove();
  const indent = parseFloat(getComputedStyle(el.categoryLinks).paddingLeft);

  el.app.style.setProperty('--sidebar-width', Math.ceil(Math.max(edge + widestWord + 20, indent + widestLink + 20)) + 'px');
}

// Measures the list: its width, the row height and the line. The words grow with the window, so this runs
// again whenever the window changes.
function layout() {
  fitWidth();
  const first = slots[0] || addSlot();
  const wordSize = parseFloat(getComputedStyle(first.el).fontSize);
  list.rowHeight = Math.round(wordSize * 1.22);

  // The line sits high, so the word never moves at rest, and below the search, which sits over the top of the list.
  height = reel.clientHeight;
  const searchHeight = el.search.offsetHeight;
  line = Math.round(searchHeight + (height - searchHeight) * .16);

  // The links start under the word: clear of its descenders, and more than the space between the links, so they read as its list.
  el.categoryLinks.style.top = (reel.offsetTop + line + list.rowHeight + Math.round(wordSize * .4)) + 'px';

  const needed = Math.ceil(height / list.rowHeight) + 3;
  while (slots.length < needed) addSlot();
  for (const slot of slots) {
    slot.el.style.height = list.rowHeight + 'px';
    slot.group = -1;
  }
  curtainWake = -1;
}

// Re-measure after the window changed, keeping the same group on the line, counted in rows.
export function relayoutList() {
  const row = Math.round(list.target / list.rowHeight);
  layout();
  list.position = list.target = row * list.rowHeight;
  drawList();
}

// Measure and draw afresh with a group on the line, as when a search closes.
export function resetList(group) {
  chosenRow = -1;
  list.following = false;
  layout();
  list.position = list.target = rowNear(group) * list.rowHeight;
  drawList();
}

export function drawList() {
  const { position, rowHeight } = list;
  const firstRow = Math.floor((position - line) / rowHeight) - 1;
  slots.forEach((slot, k) => {
    const row = firstRow + k;
    const group = mod(row, groups.length);
    const y = line + row * rowHeight - position;
    const distance = Math.abs(row * rowHeight - position) / rowHeight;   // in rows, from the line
    if (slot.group !== group) {
      slot.group = group;
      slot.label.textContent = groups[group].name;
    }
    slot.el.style.transform = `translate3d(0,${y.toFixed(2)}px,0)`;
    // Awake, words fade gently with distance; at rest, only the word on the line stays. Blend between the two.
    const awake = Math.max(.14, 1 - distance * .3);
    const atRest = Math.max(0, 1 - distance * 1.6);
    slot.el.style.opacity = (atRest + (awake - atRest) * ease(list.wake)).toFixed(3);
    const selected = distance < .5;
    if (slot.selected !== selected) {
      slot.selected = selected;
      slot.el.setAttribute('aria-selected', selected);
    }
  });
  drawCurtain();

  const row = mod(Math.round(position / rowHeight), groups.length);
  if (row !== chosenRow) {
    chosenRow = row;
    chooseGroup(groups[row]);
  }
}

// The curtain: a mask whose top and bottom edges close in on the chosen word at rest, and open out to
// soft fades at the top and bottom of the column when the list wakes.
function drawCurtain() {
  if (curtainWake === list.wake) return;
  curtainWake = list.wake;
  const rowHeight = list.rowHeight;
  const open = ease(list.wake);
  const pad = rowHeight * .06;
  const soft = mix(rowHeight * .45, height * .2, open);
  // Fully visible between these two...
  const clearTop = mix(line + pad, Math.min(height * .24, line * .8), open);
  const clearBottom = mix(line + rowHeight - pad, Math.max(height * .68, line + rowHeight * 3), open);
  // ...and fully hidden outside these two.
  const hiddenTop = Math.max(-1, clearTop - soft);
  const hiddenBottom = clearBottom + mix(rowHeight * .45, height * .3, open);
  const mask = `linear-gradient(180deg,transparent ${hiddenTop.toFixed(1)}px,#000 ${clearTop.toFixed(1)}px,#000 ${clearBottom.toFixed(1)}px,transparent ${hiddenBottom.toFixed(1)}px)`;
  reel.style.webkitMaskImage = mask;
  reel.style.maskImage = mask;
}

// One frame of the list's motion: gliding to its target, and waking or going to rest.
export function tickList(dt) {
  let moved = false;
  if (!list.dragging && list.position !== list.target) {
    list.position = approach(list.position, list.target, dt, 11, .1);
    moved = true;
  }
  if (list.wake !== list.wakeTo) {
    list.wake = approach(list.wake, list.wakeTo, dt, list.wakeTo ? 7 : 9, .002);   // opens briskly, closes a little quicker
    moved = true;
  }
  if (moved) drawList();
}

// The row nearest the list's position that holds a group (the list loops, so a group is on many rows).
function rowNear(group) {
  const count = groups.length;
  const now = Math.round(list.target / list.rowHeight);
  let away = groups.indexOf(group) - mod(now, count);
  if (away > count / 2) away -= count;
  if (away < -count / 2) away += count;
  return now + away;
}

// Glide to a group by the shortest way round.
export function goToGroup(group, instant) {
  if (!groups.includes(group)) return;
  list.target = rowNear(group) * list.rowHeight;
  if (instant) {
    list.position = list.target;
    drawList();
  }
}

// Move the list by whole rows, as the arrow keys do.
export function stepList(rows) {
  list.following = false;
  wakeFor(1200);
  list.target = Math.round(list.target / list.rowHeight) * list.rowHeight + rows * list.rowHeight;
}

const snap = () => { list.target = Math.round(list.target / list.rowHeight) * list.rowHeight; };


// ---- Waking the list: the mouse over it, a drag, or the keys (for a moment).

let sleepTimer = 0, hoverTimer = 0;
let atSearch = false;   // the list went to rest because the pointer went up to where the search sits

function wake(on) {
  clearTimeout(sleepTimer);
  list.wakeTo = on ? 1 : 0;
}

function wakeFor(ms) {
  wake(true);
  sleepTimer = setTimeout(() => { if (!reel.matches(':hover') && !list.dragging) wake(false); }, ms);
}

// A fresh page starts with the whole list showing, so the first thing you see is every group. It goes to
// rest as it always does (the mouse leaving it, a click on a word), or once you use the gallery or type.
export function startAwake() {
  list.wake = list.wakeTo = 1;
  if (slots.length) drawList();
}

function restUnlessOver() {
  if (list.wakeTo && !list.dragging && !reel.matches(':hover')) wake(false);
}
el.gallery.addEventListener('wheel', restUnlessOver, { passive: true });
el.gallery.addEventListener('pointerdown', restUnlessOver);
el.searchInput.addEventListener('input', restUnlessOver);

reel.addEventListener('pointerenter', e => {
  if (e.pointerType === 'touch') return;
  clearTimeout(hoverTimer);
  hoverTimer = setTimeout(() => wake(true), list.wake > .5 ? 0 : 140);
});

reel.addEventListener('pointerleave', e => {
  clearTimeout(hoverTimer);
  if (e.pointerType !== 'touch' && !list.dragging && list.wakeTo) wakeFor(100);
});


// ---- Scrolling, dragging and flicking

let snapTimer = 0;

// Scrolling opens the list again after a click closed it; it stays open while the mouse is over it.
export function onListWheel(e) {
  e.preventDefault();
  list.following = false;
  wakeFor(900);
  const delta = e.deltaMode === 1 ? e.deltaY * list.rowHeight / 2 : e.deltaMode === 2 ? e.deltaY * reel.clientHeight : e.deltaY;
  list.target += delta;
  clearTimeout(snapTimer);
  snapTimer = setTimeout(snap, 130);
}
reel.addEventListener('wheel', onListWheel, { passive: false });

let dragFromY = 0, dragFromPosition = 0, dragDistance = 0;
let trail = [];   // the pointer's last few places and times, to tell a flick's speed

reel.addEventListener('pointerdown', e => {
  if (e.button) return;
  wake(true);
  list.following = false;
  list.dragging = true;
  dragDistance = 0;
  dragFromY = e.clientY;
  dragFromPosition = list.position;
  trail = [[e.timeStamp, e.clientY]];
  reel.setPointerCapture(e.pointerId);
  reel.classList.add('dragging');
});

reel.addEventListener('pointermove', e => {
  if (!list.dragging) {
    // The list is up, but the pointer has gone to where the search sits, or the settings in the bottom
    // corner: the list goes to rest and they come back. Moving back onto the list wakes it again.
    if (e.pointerType === 'touch') return;
    const overSearch = e.clientY < el.search.getBoundingClientRect().bottom || e.clientY > el.pageSettings.getBoundingClientRect().top;
    if (overSearch && list.wakeTo) {
      clearTimeout(hoverTimer);
      wake(false);
      atSearch = true;
    } else if (!overSearch && atSearch) {
      atSearch = false;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => wake(true), 140);
    }
    return;
  }
  const dy = e.clientY - dragFromY;
  dragDistance = Math.max(dragDistance, Math.abs(dy));
  list.position = list.target = dragFromPosition - dy;
  trail.push([e.timeStamp, e.clientY]);
  if (trail.length > 6) trail.shift();
  drawList();
});

function release(e) {
  if (!list.dragging) return;
  list.dragging = false;
  reel.classList.remove('dragging');

  if (dragDistance < 5) {
    // A click: bring that word to the line, and close an open object.
    if (state.object) back();
    const y = e.clientY - reel.getBoundingClientRect().top;
    list.target = Math.round((y - line + list.position - list.rowHeight / 2) / list.rowHeight) * list.rowHeight;
    reel.focus({ preventScroll: true });
    wake(false);   // the list closes in on the chosen word, as when the mouse leaves; it opens again on the next hover or scroll
    return;
  }

  // A flick: carry on in the same direction, then settle on a word.
  const [firstTime, firstY] = trail[0], [lastTime, lastY] = trail[trail.length - 1];
  const speed = e.timeStamp - lastTime > 80 ? 0 : (lastY - firstY) / Math.max(8, lastTime - firstTime);   // px per ms; none if the finger rested
  list.target = list.position - speed * 340;
  snap();
  if (!reel.matches(':hover') || e.pointerType === 'touch') wakeFor(900);
}
reel.addEventListener('pointerup', release);
reel.addEventListener('pointercancel', release);
