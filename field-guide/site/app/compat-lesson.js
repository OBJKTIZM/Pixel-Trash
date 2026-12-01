/* Demos not converted yet import this as ../lesson.js. It hands the demo to the frame, and its card picture to make-pictures. */
export function make(tag, props = {}, ...children) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children);
  return el;
}
export const caught = {};
export function mountCard(stage, picture, lesson) { caught.lesson = lesson; caught.picture = picture; }
export function openLesson(lesson) { caught.lesson = lesson; }
