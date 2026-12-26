import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawCompanion } from '../art/companions.js';
import { hounds } from '../art/hounds.js';
import { createMotion } from '../art/motion.js';

const pets = [...Object.keys(hounds), 'maple', 'boba', 'pipkin', 'bramble'];
const colors = { coatColor: '#8d72e9', earColor: '#25a8b7', eyeColor: '#d6d131' };
const sizes = { earSize: 1.25, eyeSize: .75 };
const noop = () => {};

function frame(pet, style, look) {
  const palette = [], geometry = [], contacts = [];
  const context = new Proxy({
    set fillStyle(color) { if (typeof color === 'string') palette.push(color); },
    createLinearGradient() { return { addColorStop(t, color) { palette.push(color); } }; },
    scale(...args) { geometry.push(args); },
    ellipse(...args) { geometry.push(args); },
    anchor(...args) { contacts.push(args); },
  }, { get: (target, key) => target[key] ?? noop });
  function plant(pair, side, toe, lift) {
    contacts.push(['plant', pair, side, ...toe, lift]);
    toe[0] += side * .32;
  }
  const pose = Object.freeze({ ...createMotion().pose, look, plant, travel: 1, sit: 0, stride: .8 });
  drawCompanion(context, pose, pet, style);
  return { palette, geometry, contacts };
}

for (const style of ['original', 'anime']) {
  test(style + ' coat, ear and iris colors stay local to each pet drawing', () => {
    for (const pet of pets) {
      const original = frame(pet, style);
      for (const [key, color] of Object.entries(colors)) {
        const custom = frame(pet, style, { [key]: color });
        assert.ok(custom.palette.includes(color), pet + ' ' + key);
        assert.deepEqual(custom.contacts, original.contacts, pet);
      }
      const custom = frame(pet, style, { ...colors, ...sizes });
      assert.ok(Object.values(colors).every(c => custom.palette.includes(c)), pet);
      assert.deepEqual(custom.contacts, original.contacts, pet);
      assert.deepEqual(frame(pet, style, {}), original, pet);
    }
  });

  test(style + ' eye and ear sizes change independently without moving planted toes', () => {
    for (const pet of pets) {
      const original = frame(pet, style);
      const plants = original.contacts.filter(([kind]) => kind === 'plant');
      assert.equal(plants.length, pet === 'pipkin' || pet === 'bramble' ? 2 : 4, pet);
      for (const key of Object.keys(sizes)) {
        const small = frame(pet, style, { [key]: .75 });
        const large = frame(pet, style, { [key]: 1.25 });
        assert.notDeepEqual(small.geometry, large.geometry, pet + ' ' + key);
        for (const sample of [small, large]) {
          assert.deepEqual(sample.palette, original.palette, pet);
          assert.deepEqual(sample.contacts, original.contacts, pet);
        }
      }
    }
  });
}
