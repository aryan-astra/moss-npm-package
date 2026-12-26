import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMotion } from '../art/motion.js';
import { drawCompanion } from '../art/companions.js';

const tau = Math.PI * 2;
const neutral = { ...createMotion().pose, facing: 0, sit: 0 };

// Follow the local frames used by the desktop recorder and canvas painter.
function contacts(changes, pet = 'snorlax', style = 'original') {
  const anchors = { head: [], paw: [], foot: [] };
  let transform = (x, y) => [x, y];
  const stack = [];
  const canvas = new Proxy({
    save() { stack.push(transform); },
    restore() { transform = stack.pop(); },
    translate(x, y) {
      const prior = transform;
      transform = (u, v) => prior(u + x, v + y);
    },
    rotate(angle) {
      const prior = transform;
      const c = Math.cos(angle), s = Math.sin(angle);
      transform = (u, v) => prior(u * c - v * s, u * s + v * c);
    },
    scale(x, y) {
      const prior = transform;
      transform = (u, v) => prior(u * x, v * y);
    },
    anchor(name, u, v, weight) {
      const [x, y] = transform(u, v);
      assert.ok(Number.isFinite(x + y + weight));
      anchors[name].push({ x, y, weight });
    },
    createLinearGradient() { return { addColorStop() {} }; },
  }, { get: (obj, key) => obj[key] ?? (() => {}) });
  drawCompanion(canvas, { ...neutral, ...changes }, pet, style);
  assert.equal(stack.length, 0);
  assert.equal(anchors.head.length, 1);
  assert.equal(anchors.paw.length, 1);
  assert.equal(anchors.foot.length, 4);
  return anchors;
}

test('planted front toes stay in place as the shoulders travel past them', () => {
  for (const facing of [0, .92, Math.PI / 2, Math.PI, -1.28]) {
    for (const sprint of [0, .5, 1]) {
      const strideDistance = 24 + sprint * 24;
      const gait = { travel: 1, facing, sprint, strideDistance, side: -1 };
      const contact = 1.44 + 1.7 * sprint;
      const start = contacts({ ...gait, stride: contact }).paw[0];
      const end = contacts({ ...gait, stride: contact + .21 * tau }).paw[0];
      const advance = .21 * strideDistance;
      assert.ok(Math.abs(end.x - start.x + advance * Math.cos(facing)) < 1e-8);
      assert.ok(Math.abs(end.y - start.y + advance * Math.sin(facing) * .62) < 1e-8);
    }
  }
});

test('a walk has continuous support, a gallop has flight and landing phases', () => {
  for (const pet of ['snorlax', 'soot']) {
    const support = sprint => Array.from({ length: 60 }, (_, i) => {
      const pose = { travel: 1, sprint, stride: tau * i / 60, strideDistance: 24 + 24 * sprint };
      return contacts(pose, pet).foot.filter(pt => pt.weight === 1).length;
    });
    const walk = support(0), gallop = support(1);
    assert.ok(walk.every(count => count >= 2));
    assert.ok(gallop.includes(0) && gallop.includes(2));
  }
});

test('swats expose the selected pad, a drag lifts both, and a jump tucks all four', () => {
  for (const style of ['original', 'anime']) {
    const rest = { facing: Math.PI / 2 };
    const gesture = { ...rest, paw: 1, attack: 1, aimY: 4 };
    const planted = pose => contacts(pose, 'soot', style).foot.filter(pt => pt.weight > 0);
    assert.equal(planted(rest).length, 4);
    for (const side of [-1, 1]) {
      const pose = { ...gesture, side, aimX: side * 16 };
      assert.equal(planted(pose).length, 3);
      assert.ok(side * contacts(pose, 'soot', style).paw[0].x > 12);
    }
    assert.equal(planted({ ...gesture, side: 0, drag: 1 }).length, 2);
    assert.equal(planted({ ...rest, jump: 1 }).length, 0);
    assert.equal(planted({ ...rest, curl: 1, spin: Math.PI }).length, 0);
  }
});

test('breed proportions change head height without moving planted toes', () => {
  const cats = ['persian', 'sphynx', 'bengal', 'ragdoll', 'munchkin', 'shorthair',
    'bobtail', 'fold', 'tiger', 'lion'];
  for (const style of ['original', 'anime']) {
    const heights = {};
    for (const pet of cats) {
      const rest = contacts({}, pet, style);
      heights[pet] = -rest.head[0].y;
      assert.deepEqual(rest.foot, contacts({}, 'snorlax', style).foot);
      const tumble = contacts({ dizzy: 1.4, time: .65 }, pet, style);
      assert.ok(tumble.foot.every(pt => pt.weight === 0));
    }
    assert.ok(heights.sphynx > heights.munchkin + 4);
    assert.ok(heights.bengal > heights.fold);
  }
});

test('overhead catches rise above the ears and report the midpoint between pads', () => {
  for (const pet of ['snorlax', 'soot', 'munchkin', 'lion', 'sphynx']) {
    const pose = { facing: Math.PI / 2, paw: 1, attack: 1, aimX: 0, aimY: -23 };
    const hit = contacts({ ...pose, side: 0 }, pet);
    const raised = hit.foot.filter(pt => !pt.weight);
    assert.equal(raised.length, 2);
    assert.ok(Math.abs(hit.paw[0].x - (raised[0].x + raised[1].x) / 2) < 1e-8);
    assert.ok(Math.abs(hit.paw[0].x) < 1 && hit.paw[0].y < -38);
    for (const side of [-1, 1]) {
      const single = contacts({ ...pose, side }, pet);
      assert.ok(single.paw[0].y < -38 && single.paw[0].x * side > 0);
    }
  }
});
