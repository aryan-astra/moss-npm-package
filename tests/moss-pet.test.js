import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('server-side import exposes the pet controls without a DOM', async () => {
  const { MossPet } = await import('@aryan-astra/moss-pet');
  for (const method of ['play', 'follow', 'pause', 'resume', 'home', 'toss']) {
    assert.equal(typeof MossPet.prototype[method], 'function', method);
  }
  for (const attribute of [
    'pet', 'variant', 'size', 'mode', 'speed', 'hue', 'paused', 'reduced-motion', 'asset-base', 'yarn', 'sound', 'home-y',
  ]) {
    assert.ok(MossPet.observedAttributes.includes(attribute), attribute);
  }
});

const pets = [
  'snorlax', 'moss', 'pip', 'lark', 'inky', 'clover', 'puck', 'waffle',
  'maple', 'ember', 'boba', 'soot', 'skipper', 'ayush', 'pipkin', 'bramble',
];

for (const variant of ['original', 'anime']) {
  test(`every ${variant} pet has a transparent 8 × 8 WebP sprite sheet`, () => {
    for (const pet of pets) {
      const name = `${pet}-${variant}.webp`;
      const url = import.meta.resolve(`@aryan-astra/moss-pet/assets/${name}`);
      const sheet = readFileSync(new URL(url));
      assert.equal(sheet.toString('latin1', 0, 4), 'RIFF', name);
      assert.equal(sheet.readUInt32LE(4), sheet.length - 8, name);
      assert.equal(sheet.toString('latin1', 8, 16), 'WEBPVP8X', name);
      assert.equal(sheet.readUInt32LE(16), 10, name);
      assert.ok(sheet[20] & 0x10, `${name} lacks transparency`);

      // VP8X stores each canvas dimension minus one in three little-endian bytes.
      const width = sheet.readUIntLE(24, 3) + 1;
      const height = sheet.readUIntLE(27, 3) + 1;
      assert.equal(width, 8 * 192, name);
      assert.equal(height, width, name);
    }
  });
}
