import assert from 'node:assert/strict';
import { test } from 'node:test';
import { luma, normalizeLook, tint } from '../art/look.js';
import { drawCompanion, normalizeLook as normalizeArt } from '../art/companions.js';
import { createMotion } from '../art/motion.js';

test('look validation accepts attribute strings and numeric scales without altering the input', () => {
  assert.equal(normalizeArt, normalizeLook);
  const input = Object.freeze({ coatColor: ' #80Ac25 ', eyeColor: '#000000', earColor: '#FFFFFF',
    eyeSize: '1.135', earSize: .98, ignored: true });
  const expected = { coatColor: '#80ac25', eyeColor: '#000000', earColor: '#ffffff',
    eyeSize: 1.135, earSize: .98 };
  assert.deepEqual(normalizeLook(input), expected);
  assert.deepEqual(normalizeLook(expected), expected);
  assert.equal(normalizeLook({ eyeSize: 0 }).eyeSize, .75);
  assert.equal(normalizeLook({ earSize: '1.5' }).earSize, 1.25);
});

test('empty and invalid look settings keep the original proportions and palette', () => {
  const plain = { coatColor: undefined, eyeColor: undefined, earColor: undefined, eyeSize: 1, earSize: 1 };
  for (const value of [null, undefined, {}, '', '  ', true, [], NaN, Infinity, '#abc', '#11223344',
    'red', 'rgb(1,2,3)', '#12345g', '12px']) {
    assert.deepEqual(normalizeLook({ coatColor: value, eyeColor: value, earColor: value,
      eyeSize: value, earSize: value }), plain);
  }
  assert.deepEqual(normalizeLook(), plain);
  assert.deepEqual(normalizeLook(null), plain);
});

test('palette tinting preserves alpha and orders swatches around the requested colour', () => {
  assert.equal(luma('#ffffff'), 255);
  assert.equal(luma('#000000'), 0);
  assert.equal(luma('#888888'), 136);
  const target = '#4080c0';
  assert.equal(tint('#888', target, '#888888'), target);
  assert.equal(tint('#1234', target), target + '44');
  assert.equal(tint('#ffffff88', target, '#888'), '#ffffff88');
  assert.equal(tint('#000', target, '#888'), '#000000');
  assert.equal(tint('#444', target, '#888'), '#204060');
  assert.equal(tint('#ccc', target, '#888'), '#adc9e4');
  for (const invalid of [undefined, {}, [target], '#fff', '#12345678', 'red']) {
    assert.equal(tint('#abcd', invalid, '#abc'), '#abcd');
  }
});

test('anime irises use the requested colour while a default look remains unchanged', () => {
  const scene = createMotion();
  function stops(look) {
    const list = [];
    const c = new Proxy({
      createLinearGradient() { return { addColorStop(t, color) { list.push([t, color]); } }; },
    }, { get: (obj, key) => obj[key] ?? (() => {}) });
    const pose = Object.freeze({ ...scene.pose, look });
    drawCompanion(c, pose, 'midnight', 'anime');
    return list;
  }
  assert.deepEqual(stops({}), stops());
  assert.deepEqual(stops({ eyeColor: '#ggff00', eyeSize: 'big' }), stops());
  const custom = stops({ eyeColor: '#00CaFe' });
  assert.ok(custom.some(([t, hex]) => t === .68 && hex === '#00cafe'));
});
