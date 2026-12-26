import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMotion } from '../art/motion.js';

const rest = {
  vx: 0, vy: 0, dx: 0, dy: 0, size: 80, speed: 1,
  action: null, age: 0, pressed: false, dragging: false, side: 1,
};

function advance(scene, seconds, state = {}, fps = 60) {
  for (let i = 1; i <= Math.round(seconds * fps); i++) {
    scene.step(1 / fps, { ...rest, ...state, age: (state.age ?? 0) + i / fps });
  }
  return scene.pose;
}

test('the preview looks forward and a reset restores the same pose object', () => {
  const scene = createMotion();
  const pose = scene.pose;
  const preview = { ...pose };
  assert.ok(Math.sin(pose.facing) > .8 && Math.cos(pose.facing) > 0);
  assert.equal(pose.sit, 1);
  assert.equal(pose.blink, 0);
  scene.step(0, rest);
  assert.deepEqual(pose, preview);
  advance(scene, .2, { vx: -100, pressed: true });
  scene.reset();
  assert.equal(scene.pose, pose);
  assert.deepEqual(pose, preview);
  assert.deepEqual(advance(scene, 2.2), advance(createMotion(), 2.2));
  assert.ok(pose.blink > .99);
});

test('turning takes the short arc through the left heading and gaze follows the target', () => {
  const scene = createMotion();
  const pose = advance(scene, .6, { vx: -300, vy: 20, dx: -90 });
  assert.ok(Math.cos(pose.facing) < -.98 && pose.gazeX < -.9);
  advance(scene, .2, { vx: -300, vy: -20, dx: -90, dy: -90 });
  assert.ok(Math.cos(pose.facing) < -.98 && Math.sin(pose.facing) < 0);
  assert.ok(pose.gazeY < 0);
  const before = pose.facing;
  scene.step(.01, { ...rest, vx: 300 });
  assert.ok(Math.cos(pose.facing - before) >= Math.cos(.15) - 1e-10);
});

test('stride scales with pet height, stays consistent across frame rates and settles', () => {
  const scene = createMotion();
  const run = advance(scene, 1, { vx: 600 }, 30);
  const large = advance(createMotion(), 1, { vx: 1200, size: 160 }, 120);
  assert.ok(run.sprint > .99 && run.travel > .99);
  assert.ok(Math.cos(run.stride - large.stride) > .999);
  const walk = advance(createMotion(), 1, { vx: 80 });
  assert.ok(walk.sprint < .05 && walk.travel > .99);
  advance(scene, 1);
  assert.ok(run.sprint < .01 && run.travel < .01 && run.sit > .99);
});

test('a press holds the chosen side, a tap completes its swing and dragging retracts it', () => {
  const scene = createMotion();
  const pose = advance(scene, 1, { pressed: true, side: -1 });
  assert.ok(pose.paw > .95);
  assert.equal(pose.side, -1);
  advance(scene, .1);
  assert.ok(pose.paw > 0 && pose.paw < .95);
  assert.equal(pose.side, -1);
  advance(scene, .2);
  assert.equal(pose.paw, 0);
  advance(scene, 1 / 60, { pressed: true });
  advance(scene, .2);
  assert.ok(pose.paw > .95);
  advance(scene, .3, { dragging: true, pressed: true });
  assert.equal(pose.paw, 0);
  assert.ok(pose.drag > .99);
});

test('an automatic nap begins at 15 seconds and waking includes a stretch', () => {
  const scene = createMotion();
  const pose = advance(scene, .9, { age: 14 });
  assert.equal(pose.sleep, 0);
  advance(scene, 1, { age: 14.9 });
  assert.equal(pose.action, 'sleep');
  assert.ok(pose.sleep > .99);
  advance(scene, .1, { dx: 50 });
  assert.ok(pose.sleep < .6 && pose.stretch > .7);
  advance(scene, 1, { action: 'idle', age: 20 });
  assert.ok(pose.sleep < .01 && pose.stretch === 0);
  advance(scene, 1, { action: 'sleep' });
  assert.ok(pose.sleep > .99);
});

test('action keyframes use elapsed seconds and release their pose channels', () => {
  const scene = createMotion();
  const pose = advance(scene, .6, { action: 'pat' });
  assert.ok(pose.purr > .99);
  advance(scene, .5, { action: 'dizzy' });
  assert.equal(pose.purr, 0);
  assert.equal(pose.dizzy, 2);
  advance(scene, .3, { action: 'wave' });
  assert.equal(pose.dizzy, 0);
  assert.ok(pose.side === 0 && pose.paw > .3);
  advance(scene, .5, { action: 'dance' });
  assert.ok(pose.travel > .9 && pose.side === 0);
  advance(scene, .325, { action: 'roll', side: -1 }, 120);
  assert.ok(pose.curl > .9 && Math.abs(pose.spin + Math.PI) < .01);
  advance(scene, .325, { action: 'roll', side: -1, age: .325 }, 120);
  assert.ok(Math.cos(pose.spin) > .999 && pose.curl < .1);
  advance(scene, .5);
  assert.ok(Math.abs(pose.spin) < .01 && pose.paw === 0);
});
