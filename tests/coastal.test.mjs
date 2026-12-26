import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMotion } from '../art/motion.js';
import { drawCompanion } from '../art/companions.js';

const birds = ['ducky', 'puck', 'waffle', 'skipper', 'lark', 'ayush'];
const pets = [...birds, 'capybara', 'hamster', 'hermit'];
const still = createMotion().pose;

// Project the actual painted anchors. The web painter accepts an average,
// and the desktop recorder takes the last paw, so each gesture reports one.
function frame(id, pose, style = 'original') {
  const anchors = { head: [], paw: [], foot: [] };
  const stack = [];
  let a = 1, b = 0, c = 0, d = 1, x = 0, y = 0;
  const ctx = new Proxy({
    save() { stack.push([a, b, c, d, x, y]); },
    restore() { [a, b, c, d, x, y] = stack.pop(); },
    translate(u, v) { x += a * u + c * v; y += b * u + d * v; },
    scale(u, v) { a *= u; b *= u; c *= v; d *= v; },
    rotate(t) {
      const co = Math.cos(t), si = Math.sin(t);
      [a, b, c, d] = [a * co + c * si, b * co + d * si, c * co - a * si, d * co - b * si];
    },
    anchor(kind, u, v, weight) {
      anchors[kind].push({ x: x + a * u + c * v, y: y + b * u + d * v, weight });
    },
    createLinearGradient() { return { addColorStop() {} }; },
  }, { get: (target, key) => target[key] ?? (() => {}) });
  drawCompanion(ctx, { ...still, ...pose }, id, style);
  assert.equal(stack.length, 0, id);
  assert.equal(anchors.head.length, 1, id);
  assert.equal(anchors.paw.length, 1, id);
  assert.equal(anchors.foot.length, birds.includes(id) ? 2 : id === 'hermit' ? 6 : 4, id);
  assert.ok(anchors.foot.every(f => f.weight >= 0 && f.weight <= 1), id);
  for (const points of Object.values(anchors)) {
    for (const point of points) assert.ok(Number.isFinite(point.x + point.y + point.weight), id);
  }
  return anchors;
}

test('a single wing, claw, blade or paw reaches the requested point even while banking', () => {
  for (const id of pets) {
    for (const side of [-1, 0, 1]) {
      for (const [aimX, aimY] of [[20, 0], [-20, 0], [0, -22], [0, 0], [7, 13]]) {
        const pose = { paw: 1, attack: 1, drag: side ? 0 : 1, aimX, aimY, side, sit: 0,
          facing: -.37, tilt: .25, travel: .84, turn: -.8, stride: 3.2, sprint: .62, push: .77 };
        const [tip] = frame(id, pose, 'anime').paw;
        assert.ok(Math.hypot(tip.x - aimX, tip.y + 18 - aimY) < .001, id + ' missed the pointer');
      }
    }
  }
});

test('shore feet plant in the ground plane and release during jumps', () => {
  const delta = .002;
  for (const id of pets) {
    assert.ok(frame(id, { jump: 1 }).foot.every(f => f.weight === 0), id);
    for (const facing of [0, .83, -Math.PI / 2]) {
      const at = t => frame(id, { facing, travel: 1, stride: t * 2 * Math.PI, sit: 0 }).foot;
      const start = at(.15), end = at(.15 + delta);
      assert.ok(start.some(f => f.weight === 1), id);
      start.forEach((f, i) => {
        if (f.weight !== 1 || end[i].weight !== 1) return;
        const dx = 24 * delta * Math.cos(facing);
        const dy = 24 * delta * .62 * Math.sin(facing);
        assert.ok(Math.hypot(end[i].x - f.x + dx, end[i].y - f.y + dy) < 1e-7, id + ' slid');
      });
    }
  }
});

test('flight opens the wings, clears the feet and cycles without a reset at the phase boundary', () => {
  for (const id of ['ducky', 'skipper', 'ayush', 'lark']) {
    const at = stride => frame(id, { facing: Math.PI / 2, flying: true, travel: 1,
      lift: 1, sit: 0, stride });
    const high = at(1.19), low = at(4.33), next = at(1.19 + Math.PI * 2);
    assert.ok(high.foot.every(f => f.weight === 0), id);
    assert.ok(low.paw[0].y - high.paw[0].y > 20, id);
    assert.ok(Math.abs(high.paw[0].x) > 15, id);
    assert.ok(Math.abs(high.paw[0].y - next.paw[0].y) < 1e-8, id);
  }
});

test('a fading grip releases the wings before the next wind-up', () => {
  for (const id of birds) {
    const pose = { facing: -.77, paw: 1, side: 1, attack: 0, aimX: 18, aimY: -4 };
    const [clean] = frame(id, pose).paw;
    const [released] = frame(id, { ...pose, drag: .0001 }).paw;
    assert.ok(Math.hypot(clean.x - released.x, clean.y - released.y) < .001, id);
  }
});
