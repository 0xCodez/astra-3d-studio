/** Two physical pendulums in SI units. Both angles are absolute, right-positive. */
export const STEP = 1 / 480;
export const MAX_FRAME = 0.1;
export const TIMELINE = Object.freeze({ fullPull: 0.18, release: 0.31, flick: 0.055, captureLimit: 60 });
export const RIG = Object.freeze({
  gravity: 9.81,
  shellMass: 2.8, shellCentre: 0.136, shellInertia: 0.068,
  clapperMass: 0.164, clapperCentre: 0.129, clapperInertia: 0.00293,
  hinge: 0.062, length: 0.144, ball: 0.015,
  wallY: 0.148, wallR: 0.070, slope: 2 / 3,
  crank: 0.164, travel: 0.105, limit: 0.765, cord: 0.114,
  bearingDrag: 0.095, hingeDrag: 0.0029, restitution: 0.38,
});
const p = RIG;
const MAX_CONTACT_ITERATIONS = 24;
const { cos, sin, abs, sign } = Math;
const A = p.shellInertia + p.clapperMass * p.hinge ** 2;
const B = p.clapperInertia;
const C = p.clapperMass * p.hinge * p.clapperCentre;
const G = p.gravity * (p.shellMass * p.shellCentre + p.clapperMass * p.hinge);
const H = p.gravity * p.clapperMass * p.clapperCentre;
const normal = Math.hypot(1, p.slope);
// First tangency of the clapper sphere to the straight section of the inner flare.
const offset = p.wallR + p.slope * (p.hinge - p.wallY) - p.ball * normal;
export const CONTACT = Math.atan(p.slope) + Math.asin(offset / (p.length * normal));
const lever = p.length * cos(CONTACT - Math.atan(p.slope));
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

export function createBell() {
  return {
    step: 0, remainder: 0, theta: 0, phi: 0, omega: 0, nu: 0,
    cord: 0, cordRate: 0, strikes: 0, last: null,
  };
}

export function energy({ theta, phi, omega, nu }) {
  return (A * omega ** 2 + B * nu ** 2) / 2 + C * cos(theta - phi) * omega * nu
    + G * (1 - cos(theta)) + H * (1 - cos(phi));
}

// Project penetration and solve the normal impulse with the inverse mass matrix.
// J = [1, 0] at the padded yoke stop, J = [-1, 1] at the clapper.
function impact(s, shell, restitution) {
  const angle = shell ? s.theta : s.phi - s.theta;
  const excess = abs(angle) - (shell ? p.limit : CONTACT);
  const coupling = C * cos(s.theta - s.phi);
  const a = shell ? 1 : -1, b = shell ? 0 : 1;
  const x = B * a - coupling * b, y = A * b - coupling * a;
  const inverse = 1 / (a * x + b * y);
  const side = sign(angle);
  const correction = side * (excess + 1e-12) * inverse;
  s.theta -= x * correction;
  s.phi -= y * correction;
  const speed = side * (a * s.omega + b * s.nu);
  if (speed <= 0) return;
  const impulse = side * speed * (1 + (shell ? 0.04 : restitution)) * inverse;
  s.omega -= x * impulse;
  s.nu -= y * impulse;
  // Ignore resting chatter in the audio, but resolve even inaudible contacts.
  if (!shell && speed * lever > 0.06) {
    s.last = { time: s.step * STEP, side, speed: speed * lever };
    s.strikes++;
  }
}

function free(s, dt, pull, drag) {
  let u = s.omega, v = s.nu;
  // Implicit midpoint, fixed-point iteration. Use a fixed count for reproducible replays.
  for (let i = 0; i < 4; i++) {
    const theta = s.theta + dt * u / 2, phi = s.phi + dt * v / 2;
    const coupling = C * cos(theta - phi), curvature = C * sin(theta - phi);
    const hinge = drag * p.hingeDrag * (u - v);
    const extension = p.travel * clamp(pull, 0, 1) + p.crank * sin(theta);
    const arm = p.crank * cos(theta);
    // A slack cord cannot push. Limit the virtual hand to 48 newtons.
    const hand = pull > 0 ? arm * clamp(1280 * extension + 76 * arm * u, 0, 48) : 0;
    const f = -G * sin(theta) - curvature * v * v - drag * p.bearingDrag * u - hinge - hand;
    const g = -H * sin(phi) + curvature * u * u + hinge;
    const half = 0.5 * dt / (A * B - coupling * coupling);
    u = s.omega + half * (B * f - coupling * g);
    v = s.nu + half * (A * g - coupling * f);
  }
  s.theta += dt * u;
  s.phi += dt * v;
  s.omega = 2 * u - s.omega;
  s.nu = 2 * v - s.nu;
}

function crossing(from, to, limit) {
  return abs(to) > limit ? clamp((sign(to) * limit - from) / (to - from), 0, 1) : 1;
}

function integrate(s, pull, { drag = 1, restitution = p.restitution }) {
  const { theta, phi, omega, nu } = s;
  const startX = -p.crank * sin(theta) * omega;
  s.step++;
  free(s, STEP, pull, drag);

  // Split the step at the first crossing, then finish with the reflected velocities.
  const stop = crossing(theta, s.theta, p.limit);
  const wall = crossing(phi - theta, s.phi - s.theta, CONTACT);
  const phase = Math.min(stop, wall);
  if (phase < 1) {
    Object.assign(s, { theta, phi, omega, nu });
    free(s, STEP * phase, pull, drag);
    impact(s, stop < wall, restitution);
    free(s, STEP * (1 - phase), pull, drag);
    // A held pull can press continuously against a stop, or both stops can engage.
    for (let i = 0; i < MAX_CONTACT_ITERATIONS; i++) {
      if (abs(s.theta) > p.limit) impact(s, true, restitution);
      else if (abs(s.phi - s.theta) > CONTACT) impact(s, false, restitution);
      else break;
    }
  }
  // Lightweight hanging grip, driven by the lateral velocity change of its pin.
  const deltaX = -p.crank * sin(s.theta) * s.omega - startX;
  s.cordRate -= (deltaX * cos(s.cord) + STEP * p.gravity * sin(s.cord)) / p.cord;
  s.cordRate *= Math.exp(-STEP * (pull > 0 ? 28 : 8));
  s.cord += STEP * s.cordRate;
}

/** A pull is a fraction of the cord travel or a function of simulation seconds. */
export function advance(s, dt, pull = 0, options = {}) {
  if (!Number.isFinite(dt) || dt <= 0) return s;
  s.remainder += Math.min(MAX_FRAME, dt);
  while (s.remainder >= STEP - 1e-12) {
    const previous = s.last;
    integrate(s, typeof pull === 'function' ? pull(s.step * STEP) : pull, options);
    if (previous !== s.last) options.onStrike?.(s.last);
    s.remainder -= STEP;
  }
  return s;
}

export function stroke(t) {
  if (t < 0 || t >= TIMELINE.release) return 0;
  const phase = Math.min(1, t / TIMELINE.fullPull);
  return phase * phase * (3 - 2 * phase);
}

export function replay(seconds) {
  const state = createBell();
  const ticks = Number.isFinite(seconds) ? clamp(Math.round(seconds / STEP), 0, TIMELINE.captureLimit / STEP) : 0;
  while (state.step < ticks) integrate(state, stroke(state.step * STEP), {});
  return state;
}
