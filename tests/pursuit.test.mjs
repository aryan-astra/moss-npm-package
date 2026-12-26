import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pursue } from '../art/motion.js';

function chase(fps, attacking = false) {
  const body = { x: 100, y: 100, vx: 0, vy: 0 };
  const target = { stopX: 900, stopY: 100 };
  const steps = Math.ceil(120 / fps);
  const path = [];
  let distance = 0;
  for (let frame = 1; frame <= fps; frame++) {
    for (let i = 0; i < steps; i++) {
      const before = body.x;
      distance += pursue(body, target, 80, 1000, 500, 1 / (fps * steps), attacking);
      assert.ok(body.x >= before && body.x <= 900, 'overshoot');
    }
    if (frame % (fps / 10) === 0) path.push(body.x);
  }
  assert.deepEqual(body, { x: 900, y: 100, vx: 0, vy: 0 });
  assert.ok(Math.abs(distance - 800 * 69 / (1.65 * 80)) < .05);
  return path;
}

test('pursuit accelerates, brakes and covers the same distance at different refresh rates', () => {
  for (const attacking of [true, false]) {
    const reference = chase(240, attacking);
    for (const fps of [30, 60, 90, 120]) {
      const path = chase(fps, attacking);
      path.forEach((x, i) => assert.ok(Math.abs(reference[i] - x) < .5));
    }
  }
  assert.ok(chase(60, true)[1] > chase(60)[1] + 150);
});

test('turns preserve momentum while a wall only stops motion along its normal', () => {
  const body = { x: 300, y: 300, vx: 800, vy: 0 };
  const goal = { stopX: 0, stopY: 800 };
  const step = () => pursue(body, goal, 100, 600, 600, 1 / 120, false);
  step();
  assert.ok(body.vx > 0 && body.vx < 800 && body.vy > 0);
  for (let i = 0; i < 180; i++) step();
  assert.deepEqual(body, { x: 74, y: 535, vx: 0, vy: 0 });
  body.vx = -200;
  goal.stopY = 100;
  step();
  assert.equal(body.vx, 0);
  assert.ok(body.vy < 0);
});
