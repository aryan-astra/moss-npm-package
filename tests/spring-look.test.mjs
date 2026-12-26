import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawCompanion } from '../art/companions.js';
import { createMotion } from '../art/motion.js';

const pets = ['moss', 'inky', 'clover', 'frog', 'axolotl'];

function frame(name, variant, look, pose = {}) {
  const colors = [], scales = [], anchors = [], plants = [];
  const context = new Proxy({
    createLinearGradient() {
      return { addColorStop(_, color) { colors.push(color); } };
    },
    set fillStyle(color) { if (typeof color === 'string') colors.push(color); },
    scale(x, y) { scales.push([x, y]); },
    anchor(...args) { anchors.push(args); },
  }, { get: (c, key) => c[key] ?? (() => {}) });
  const plant = (pair, side, toe, lift) => plants.push([pair, side, ...toe, lift]);
  drawCompanion(context, { ...createMotion().pose, look, ...pose, plant }, name, variant);
  return { colors, scales, anchors, plants };
}

for (const pet of pets) {
  for (const variant of ['original', 'anime']) {
    test(pet + ' ' + variant + ' preserves its default eyes and independently sizes the iris', () => {
      const base = frame(pet, variant);
      assert.deepEqual(frame(pet, variant, { eyeSize: 1 }), base);
      const custom = frame(pet, variant, { eyeColor: '#0184dd' });
      assert.ok(custom.colors.includes('#0184dd'));
      assert.deepEqual(custom.scales, base.scales);
      assert.ok(custom.colors.includes(variant === 'anime' ? '#1a112e' : '#2d1e32'));
      for (const eyeSize of [.75, 1.25]) {
        const resized = frame(pet, variant, { eyeSize });
        assert.ok(resized.scales.some(([x, y]) => x === eyeSize && y === eyeSize));
        assert.deepEqual(resized.colors, base.colors);
      }
    });
  }
}

for (const pet of ['moss', 'inky', 'clover']) {
  for (const variant of ['original', 'anime']) {
    test(pet + ' ' + variant + ' separates the coat and appendage colors from gait and touch', () => {
      const coatColor = '#2a85c5', earColor = '#ea6327';
      const coat = frame(pet, variant, { coatColor });
      const ears = frame(pet, variant, { earColor });
      assert.ok(coat.colors.includes(coatColor));
      assert.ok(ears.colors.includes(earColor));
      const pose = { facing: .94, travel: 1, stride: 3.2, sprint: 1, sit: 0 };
      const base = frame(pet, variant, undefined, pose);
      for (const earSize of [.75, 1.25]) {
        const look = { coatColor, earColor, earSize };
        const custom = frame(pet, variant, look, pose);
        assert.ok(custom.colors.includes(coatColor) && custom.colors.includes(earColor));
        assert.notDeepEqual(custom.scales, base.scales);
        assert.deepEqual(custom.plants, base.plants);
        assert.deepEqual(custom.anchors, base.anchors);
      }
    });
  }
}
