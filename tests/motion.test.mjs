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

test('a press holds the chosen side, a tap completes its swing and a drag reaches with both paws', () => {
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
  assert.equal(pose.side, 0);
  assert.ok(pose.paw > .99 && pose.attack > .99 && pose.drag > .99);
  advance(scene, .4);
  assert.ok(!scene.attacking && !pose.paw && !pose.attack && pose.drag < .01);
});

test('down and up between frames still produce a full strike on the requested side', () => {
  for (const fps of [30, 60, 120]) {
    const scene = createMotion();
    for (const side of [-1, 1, 0]) {
      scene.swat(side);
      const pose = advance(scene, .07, { dx: -40 }, fps);
      assert.ok(pose.lift > .5 && pose.attack < .1);
      advance(scene, .1, { dx: -40 }, fps);
      assert.equal(pose.side, side);
      assert.equal(pose.attack, 1);
      assert.equal(pose.paw, 1);
      assert.ok(pose.aimX < -20 && Math.abs(pose.aimY + 2.7) < .001);
      advance(scene, .4, {}, fps);
      assert.ok(!scene.attacking && !pose.attack && !pose.lift && !pose.paw);
    }
  }
});

test('distant taps hold the lift through pursuit, update aim, and time out at a boundary', () => {
  const scene = createMotion();
  scene.swat(-1);
  const pose = advance(scene, .2, { dx: 500, dy: 200 });
  assert.ok(pose.paw > .99 && pose.attack < .1);
  assert.ok(Math.hypot(pose.aimX, pose.aimY) <= 23.001);
  advance(scene, .1, { dx: -35 });
  assert.ok(pose.attack > .99 && pose.aimX < -18);
  scene.swat(1);
  advance(scene, .4, { dx: 300 });
  assert.ok(pose.attack > .99 && pose.side === 1);
  advance(scene, .4, { dx: 300 });
  assert.ok(!scene.attacking && !pose.attack && !pose.paw);
});

test('held paws track the target, and actions and reset clear pending strikes', () => {
  const scene = createMotion();
  const pose = advance(scene, .4, { pressed: true, dx: 40 });
  assert.ok(pose.attack === 1 && pose.aimX > 20);
  advance(scene, .2, { pressed: true, dx: -40 });
  assert.ok(pose.attack === 1 && pose.aimX < -20);
  advance(scene, .1, { action: 'pat' });
  assert.ok(!scene.attacking && !pose.paw && pose.purr > 0);
  scene.swat(0);
  scene.reset();
  assert.ok(!scene.attacking && !pose.lift);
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

test('rapid presses complete in order and a held drag supersedes pending taps', () => {
  const scene = createMotion();
  scene.swat(-1);
  scene.swat(1);
  scene.swat(0);
  const hits = [];
  let prior = false;
  for (let i = 0; i < 70; i++) {
    const pose = advance(scene, 1 / 60, { dx: 35 });
    if (pose.attack === 1 && !prior) hits.push(pose.side);
    prior = pose.attack === 1;
  }
  assert.deepEqual(hits, [-1, 1, 0]);
  scene.swat(1);
  scene.swat(-1);
  const aim = advance(scene, .28, { dragging: true, pressed: true });
  assert.equal(aim.side, 0);
  assert.equal(aim.attack, 1);
});

test('the same ground distance advances the same stride in profile and in depth', () => {
  const units = 69 / (80 * 1.65);
  for (const fps of [30, 60, 120, 240]) {
    const horizontal = advance(createMotion(), .5, { vx: 24 / units }, fps);
    const vertical = advance(createMotion(), .5, { vy: 24 * .62 / units }, fps);
    assert.equal(horizontal.strideDistance, 24);
    assert.ok(Math.abs(horizontal.stride - Math.PI) < 1e-10);
    assert.ok(Math.abs(horizontal.stride - vertical.stride) < 1e-10);
    assert.ok(horizontal.travel > .99 && vertical.travel > .99);
  }
});

test('measured steps drive the feet and acceleration changes sign when braking', () => {
  const scene = createMotion();
  const pose = advance(scene, .05, { vx: 600, distance: .6 });
  assert.ok(pose.push > .5 && pose.turn < 0);
  assert.ok(pose.stride > 0 && pose.stride < .5);
  advance(scene, .6, { vx: 600 });
  assert.ok(pose.strideDistance > 47.9);
  const before = pose.stride;
  advance(scene, .05, { distance: 0 });
  assert.equal(pose.stride, before);
  assert.ok(pose.push < -.5);
  advance(scene, 1);
  assert.ok(Math.abs(pose.turn) < .001 && Math.abs(pose.push) < .001);
});

test('the pet settles toward the viewer, sits after two seconds and ignores centre jitter', () => {
  const scene = createMotion();
  const pose = advance(scene, .4, { vx: -350, dx: -40 });
  advance(scene, .3, { dx: -40 });
  assert.ok(Math.cos(pose.facing) < -.98);
  advance(scene, 1, { age: .3, dx: -40 });
  assert.ok(Math.sin(pose.facing) > .9 && pose.sit < .01);
  const facing = pose.facing;
  advance(scene, .5, { dx: 3 });
  assert.ok(Math.abs(pose.facing - facing) < .001);
  advance(scene, 1, { dx: -40, age: 2 });
  assert.ok(pose.sit > .99);
});

test('a jump crouches, arcs and lands before relinquishing its pose channels', () => {
  const scene = createMotion();
  const sample = age => {
    scene.step(.01, { ...rest, age, action: 'jump' });
    return { ...scene.pose };
  };
  assert.ok(sample(.05).squash > .13 && !sample(.05).jump);
  assert.ok(Math.abs(sample(.19).jump - sample(.37).jump) < 1e-9);
  assert.ok(sample(.28).jump > .999);
  assert.ok(sample(.52).squash > .13 && !sample(.52).jump);
  assert.equal(sample(.58).jump, 0);
  advance(scene, .1);
  assert.equal(scene.pose.squash, 0);
});
