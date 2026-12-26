import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createYarn } from '../art/yarn.js';

// Exercise the interaction and chase callbacks independently of canvas rendering.
function stage(onWindup, scale = 1) {
  const targets = [], events = [];
  const brush = new Proxy({}, { get: () => () => brush });
  let button, captured;
  const root = {
    host: {
      clientWidth: 400, clientHeight: 300,
      getBoundingClientRect: () => ({ left: 20, top: 10, width: 400 * scale, height: 300 * scale }),
    },
    ownerDocument: {
      defaultView: { devicePixelRatio: 1 },
      createElement: () => Object.assign(new EventTarget(), {
        style: {}, getContext: () => brush, setAttribute() {}, append() {}, remove() {},
        setPointerCapture(id) { captured = id; },
        hasPointerCapture(id) { return captured === id; },
        releasePointerCapture() { captured = null; },
      }),
    },
    append(element) { button = element; },
  };
  const yarn = createYarn(root, (x, y) => targets.push([x, y]), e => events.push(e), onWindup);
  yarn.resize(400, 300, 100);
  function pointer(type, x, y, time, pointerId = 1) {
    const event = Object.assign(new Event(type), {
      pointerId, isPrimary: true, button: 0, clientX: x + 20, clientY: y + 10,
    });
    Object.defineProperty(event, 'timeStamp', { value: time });
    button.dispatchEvent(event);
  }
  return { yarn, button, pointer, targets, events };
}

test('a toss starts beside the pet, gets one bat and comes to rest', () => {
  const { yarn, targets, events } = stage();
  assert.equal(yarn.active, false);
  yarn.toss();
  assert.deepEqual(targets[0], [290, 178]);
  for (let i = 0; i < 240; i++) yarn.step(1 / 60, ...targets.at(-1));
  assert.deepEqual(events, ['throw', 'bat', 'rest']);
  assert.equal(yarn.active, false);
  assert.ok(targets.every(([x, y]) => x >= 21 && x <= 379 && y >= 21 && y <= 279));
  yarn.park();
  yarn.resize(400, 300, 100, 189);
  yarn.toss();
  assert.deepEqual(targets.at(-1), [290, 217]);
});

test('a drag preserves the grab offset and rebounds at the edge', () => {
  const { yarn, pointer, targets, events } = stage();
  pointer('pointerdown', 295, 175, 20);
  pointer('pointermove', 200, 60, 25, 2);
  assert.equal(targets.length, 1);
  pointer('pointermove', 380, 175, 60);
  yarn.resize(400, 300, 100);
  pointer('pointerup', 380, 175, 65);
  assert.deepEqual(targets.at(-1), [375, 178]);
  yarn.step(.02, 40, 40);
  assert.equal(targets.at(-1)[0], 379);
  yarn.step(.02, 40, 40);
  assert.ok(targets.at(-1)[0] < 379);
  assert.deepEqual(events, ['grab', 'throw']);
});

test('pausing during a drag releases the pointer and blocks throws until resumed', () => {
  const { yarn, button, pointer, events } = stage();
  pointer('pointerdown', 290, 178, 0);
  yarn.setPaused(true);
  assert.equal(button.hasPointerCapture(1), false);
  assert.equal(button.style.pointerEvents, 'none');
  pointer('pointerup', 290, 178, 10);
  yarn.toss();
  assert.equal(yarn.active, false);
  assert.deepEqual(events, ['grab']);
  yarn.setPaused(false);
  button.dispatchEvent(new Event('click'));
  assert.equal(yarn.active, true);
  yarn.destroy();
  assert.equal(yarn.active, false);
});

test('a pet holding a pose lets the ball roll past', () => {
  const { yarn, targets, events } = stage();
  yarn.toss();
  for (let i = 0; i < 240; i++) yarn.step(1 / 60, ...targets.at(-1), false);
  assert.deepEqual(events, ['throw', 'rest']);
});

test('a paw winds up before a hit and checks reach again at contact', () => {
  for (const staysClose of [true, false]) {
    let frame, lift;
    const { yarn, targets, events } = stage(() => { lift = frame; });
    yarn.toss();
    for (frame = 1; frame <= 240; frame++) {
      const pet = staysClose || !lift ? targets.at(-1) : [900, 900];
      yarn.step(1 / 60, ...pet);
      if (events.at(-1) === 'bat') break;
    }
    assert.ok(lift > 0);
    if (staysClose) {
      assert.deepEqual(events, ['throw', 'bat']);
      assert.ok(frame - lift >= 7 && frame - lift <= 9);
    } else assert.deepEqual(events, ['throw', 'rest']);
  }
});

test('a flick ending between pointer moves respects the host scale and grab offset', () => {
  const { yarn, pointer, targets, events } = stage(undefined, .5);
  pointer('pointerdown', 147, 89, 0);
  pointer('pointerup', 97, 95, 650);
  assert.deepEqual(targets.at(-1), [190, 190]);
  assert.deepEqual(events, ['grab', 'throw']);
  yarn.step(.025, 10, 10);
  assert.ok(targets.at(-1)[0] < 170);
});

test('pause freezes a rolling ball and resume preserves its momentum', () => {
  const { yarn, targets } = stage();
  yarn.toss();
  yarn.setPaused(true);
  yarn.step(.1, 10, 10);
  assert.equal(targets.length, 1);
  yarn.setPaused(false);
  yarn.step(.1, 10, 10);
  assert.ok(targets.at(-1)[0] < 290);
});
