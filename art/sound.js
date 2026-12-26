// Short renders from Moss's 24 kHz desktop mixer. Related pets share a
// voice, with a small pitch difference for their size and temperament.
const profiles = {
  midnight: ['mrow', 1], soot: ['mrow', 1.06], snorlax: ['mew', 1],
  tiger: ['mrow', .86], lion: ['mrow', .79], persian: ['mew', .92],
  sphynx: ['mew', 1.08], bengal: ['mew', 1.04], ragdoll: ['mew', .89],
  munchkin: ['mew', 1.14], shorthair: ['mew', .97], bobtail: ['mew', 1.02], fold: ['mew', .95],
  pip: ['dog', 1], spitz: ['dog', 1.1], collie: ['dog', .94], terrier: ['dog', 1.14],
  pug: ['dog', .91], dachshund: ['dog', 1.06], retriever: ['dog', .86],
  wolf: ['fox', .79], ember: ['fox', 1], bramble: ['hedgehog', 1], clover: ['rabbit', 1],
  pipkin: ['mouse', 1], hamster: ['mouse', .87], boba: ['panda', 1], maple: ['bear', 1],
  moss: ['bean', 1], lark: ['bird', 1], ayush: ['finch', 1], puck: ['penguin', 1],
  ducky: ['duck', 1.06], waffle: ['duck', 1], skipper: ['aviator', 1],
  inky: ['octopus', 1], axolotl: ['octopus', 1.16], capybara: ['capybara', 1],
  frog: ['frog', 1], hermit: ['shell', 1],
};

const gestures = {
  left: 'paw-left', right: 'paw-right', both: 'paw-both',
  bat: 'yarn-bat', throw: 'yarn-throw', jump: 'jump', roll: 'roll', dance: 'dance', dizzy: 'dizzy',
};

export function createSounds() {
  // Keep at most four clips sounding. Contact, toy and voice can overlap,
  // but a new movement replaces the old one (including a pending landing).
  const tracks = new Map();
  let stroke = 0;
  return {
    play(pet, cue) {
      if (!Object.hasOwn(profiles, pet) || typeof Audio === 'undefined') return;
      const [voice, pitch] = profiles[pet];
      const cat = voice === 'mew' || voice === 'mrow';
      const paw = cue === 'left' || cue === 'right' || cue === 'both';
      const vocal = cue === 'pat' || cue === 'speak' || cue === 'wave';
      if (!vocal && !Object.hasOwn(gestures, cue)) return;
      const toy = cue === 'throw' || cue === 'bat';
      const group = vocal ? 'voice' : paw ? 'paw' : toy ? 'toy' : 'movement';
      const now = performance.now();
      const previous = tracks.get(group);
      if (previous && (paw || vocal || previous.cue === cue) && now < previous.next) return;

      let file = gestures[cue];
      if (cue === 'pat') file = cat ? ['cat-pat', 'cat-purr', 'cat-pat-2'][stroke++ % 3] : 'pat-' + voice;
      if (cue === 'wave') file = cat ? 'cat-trill' : voice;
      if (cue === 'speak') file = voice;
      if (cue === 'dizzy' && cat) file = 'cat-dizzy';

      previous?.audio.pause();
      const audio = new Audio(new URL(`../sounds/${file}.mp3`, import.meta.url).href);
      audio.preservesPitch = false;
      audio.playbackRate = (vocal || paw ? pitch : 1) * (.97 + .06 * Math.random());
      audio.volume = (.43 + .05 * Math.random()) * (cue === 'wave' && !cat ? .72 : 1);
      const gap = paw ? 95 : vocal ? 480 : cue === 'dizzy' ? 1150 : 170;
      tracks.set(group, { audio, cue, next: now + gap });
      // Playback can be denied until the visitor interacts with the page.
      // Drop that attempt instead of replaying a stale sound on their next tap.
      void audio.play().catch(() => {
        if (tracks.get(group)?.audio === audio) tracks.delete(group);
      });
    },
    pause() {
      for (const { audio } of tracks.values()) audio.pause();
      tracks.clear();
      stroke = 0;
    },
  };
}
