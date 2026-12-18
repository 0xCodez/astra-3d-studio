import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RIG as rig, STEP, MAX_FRAME, CONTACT, createBell, advance, energy, stroke, replay } from './mechanics.mjs';

test('gravity cannot start a motionless bell or trigger sound', () => {
  const s = createBell();
  for (let i = 0; i < 600; i++) advance(s, 1 / 60);
  assert.equal(energy(s), 0);
  assert.equal(s.cord, 0);
  assert.equal(s.strikes, 0);
});

test('the clapper touches the conical wall on the rendered strike band', () => {
  const x = rig.length * Math.sin(CONTACT);
  const y = rig.hinge + rig.length * Math.cos(CONTACT);
  const normal = Math.hypot(1, rig.slope);
  const clearance = (rig.wallR + rig.slope * (y - rig.wallY) - x) / normal;
  const strikeY = y - rig.ball * rig.slope / normal;
  assert.ok(Math.abs(clearance - rig.ball) < 1e-12);
  assert.ok(strikeY > rig.wallY && strikeY < 0.19);
});

test('30, 60 and 144 Hz produce the same contact train and capture pose', () => {
  const target = replay(4);
  let reference;
  for (const fps of [30, 60, 144]) {
    const s = createBell(), contacts = [];
    for (let i = 0; i < 4 * fps; i++) advance(s, 1 / fps, stroke, { onStrike: e => contacts.push(e) });
    assert.ok(Math.abs(s.remainder) < 1e-12);
    assert.deepEqual({ ...s, remainder: 0 }, target);
    assert.deepEqual(contacts.map(e => e.side), [1, 1, -1]);
    reference ??= contacts;
    assert.deepEqual(contacts, reference);
  }
});

test('impact reverses relative velocity and transfers momentum into the shell', () => {
  for (const side of [-1, 1]) {
    const s = { ...createBell(), phi: side * CONTACT, nu: side * 4 };
    const before = energy(s);
    advance(s, STEP);
    assert.ok((s.nu - s.omega) * side < 0 && s.omega * side > 0);
    assert.ok(energy(s) < before);
    assert.equal(s.last.side, side);
    assert.ok(s.last.speed > 0.57 && s.last.speed < 0.58);
  }
});

test('elastic undamped motion conserves energy through repeated impacts for 60 s', () => {
  const s = { ...createBell(), theta: 0.4, phi: 0.1 };
  const initial = energy(s);
  let drift = 0;
  for (let i = 0; i < 60 / STEP; i++) {
    advance(s, STEP, 0, { drag: 0, restitution: 1 });
    drift = Math.max(drift, Math.abs(energy(s) / initial - 1));
  }
  assert.ok(s.strikes > 30);
  assert.ok(drift < 0.0002, String(drift));
});

test('a normal pull decays and a gentle pull never strikes', () => {
  assert.ok(energy(replay(12)) < 1e-6 * energy(replay(0.31)));
  const s = createBell();
  for (let i = 0; i < 300; i++) advance(s, 1 / 60, t => 0.2 * stroke(t));
  assert.equal(s.strikes, 0);
});

test('a stalled frame is bounded, invalid time is ignored and a held pull stays inside both stops', () => {
  const s = createBell();
  for (const dt of [NaN, Infinity, -1, 0]) advance(s, dt, 1);
  assert.deepEqual(s, createBell());
  advance(s, 120, 1);
  assert.equal(s.step, MAX_FRAME / STEP);
  for (let i = 0; i < 10 / STEP; i++) {
    advance(s, STEP, i > 5 / STEP || Math.sin(7 * i * STEP) > 0 ? 1 : 0);
    assert.ok(Math.abs(s.theta) <= rig.limit + 1e-8);
    assert.ok(Math.abs(s.theta - s.phi) <= CONTACT + 1e-8);
  }
});

test('both measured small-angle periods agree with the linearized mass matrix', () => {
  const a = rig.shellInertia + rig.clapperMass * rig.hinge ** 2;
  const b = rig.clapperInertia, c = rig.clapperMass * rig.hinge * rig.clapperCentre;
  const g = rig.gravity * (rig.shellMass * rig.shellCentre + rig.clapperMass * rig.hinge);
  const h = rig.gravity * rig.clapperMass * rig.clapperCentre;
  // det(K − ω² M) = 0. Excite each eigenvector and time downward zero crossings.
  const trace = g * b + h * a, det = a * b - c * c;
  for (const sign of [-1, 1]) {
    const lambda = (trace + sign * Math.sqrt(trace ** 2 - 4 * det * g * h)) / (2 * det);
    const expected = 2 * Math.PI / Math.sqrt(lambda);
    const angle = 0.001;
    const s = { ...createBell(), theta: angle, phi: angle * (g - a * lambda) / (c * lambda) };
    const crossings = [];
    for (let i = 0; i < 5 / STEP; i++) {
      const before = s.theta;
      advance(s, STEP, 0, { drag: 0 });
      if (before > 0 && s.theta <= 0) crossings.push((i + before / (before - s.theta)) * STEP);
    }
    const actual = (crossings.at(-1) - crossings[0]) / (crossings.length - 1);
    assert.ok(Math.abs(actual / expected - 1) < 0.00005);
  }
});

test('a wall hit and a yoke stop in the same step resolve on either side', () => {
  for (const side of [-1, 1]) {
    const s = {
      ...createBell(), theta: side * (rig.limit - 0.00003),
      phi: side * (rig.limit + CONTACT - 0.007), omega: 0.82 * side, nu: 7.37 * side,
    };
    const initial = energy(s);
    advance(s, STEP);
    assert.ok(Math.abs(s.theta) <= rig.limit);
    assert.ok(Math.abs(s.theta - s.phi) <= CONTACT);
    assert.ok(energy(s) < initial);
    assert.equal(s.strikes, 1);
  }
});
