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
