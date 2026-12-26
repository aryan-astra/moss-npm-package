import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMotion } from '../art/motion.js';
import { drawSpring, hop } from '../art/spring.js';
import { drawWetland } from '../art/wetlands.js';

// The painter averages all paw anchors. A resting foot included in a swat
// shifts the apparent point of contact halfway back toward the pet.
function contacts(draw, name, pose) {
  const points = [];
  const stack = [];
  let project = (x, y) => [x, y];
  const canvas = new Proxy({
    save() { stack.push(project); },
    restore() { project = stack.pop(); },
    translate(x, y) {
      const parent = project;
      project = (u, v) => parent(x + u, y + v);
    },
    scale(x, y) {
      const parent = project;
      project = (u, v) => parent(x * u, y * v);
    },
    rotate(a) {
      const parent = project, cos = Math.cos(a), sin = Math.sin(a);
      project = (x, y) => parent(cos * x - sin * y, sin * x + cos * y);
    },
    anchor(kind, x, y) { if (kind === 'paw') points.push(project(x, y)); },
    createLinearGradient() { return { addColorStop() {} }; },
  }, { get: (c, op) => c[op] ?? (() => {}) });
  draw(canvas, pose, null, name);
  assert.equal(stack.length, 0);
  return points;
}

for (const name of ['moss', 'inky', 'clover', 'frog', 'axolotl']) {
  const draw = name === 'frog' || name === 'axolotl' ? drawWetland : drawSpring;
  test(name + ' reaches the cursor with the selected hand or the center of a grip', () => {
    for (const side of [-1, 0, 1]) {
      for (const [aimX, aimY] of [[18, 0], [-18, 0], [0, -18], [11, -14]]) {
        const p = { ...createMotion().pose, side, aimX, aimY, attack: 1, paw: 1, drag: side ? 0 : 1 };
        const points = contacts(draw, name, p);
        assert.equal(points.length, side ? 1 : 2);
        const average = k => points.reduce((sum, point) => sum + point[k], 0) / points.length;
        assert.ok(Math.hypot(average(0) - aimX, average(1) + 18 - aimY) < .01);
      }
    }
  });
}

test('hop compression and flight repeat over unbounded native strides', () => {
  for (const phase of [.1, .55, .96]) {
    const sample = cycle => hop({ stride: (cycle + phase) * 2 * Math.PI, travel: 1 }, .32);
    for (const cycle of [-1, 3, 1000]) {
      for (const key of ['load', 'air', 'rise']) {
        assert.ok(Math.abs(sample(0)[key] - sample(cycle)[key]) < 1e-9);
      }
    }
  }
});
