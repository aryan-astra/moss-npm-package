import assert from 'node:assert/strict';
import { drawCompanion, petNames, petLabels } from '../art/companions.js';
import { createMotion } from '../art/motion.js';
import { test } from 'node:test';

test('server-side import exposes the pet controls without a DOM', async () => {
  const { MossPet } = await import('@aryan-astra/moss-pet');
  for (const method of ['play', 'follow', 'pause', 'resume', 'home', 'toss']) {
    assert.equal(typeof MossPet.prototype[method], 'function', method);
  }
  for (const attribute of [
    'pet', 'variant', 'size', 'mode', 'speed', 'hue', 'paused', 'reduced-motion', 'yarn', 'sound', 'home-y',
  ]) {
    assert.ok(MossPet.observedAttributes.includes(attribute), attribute);
  }
});

test('the public catalog groups each registered artist once', async () => {
  const api = await import('@aryan-astra/moss-pet');
  assert.equal(api.petNames, petNames);
  assert.equal(api.petLabels, petLabels);
  assert.ok(Object.isFrozen(api.petGroups));
  assert.ok(Object.values(api.petGroups).every(Object.isFrozen));
  assert.deepEqual(Object.values(api.petGroups).flat().sort(), [...petNames].sort());
  assert.equal(api.petGroups.cats[0], 'midnight');
});

const pets = [
  'ducky', 'midnight', 'snorlax', 'moss', 'pip', 'lark', 'inky', 'clover', 'puck', 'waffle',
  'maple', 'ember', 'boba', 'soot', 'skipper', 'ayush', 'pipkin', 'bramble',
  'tiger', 'lion', 'wolf', 'capybara', 'persian', 'sphynx', 'bengal', 'ragdoll',
  'munchkin', 'shorthair', 'bobtail', 'fold', 'spitz', 'collie', 'terrier', 'hermit',
  'frog', 'axolotl', 'pug', 'dachshund', 'retriever', 'hamster',
];

test('gallery labels cover each public pet identifier exactly once', () => {
  assert.deepEqual([...petNames].sort(), [...pets].sort());
  assert.deepEqual(Object.keys(petLabels), petNames);
  assert.equal(new Set(Object.values(petLabels)).size, petNames.length);
  assert.ok(Object.isFrozen(petLabels) && Object.isFrozen(petNames));
  assert.equal(petLabels.midnight, 'Midnight');
  assert.equal(petLabels.collie, 'Border Collie');
  assert.equal(petLabels.bobtail, 'Japanese Bobtail');
});

test('every pet draws continuous paths in both styles without a DOM or sprite sheet', () => {
  const recorder = () => {
    const path = [];
    let depth = 0;
    const gradient = { addColorStop() {} };
    const c = new Proxy({}, {
      get(_, op) {
        if (op === 'createLinearGradient') return () => gradient;
        if (op === 'globalAlpha') return 1;
        if (op === 'drawImage') throw Error('unexpected raster image');
        return (...args) => {
          if (op === 'save') depth++;
          if (op === 'restore') depth--;
          if (depth < 0 || args.some(x => typeof x === 'number' && !Number.isFinite(x)))
            throw Error('invalid canvas state or geometry at ' + String(op));
          path.push(op,...args);
        };
      },
    });
    return { c, result() { assert.equal(depth,0); assert.ok(path.includes('fill')); return path; } };
  };
  for (const name of pets) {
    const scene = createMotion();
    const frame = variant => {
      const rec = recorder();
      drawCompanion(rec.c, scene.pose, name, variant);
      return rec.result();
    };
    assert.notDeepEqual(frame('original'),frame('anime'), name + ' styles');
    for (const variant of ['original','anime']) {
      let last = frame(variant);
      for (let i = 0; i < 32; i++) {
        const angle = i / 16 * Math.PI;
        scene.step(1/120,{ vx:280*Math.cos(angle),vy:280*Math.sin(angle),dx:40,dy:22,
          size:85,speed:1,action:null,age:0,pressed:false,dragging:false,side:1 });
        const next = frame(variant);
        assert.notDeepEqual(next,last,name + ' repeated a moving pose');
        last = next;
      }
    }
  }
});
