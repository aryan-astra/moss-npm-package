import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawCompanion } from '../art/companions.js';
import { createMotion } from '../art/motion.js';

const cats = ['snorlax', 'soot', 'midnight', 'persian', 'sphynx', 'bengal', 'ragdoll',
  'munchkin', 'shorthair', 'bobtail', 'fold', 'tiger', 'lion'];
const colors = { coatColor: '#39bc73', eyeColor: '#771ee3', earColor: '#ca6392' };
const styles = ['original', 'anime'];

function render(pet, style, look) {
  const commands = [], colors = new Set(), plants = [], anchors = [];
  const plant = (fore, side, toe, swing) => plants.push([fore, side, ...toe, swing]);
  const pose = { ...createMotion().pose, facing: Math.PI / 2, plant, look };
  const context = new Proxy({
    anchor(...args) { anchors.push(args); },
    createLinearGradient() {
      return { addColorStop(offset, color) { colors.add(color); commands.push([offset, color]); } };
    },
  }, {
    set(target, key, value) {
      if (typeof value === 'string' && value.startsWith('#')) colors.add(value);
      commands.push([key, typeof value === 'object' ? 'gradient' : value]);
      return true;
    },
    get: (target, key) => target[key] ?? ((...args) => commands.push([key, ...args])),
  });
  drawCompanion(context, pose, pet, style);
  return { commands, colors, plants, anchors };
}

test('cat controls work independently in each style without changing foot placement', () => {
  for (const pet of cats) for (const style of styles) {
    const normal = render(pet, style);
    assert.equal(normal.plants.length, 4);
    assert.deepEqual(render(pet, style, { earSize: 1, eyeSize: 1 }), normal);
    for (const [key, color] of Object.entries(colors)) {
      const custom = render(pet, style, { [key]: color });
      assert.ok(custom.colors.has(color), pet + ' ' + style + ' ' + key);
      assert.deepEqual(custom.plants, normal.plants);
      assert.deepEqual(custom.anchors, normal.anchors);
    }
    for (const key of ['eyeSize', 'earSize']) {
      const small = render(pet, style, { [key]: .75 });
      const large = render(pet, style, { [key]: 1.25 });
      assert.notDeepEqual(small.commands, normal.commands, pet + ' small ' + key);
      assert.notDeepEqual(large.commands, small.commands, pet + ' large ' + key);
      assert.deepEqual(large.anchors, normal.anchors);
      assert.deepEqual(large.plants, normal.plants);
    }
    assert.deepEqual(render(pet, style), normal);
  }
});

test('pale fur retains dark pupils and does not erase breed markings', () => {
  for (const style of styles) {
    const look = { coatColor: '#ffffff' };
    for (const [pet, ink] of [['bengal', '#633326'], ['tiger', '#49252a'], ['bobtail', '#383449'],
      ['ragdoll', '#735366'], ['lion', '#923b2b']]) {
      assert.ok(render(pet, style, look).colors.has(ink), pet + ' ' + style);
    }
    assert.ok(render('midnight', style, look).colors.has(style === 'original' ? '#100c1c' : '#1a112e'));
  }
});
