import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMotion } from '../art/motion.js';
import { drawSpring, hop } from '../art/spring.js';
import { drawWetland } from '../art/wetlands.js';

// The painter averages all paw anchors. A resting foot included in a swat
// shifts the apparent point of contact halfway back toward the pet.
function anchors(draw, name, pose) {
  const points = { paw: [], foot: [], head: [] };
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
    anchor(kind, x, y, weight) { points[kind].push([...project(x, y), weight]); },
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
        const p = { ...createMotion().pose, side, aimX, aimY, attack: 1, paw: 1,
          travel: 1, stride: 4.1, sprint: 1, drag: side ? 0 : 1 };
        const points = anchors(draw, name, p).paw;
        assert.equal(points.length, side ? 1 : 2);
        const average = k => points.reduce((sum, point) => sum + point[k], 0) / points.length;
        assert.ok(Math.hypot(average(0) - aimX, average(1) + 18 - aimY) < .01);
        if (!side) {
          const [a, b] = points;
          assert.ok(Math.abs((a[0] - b[0]) * aimX + (a[1] - b[1]) * aimY) < .01);
        }
      }
    }
  });
  test(name + ' marks ground contact only when supported and preserves anchors through a turn', () => {
    const p = createMotion().pose;
    assert.ok(anchors(draw, name, p).foot.some(foot => foot[2] > 0));
    for (let i = 0; i < 16; i++) {
      const { foot, paw, head } = anchors(draw, name, { ...p, facing: i * Math.PI / 8, jump: 1 });
      assert.equal(head.length, 1);
      assert.ok(paw.length > 0);
      assert.ok(foot.length <= 4 && foot.every(point => point[2] === 0));
    }
  });
  test(name + ' releases the second hand when a drag decays into a tap', () => {
    for (const drag of [.19, .001]) {
      const p = { ...createMotion().pose, side: 1, aimX: 18, aimY: 0, attack: 1, paw: 1, drag };
      const { paw } = anchors(draw, name, p);
      assert.equal(paw.length, 1);
      assert.ok(Math.hypot(paw[0][0] - 18, paw[0][1] + 18) < .01);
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
