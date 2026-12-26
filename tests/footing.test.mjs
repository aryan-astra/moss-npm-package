import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFooting } from '../art/companions.js';
import { contactPoint } from '../art/footing.js';
import { drawCat } from '../art/midnight.js';
import { createMotion } from '../art/motion.js';

test('contacts belong to their own foot, pet and instance, and let go on the upswing', () => {
  const track = createFooting();
  const pose = { travel: 1, time: 1 };
  function step(x, lift, pet = 'midnight', follow = track) {
    pose.time += 1 / 60;
    pose.plant = follow(pet, pose, x, 0);
    return contactPoint(pose, 0, 1, 8, 0, lift, .5)[0];
  }
  assert.equal(step(1, 0), 8);
  assert.equal(step(2, 0), 6);
  assert.equal(contactPoint(pose, 0, -1, 8, 0, 0)[0], 8);
  assert.equal(contactPoint(pose, 1, 1, 8, 0, 0)[0], 8);
  assert.equal(step(3, 0, 'midnight', createFooting()), 8);
  assert.equal(step(3, .5), 7);
  assert.equal(step(4, .8), 7.6);
  assert.equal(step(5, .1), 8);
  assert.equal(step(6, 0), 8);
  assert.equal(step(7, 0, 'soot'), 8);
  assert.equal(step(8, 0, 'soot'), 6);
  assert.equal(step(100, 0, 'soot'), 8);
  pose.time += .5;
  assert.equal(step(101, 0, 'soot'), 8);
});

test('a stretch limit protects sharp reversals and no anchors survive a gesture', () => {
  const track = createFooting();
  const pose = { travel: 1, time: 0 };
  const foot = (t, x) => {
    pose.time = t;
    pose.plant = track('midnight', pose, x, 0);
    return contactPoint(pose, 1, -1, 2, 0, 0)[0];
  };
  assert.equal(foot(.01, 0), 2);
  assert.ok(Math.abs(foot(.02, 11) - 2) < 4.21);
  for (const action of ['jump', 'roll', 'sleep', 'drag', 'left', 'right', 'both', 'pat']) {
    pose.action = action;
    assert.equal(foot(.03, 12), 2);
    delete pose.action;
    assert.equal(foot(.04, 13), 2);
  }
  pose.paw = .2;
  assert.equal(foot(.05, 14), 2);
  pose.paw = 0;
  pose.travel = 0;
  assert.equal(foot(.06, 15), 2);
});

// Measure the actual artist's four sole positions, including the animated
// spine, turning radius, acceleration lean and changes in stride length.
function slide(hz, braking, enabled) {
  const rig = createMotion(), track = createFooting();
  let x = 0, y = 0, sum = 0, count = 0, previous, feet;
  const context = new Proxy({
    anchor(kind, u, v, weight) {
      if (kind === 'foot') feet.push([x + u, y + v, weight]);
    },
  }, { get: (target, key) => target[key] ?? (() => {}) });
  for (let i = 0; i < hz * 3; i++) {
    const t = i / hz;
    const angle = braking ? 0 : Math.sin(t * 3);
    const speed = braking ? Math.cos(t * 4.5) * 38 + 54 : 38;
    const vx = speed * Math.cos(angle), vy = .62 * speed * Math.sin(angle);
    x += vx / hz;
    y += vy / hz;
    rig.step(1 / hz, { vx, vy, dx: vx * 1.5, dy: vy * 1.5, distance: speed / hz,
      size: 69 / 1.65, speed: 1, age: 0, side: 1 });
    const p = rig.pose;
    if (enabled) p.plant = track('midnight', p, x, y);
    feet = [];
    drawCat(context, p);
    if (t > .6) for (let j = 0; j < 4; j++) {
      const a = feet[j], b = previous[j];
      if (a[2] !== 1 || b[2] !== 1) continue;
      sum += Math.hypot(a[0] - b[0], a[1] - b[1]);
      count++;
    }
    previous = feet;
  }
  assert.ok(count > hz * 4);
  return sum * hz / count;
}

test('Midnight keeps her weight on the planted paws while turning and braking', () => {
  for (const hz of [30, 60, 120]) {
    assert.ok(slide(hz, false, true) < .2 * slide(hz, false, false), 'curved walk at ' + hz);
    assert.ok(slide(hz, true, true) < .01, 'braking at ' + hz);
  }
});
