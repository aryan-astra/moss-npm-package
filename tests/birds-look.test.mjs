import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawCompanion } from '../art/companions.js';
import { createMotion } from '../art/motion.js';

const pets = ['ducky', 'puck', 'skipper', 'waffle', 'ayush', 'lark', 'capybara', 'hamster', 'hermit'];
const palette = { coatColor: '#7946af', eyeColor: '#01deb5', earColor: '#f38349' };

function render(pet, style, look, pose = {}) {
  const colors = [], geometry = [], contacts = [], plants = [];
  const c = new Proxy({
    createLinearGradient() { return { addColorStop(_, color) { colors.push(color); } }; },
    set fillStyle(color) { if (typeof color === 'string') colors.push(color); },
    anchor(...args) { contacts.push(args); },
  }, {
    get(target, key) {
      return target[key] ?? ((...args) => {
        assert.ok(args.every(Number.isFinite), pet + ' ' + key);
        geometry.push([key, ...args]);
      });
    },
  });
  const plant = (pair, side, toe, lift) => plants.push([pair, side, ...toe, lift]);
  drawCompanion(c, Object.freeze({ ...createMotion().pose, ...pose, look, plant }), pet, style);
  return { colors, geometry, contacts, plants };
}

for (const style of ['original', 'anime']) {
  test(style + ' coastal pets accept individual color and size edits and reset cleanly', () => {
    for (const pet of pets) {
      const base = render(pet, style);
      for (const [key, color] of Object.entries(palette)) {
        const changes = render(pet, style, { [key]: color });
        assert.ok(changes.colors.includes(color), pet + ' ' + key);
      }
      for (const key of ['eyeSize', 'earSize']) {
        const small = render(pet, style, { [key]: .75 });
        const large = render(pet, style, { [key]: 1.25 });
        assert.notDeepEqual(small.geometry, large.geometry, pet + ' ' + key);
        assert.deepEqual(small.colors, base.colors, pet + ' ' + key);
      }
      assert.deepEqual(render(pet, style, { eyeSize: 1, earSize: 1 }), base, pet);
    }
  });

  test(style + ' styling preserves strides and gesture anchors through a turn', () => {
    const look = Object.freeze({ ...palette, eyeSize: 1.25, earSize: .75 });
    for (const pet of pets) {
      for (const facing of [0, .73, -1.65, 2.67]) {
        const pose = { travel: 1, stride: 2.57, turn: .64, facing, sit: 0 };
        const plain = render(pet, style, undefined, pose);
        const custom = render(pet, style, look, pose);
        assert.ok(custom.plants.length, pet);
        assert.deepEqual(custom.plants, plain.plants, pet);
        assert.deepEqual(custom.contacts, plain.contacts, pet);
        const hit = { ...pose, paw: 1, attack: 1, aimX: -18, aimY: 8 };
        assert.deepEqual(render(pet, style, look, hit).contacts, render(pet, style, undefined, hit).contacts, pet);
      }
    }
  });
}
