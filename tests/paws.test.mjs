import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawCompanion } from '../art/companions.js';
import { createMotion } from '../art/motion.js';
import { hounds } from '../art/hounds.js';

const pets = [...Object.keys(hounds), 'maple', 'boba', 'pipkin', 'bramble'];
const base = { ...createMotion().pose, sit: 0 };
const noop = () => {};

// These rigs emit the finished sole and contact positions in the common
// ground frame, outside individual leg rotations. All poses here are upright.
function anchors(pet, pose, style) {
  const points = { paw: [], foot: [], head: [] };
  const context = new Proxy({
    anchor(kind, x, y, weight) { points[kind].push({ x, y, weight }); },
    createLinearGradient() { return { addColorStop: noop }; },
  }, { get: (target, key) => target[key] ?? noop });
  drawCompanion(context, { ...base, ...pose }, pet, style);
  assert.equal(points.head.length, 1, pet);
  assert.equal(points.paw.length, 1, pet);
  assert.equal(points.foot.length, pet === 'pipkin' || pet === 'bramble' ? 2 : 4, pet);
  assert.ok(points.foot.every(f => f.weight >= 0 && f.weight <= 1), pet);
  return points;
}

test('grounded soles cancel travel through each heading at walking and running speeds', () => {
  const dt = .001;
  for (const pet of pets) for (const sprint of [0, .5, 1]) {
    const strideDistance = 24 + 24 * sprint;
    for (const facing of [0, .84, -Math.PI / 2, Math.PI]) {
      const feet = t => anchors(pet, {
        travel: 1, facing, sprint, strideDistance, stride: t * 2 * Math.PI,
      }).foot;
      const first = feet(.085), next = feet(.085 + dt);
      const step = strideDistance * dt;
      assert.ok(first.some(f => f.weight === 1), pet);
      first.forEach((f, i) => {
        if (f.weight !== 1 || next[i].weight !== 1) return;
        const dx = next[i].x - f.x + step * Math.cos(facing);
        const dy = next[i].y - f.y + step * .62 * Math.sin(facing);
        assert.ok(Math.hypot(dx, dy) < 1e-8, pet + ' slipped');
      });
    }
    assert.ok(anchors(pet, { jump: 1, travel: 1, sprint }).foot.every(f => !f.weight), pet);
  }
});

test('a single pad or the midpoint of a two-paw grip tracks the cursor', () => {
  for (const pet of pets) for (const side of [-1, 0, 1]) {
    for (const [aimX, aimY] of [[23, 0], [-17, -11], [0, -23], [0, 0], [4, 12]]) {
      const [contact] = anchors(pet, {
        side, aimX, aimY, paw: 1, attack: 1, drag: side ? 0 : 1, facing: -.73,
        turn: .7, sprint: .8, travel: 1, stride: 2.29,
      }, 'anime').paw;
      assert.ok(Math.hypot(contact.x - aimX, contact.y + 18 - aimY) < .001, pet + ' missed');
    }
  }
});

test('an unaimed native paw preview leaves the face visible', () => {
  for (const pet of pets) for (const side of [-1, 1]) {
    const [contact] = anchors(pet, {
      side, action: side === 1 ? 'right' : 'left', time: .18, facing: Math.PI / 2 + .36,
      attack: 1, paw: 1, aimX: 0, aimY: 0,
    }).paw;
    assert.ok(side * contact.x > 12, pet);
  }
});
