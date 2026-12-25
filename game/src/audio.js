// Tiny synthesized soundscape: birdsong arpeggios by day, crickets at dusk,
// and soft chimes for shards, lanterns and sword swings. No audio files.
let ctx = null, master = null, nextNote = 0, step = 0;
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659];
const MELODY = [0, 2, 4, 7, 4, 5, 4, 2, 0, 2, 4, 4, 2, 1, 2, -1];

export function startAudio() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = .16; master.connect(ctx.destination);
  } catch { ctx = null; }
}
function tone(freq, dur = .35, type = 'sine', vol = .5, slide = 0) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), now = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, now);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), now + dur);
  g.gain.setValueAtTime(vol, now);
  g.gain.exponentialRampToValueAtTime(.001, now + dur);
  o.connect(g); g.connect(master); o.start(now); o.stop(now + dur);
}
export function musicTick(dusk) {
  if (!ctx || ctx.currentTime < nextNote) return;
  nextNote = ctx.currentTime + .42;
  const note = MELODY[step++ % MELODY.length];
  if (note >= 0) tone(SCALE[note] * (dusk > .5 ? .5 : 1), .8, 'triangle', .22);
  if (step % 8 === 0) tone(131, 1.6, 'sine', .16);
  if (dusk > .55 && step % 3 === 0) tone(4200 + Math.sin(step) * 300, .07, 'sine', .05);
}
export const sfx = {
  shard: () => { tone(1047, .3, 'sine', .4); setTimeout(() => tone(1568, .45, 'sine', .35), 90); },
  lantern: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, .9, 'triangle', .4), i * 130)),
  swing: () => tone(880, .16, 'sawtooth', .08, -620),
  hit: () => tone(190, .18, 'square', .22, -90),
  hurt: () => tone(240, .3, 'square', .25, -140),
  talk: () => tone(660, .12, 'sine', .25),
  win: () => [392, 523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => tone(f, 1.2, 'triangle', .42), i * 170)),
};
