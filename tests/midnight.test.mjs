import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawCat } from '../art/midnight.js';
import { createMotion } from '../art/motion.js';

const tau = 2 * Math.PI;
const rest = { ...createMotion().pose, sit: 0, facing: 0 };

// Foot and paw anchors are already in the ground frame. Only the head
// uses a local transform, so this recorder needs no DOM or matrix library.
function contacts(pose) {
  const anchors = { paw: [], foot: [], head: [] };
  const canvas = new Proxy({
    anchor(name, x, y, weight) {
      assert.ok(Number.isFinite(x + y + weight));
      anchors[name].push({ x, y, weight });
    },
  }, { get: (target, key) => target[key] ?? (() => {}) });
  drawCat(canvas, { ...rest, ...pose });
  assert.equal(anchors.head.length, 1);
  assert.equal(anchors.paw.length, 1);
  assert.equal(anchors.foot.length, 4);
  assert.ok(anchors.foot.every(pt => pt.weight >= 0 && pt.weight <= 1));
  return { paw: anchors.paw[0], feet: anchors.foot };
}

test('Midnight plants all four feet in projected ground coordinates', () => {
  for (const sprint of [0, .5, 1]) {
    const strideDistance = 24 + 24 * sprint;
    for (const facing of [0, .86, Math.PI / 2, -1.9, Math.PI]) {
      const at = t => contacts({ sprint, strideDistance, facing, travel: 1, stride: t * tau }).feet;
      const samples = 60;
      const held = [0, 0, 0, 0];
      let previous = at(0);
      let minSupport = 4;
      for (let i = 1; i <= samples; i++) {
        const feet = at(i / samples);
        minSupport = Math.min(minSupport, feet.filter(foot => foot.weight === 1).length);
        feet.forEach(({ x, y, weight }, j) => {
          if (weight < 1 || previous[j].weight < 1) return;
          held[j]++;
          const advance = strideDistance / samples;
          assert.ok(Math.abs(x - previous[j].x + advance * Math.cos(facing)) < 1e-8);
          assert.ok(Math.abs(y - previous[j].y + advance * Math.sin(facing) * .62) < 1e-8);
        });
        previous = feet;
      }
      assert.ok(held.every(ticks => ticks >= 12));
      if (sprint === 0) assert.ok(minSupport >= 2);
      if (sprint === 1) assert.equal(minSupport, 0);
    }
  }
});

test('switching the visible flank does not swap the forepaws mid-stride', () => {
  for (const yaw of [-Math.PI / 2, Math.PI / 2]) {
    for (const side of [-1, 1]) {
      for (const stride of [0, 1, 2, 3, 4, 5]) {
        const at = facing => contacts({ facing, travel: 1, stride, side }).paw;
        const a = at(yaw - 1e-6), b = at(yaw + 1e-6);
        assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-4);
      }
    }
  }
});

test('swats reach the cursor, both paws close around a drag, and jumps release all feet', () => {
  const aim = { paw: 1, attack: 1, aimX: -14, aimY: 6 };
  for (const side of [-1, 1]) {
    const { paw, feet } = contacts({ ...aim, side, facing: 2.2 });
    assert.equal(feet.filter(pt => pt.weight === 1).length, 3);
    assert.ok(Math.hypot(paw.x - aim.aimX, paw.y + 18 - aim.aimY) < 1e-8);
  }
  const grip = contacts({ ...aim, drag: 1, side: 0 }).feet.filter(pt => !pt.weight);
  assert.equal(grip.length, 2);
  assert.ok(Math.abs((grip[0].x + grip[1].x) / 2 - aim.aimX) < 1e-8);
  assert.ok(Math.abs(grip[0].x - grip[1].x) > 4);
  for (const pose of [{ jump: 1 }, { curl: 1 }, { sleep: 1 }]) {
    assert.ok(contacts(pose).feet.every(pt => !pt.weight));
  }
});
