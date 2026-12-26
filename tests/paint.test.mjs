import assert from 'node:assert/strict';
import { test } from 'node:test';
import { petNames } from '../art/companions.js';
import { createMotion } from '../art/motion.js';
import { createPainter } from '../art/paint.js';

// A transform-only canvas. Record the same contact points the element uses
// without requiring pixel snapshots, fonts or a browser in the test suite.
function surface() {
  const identity = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  let m = identity;
  const stack = [];
  const gradient = { addColorStop() {} };
  const context = new Proxy({
    save() { stack.push(m); },
    restore() { m = stack.pop(); },
    getTransform() { return m; },
    resetTransform() { m = identity; },
    translate(x, y) {
      m = { ...m, e: m.e + m.a * x + m.c * y, f: m.f + m.b * x + m.d * y };
    },
    scale(x, y) {
      m = { ...m, a: m.a * x, b: m.b * x, c: m.c * y, d: m.d * y };
    },
    rotate(radians) {
      const cos = Math.cos(radians), sin = Math.sin(radians);
      m = { ...m, a: m.a * cos + m.c * sin, b: m.b * cos + m.d * sin,
        c: m.c * cos - m.a * sin, d: m.d * cos - m.b * sin };
    },
    createLinearGradient() { return gradient; },
    createRadialGradient() { return gradient; },
  }, { get: (obj, key) => obj[key] ?? (() => {}) });
  return { width: 138, height: 138, ownerDocument: { createElement: surface }, getContext: () => context };
}

test('all pets expose a painted face and reach a resting cursor with bounded follow-through', () => {
  const head = {};
  const draw = createPainter(surface(), head);
  for (const side of [-1, 0, 1]) for (let i = 0; i < 8; i++) {
    const dx = 40 * Math.cos(i * Math.PI / 4), dy = 40 * Math.sin(i * Math.PI / 4);
    const state = { dx, dy, vx: 0, vy: 0, side, size: 80, speed: 1,
      action: null, pressed: false, dragging: false, age: 1 };
    const scene = createMotion();
    for (let frame = 0; frame < 90; frame++) scene.step(1 / 60, state);
    scene.swat(side);
    for (let frame = 0; frame < 11; frame++) scene.step(1 / 60, { ...state, age: 0 });
    assert.equal(scene.pose.attack, 1);
    for (const pet of petNames) for (const variant of ['original', 'anime']) {
      const hit = draw(pet, scene.pose, variant);
      const label = pet + ' ' + variant + ', side ' + side + ', angle ' + i * 45;
      assert.ok(head.radius > 0 && Number.isFinite(head.x + head.y), label);
      const units = 69 / (1.65 * state.size);
      const reach = Math.hypot(dx * units - hit.x, dy * units - 2.7 - hit.y);
      assert.ok(reach <= 13, label + ' needs ' + reach + ' units');
    }
  }
});
