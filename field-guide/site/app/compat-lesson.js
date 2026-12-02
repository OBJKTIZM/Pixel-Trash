/* make(): builds an element. Shared by the frame, the tools and the demos' shared code. Named after the first version's lesson.js, which it replaced. */
export function make(tag, props = {}, ...children) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children);
  return el;
}
