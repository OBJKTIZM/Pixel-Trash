// Small helpers used across the browser.

export const mod = (a, b) => ((a % b) + b) % b;
export const clamp = (x, low = 0, high = 1) => Math.max(low, Math.min(high, x));
export const mix = (a, b, t) => a + (b - a) * t;

// Smootherstep: from 0 to 1 with no jolt at either end.
export const ease = x => x * x * x * (x * (x * 6 - 15) + 10);

export const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)');

// How a scroll should move: gliding, or at once for people who asked for less motion.
export const glide = () => (reducedMotion.matches ? 'auto' : 'smooth');

// One frame's step of a value easing toward a goal. The same at any frame rate; lands exactly once it is near.
export function approach(value, goal, dt, rate, near) {
  value += (goal - value) * (reducedMotion.matches ? 1 : 1 - Math.exp(-dt * rate));
  return Math.abs(goal - value) < near ? goal : value;
}

// How the peek slides, and the gallery's tiles with it. The same as the peek's own slide in app.css.
export const SLIDE = { duration: 380, easing: 'cubic-bezier(.2, .7, .2, 1)' };
