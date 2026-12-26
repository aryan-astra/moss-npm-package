import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pawStep } from '../art/gait.js';

const tau = 2 * Math.PI;

test('the planted foot holds its position as the body advances', () => {
  for (const [distance, stance] of [[12, .57], [24, .5], [48, .27]]) {
    const start = pawStep(0, distance, stance);
    for (let i = 0; i <= 20; i++) {
      const t = stance * i / 20;
      const { forward, lift, roll } = pawStep(tau * t, distance, stance);
      assert.ok(Math.abs(t * distance + forward - start.forward) < 1e-10);
      assert.ok(Math.abs(lift) + Math.abs(roll) < 1e-10);
    }
  }
});

test('paw recovery rolls through the air and joins both contacts smoothly', () => {
  const stance = .45, distance = 36, dt = 1e-6;
  const at = t => pawStep(tau * t, distance, stance);
  assert.equal(at((1 + stance) / 2).lift, 1);
  assert.ok(at(stance + (1 - stance) * .25).roll > .99);
  assert.ok(at(stance + (1 - stance) * .75).roll < -.99);
  for (const contact of [0, stance, 1]) {
    const before = at(contact - dt), after = at(contact + dt);
    assert.ok(Math.abs(after.forward - before.forward + 2 * dt * distance) < 1e-8);
    assert.ok(before.lift + after.lift < 1e-8);
  }
});
