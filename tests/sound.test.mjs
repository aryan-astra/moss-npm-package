import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { test } from 'node:test';
import { petNames } from '../art/companions.js';
import { createSounds } from '../art/sound.js';

function listen(t) {
  const played = [];
  const original = globalThis.Audio;
  t.after(() => {
    if (original === undefined) delete globalThis.Audio;
    else globalThis.Audio = original;
  });
  globalThis.Audio = class {
    constructor(url) { this.url = new URL(url); }
    play() { played.push(this); return Promise.resolve(); }
    pause() { this.stopped = true; }
  };
  return played;
}

test('every pet resolves its calls and contacts to shipped MP3s', t => {
  const played = listen(t);
  const player = createSounds();
  assert.equal(played.length, 0);
  for (const pet of petNames) {
    for (const cue of ['speak', 'pat', 'wave', 'left', 'right', 'both', 'jump', 'dizzy', 'roll', 'dance', 'throw', 'bat']) {
      const count = played.length;
      player.play(pet, cue);
      assert.equal(played.length, count + 1, pet + ' ' + cue);
      const clip = played.at(-1);
      assert.ok(statSync(clip.url).size > 500);
      assert.ok(clip.volume > 0 && clip.volume <= .48);
      player.pause();
      assert.ok(clip.stopped);
    }
  }
});

test('paws leave the voice playing, fast clicks coalesce and mute clears all tracks', t => {
  const played = listen(t);
  const player = createSounds();
  player.play('midnight', 'busy');
  player.play('midnight', 'idle');
  player.play('midnight', 'pat');
  player.play('midnight', 'both');
  player.play('midnight', 'left');
  assert.deepEqual(played.map(a => a.url.pathname.split('/').pop()), ['cat-pat.mp3', 'paw-both.mp3']);
  assert.ok(played.every(a => !a.stopped));
  player.pause();
  assert.ok(played.every(a => a.stopped));
  player.play('midnight', 'left');
  assert.equal(played.length, 3);
});

test('a new movement replaces the pending landing and a bat can immediately follow a toss', t => {
  const played = listen(t);
  const player = createSounds();
  for (const cue of ['jump', 'throw', 'pat', 'left', 'roll', 'bat']) player.play('midnight', cue);
  assert.equal(played.length, 6);
  assert.deepEqual(played.map(a => !!a.stopped), [true, true, false, false, false, false]);
});

test('a browser autoplay denial cannot block the next real interaction', async t => {
  const played = listen(t);
  const player = createSounds();
  const play = t.mock.method(globalThis.Audio.prototype, 'play');
  play.mock.mockImplementationOnce(() => Promise.reject(new DOMException('Autoplay', 'NotAllowedError')));
  player.play('midnight', 'wave');
  await Promise.resolve();
  assert.equal(played.length, 0);
  player.play('midnight', 'speak');
  assert.equal(played.length, 1);
  assert.ok(played[0].url.pathname.endsWith('/mrow.mp3'));
});

test('three successive pats vary the chirrup and purr', t => {
  const played = listen(t);
  let now = 0;
  t.mock.method(performance, 'now', () => now);
  const player = createSounds();
  for (let i = 0; i < 3; i++) {
    player.play('midnight', 'pat');
    now += 2000;
  }
  assert.equal(new Set(played.map(a => a.url.href)).size, 3);
  for (const clip of played) assert.ok(statSync(clip.url).size > 500);
});
