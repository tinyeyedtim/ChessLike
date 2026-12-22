/** Music with crossfades, and sound effects made on the spot. */
import { settings } from './store';

export type Cue = 'menu' | 'battle' | 'shop' | 'underboss' | 'fog' | 'boss' | 'last_king' | 'victory' | 'death';
const VARIATIONS = ['battle-aria', 'battle-02', 'battle-03', 'battle-07', 'battle-09', 'battle-13', 'battle-15', 'battle-19', 'battle-21'];

let ctx: AudioContext | null = null;
let musicBus: GainNode, sfxBus: GainNode, muffle: BiquadFilterNode, hum: GainNode;
interface Deck { el: HTMLAudioElement; g: GainNode; name: string }
let decks: Deck[] = [];
let on = 0;
let cue: Cue | '' = '';
let level = 1;
let bag: string[] = [];
let lastTrack = '';
let beat = 0;
let paused = false;
let token = 0;

/** Must be called from a tap or key press, because browsers block sound before that. */
export function wake(): void {
  if (ctx) {
    void ctx.resume();
    return;
  }
  try {
    ctx = new AudioContext();
  } catch {
    return;
  }
  void ctx.resume();
  const master = ctx.createDynamicsCompressor();
  master.connect(ctx.destination);
  musicBus = ctx.createGain();
  sfxBus = ctx.createGain();
  hum = ctx.createGain();
  muffle = ctx.createBiquadFilter();
  muffle.type = 'lowpass';
  muffle.frequency.value = 20000;
  musicBus.connect(muffle).connect(master);
  sfxBus.connect(master);
  hum.connect(sfxBus);
  decks = [0, 1].map(() => {
    const el = new Audio();
    el.preload = 'auto';
    const g = ctx!.createGain();
    g.gain.value = 0;
    ctx!.createMediaElementSource(el).connect(g).connect(musicBus);
    const d: Deck = { el, g, name: '' };
    // Start the next pass just before the end, so loops have no gap.
    el.addEventListener('timeupdate', () => {
      if (decks[on] !== d || !cue || !el.duration || cue === 'victory' || cue === 'death') return;
      if (el.duration - el.currentTime < 1.6 && el.duration > 8) start(next(cue), 1.4);
    });
    el.addEventListener('ended', () => {
      if (decks[on] === d && cue && cue !== 'victory' && cue !== 'death') start(next(cue), 0.05);
    });
    return d;
  });
  levels();
}
export function levels(): void {
  if (!ctx) return;
  const t = ctx.currentTime;
  musicBus.gain.setTargetAtTime(settings.mute ? 0 : settings.music * settings.music * level * (paused ? 0.5 : 1), t, 0.15);
  sfxBus.gain.setTargetAtTime(settings.mute ? 0 : settings.sfx, t, 0.02);
}
export function setPaused(p: boolean): void {
  paused = p;
  levels();
}
function next(c: Cue): string {
  if (c !== 'battle') return c;
  if (!bag.length) {
    bag = VARIATIONS.slice().sort(() => Math.random() - 0.5);
    if (bag[0] === lastTrack) bag.push(bag.shift()!);
  }
  return bag.shift()!;
}
function start(name: string, fade: number): void {
  if (!ctx) return;
  lastTrack = name;
  const old = decks[on]!;
  on = 1 - on;
  const d = decks[on]!;
  d.name = name;
  d.el.src = `./music/${name}.mp3`;
  const t = ctx.currentTime;
  for (const [k, to] of [[old, 0], [d, 1]] as const) {
    k.g.gain.cancelScheduledValues(t);
    k.g.gain.setValueAtTime(k.g.gain.value, t);
    k.g.gain.linearRampToValueAtTime(to, t + Math.max(0.02, fade));
  }
  const my = ++token;
  setTimeout(() => my === token && old.el.pause(), fade * 1000 + 80);
  d.el.play().catch(() => undefined);
}
/** Changes the music. The same cue keeps playing without restarting. */
export function music(c: Cue | '', o: { fade?: number; level?: number } = {}): void {
  level = o.level ?? 1;
  levels();
  if (c === cue) return;
  cue = c;
  if (!ctx) return;
  if (c) start(next(c), o.fade ?? 1);
  else hush(o.fade ?? 1);
}
function hush(fade: number): void {
  const t = ctx!.currentTime;
  for (const d of decks) {
    d.g.gain.cancelScheduledValues(t);
    d.g.gain.setValueAtTime(d.g.gain.value, t);
    d.g.gain.linearRampToValueAtTime(0, t + Math.max(0.02, fade));
  }
  const my = ++token;
  setTimeout(() => my === token && decks.forEach((d) => d.el.pause()), fade * 1000 + 80);
}
export const nowPlaying = (): { cue: string; track: string } => ({ cue, track: decks[on]?.name ?? '' });

/** Low health: the music dulls and a quiet heartbeat starts. */
export function danger(yes: boolean): void {
  if (!ctx) return;
  muffle.frequency.setTargetAtTime(yes ? 900 : 20000, ctx.currentTime, 0.4);
  clearInterval(beat);
  beat = 0;
  if (!yes) return;
  const thump = (): void => {
    if (!ctx || paused || document.hidden) return;
    for (const [d, v] of [[0, 0.35], [0.24, 0.22]] as const) tone(58, 38, d, 0.16, v, 'sine', hum);
  };
  thump();
  beat = window.setInterval(thump, 1150);
}
export function drive(yes: boolean): void {
  for (const d of decks) d.el.playbackRate = yes ? 1.07 : 1;
}

// ---------------------------------------------------------------- Sound effects
function tone(f0: number, f1: number, at: number, len: number, vol: number, type: OscillatorType = 'sine', to: AudioNode = sfxBus): void {
  const t = ctx!.currentTime + at;
  const o = ctx!.createOscillator();
  const g = ctx!.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0004, t + len);
  o.connect(g).connect(to);
  o.start(t);
  o.stop(t + len + 0.03);
}
let hiss: AudioBuffer | null = null;
function noise(at: number, len: number, vol: number, freq: number, q = 1, type: BiquadFilterType = 'bandpass', sweep = freq): void {
  if (!hiss) {
    hiss = ctx!.createBuffer(1, ctx!.sampleRate * 2, ctx!.sampleRate);
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ctx!.currentTime + at;
  const s = ctx!.createBufferSource();
  s.buffer = hiss;
  const f = ctx!.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(freq, t);
  f.frequency.exponentialRampToValueAtTime(sweep, t + len);
  f.Q.value = q;
  const g = ctx!.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0004, t + len);
  s.connect(f).connect(g).connect(sfxBus);
  s.start(t, Math.random());
  s.stop(t + len + 0.02);
}
/** A plucked string or bell, by note number (60 is middle C). */
const note = (n: number, at: number, len: number, vol: number): void => {
  const f = 440 * 2 ** ((n - 69) / 12);
  tone(f, f, at, len, vol, 'triangle');
  tone(f * 2, f * 2, at, len * 0.6, vol * 0.35);
  tone(f * 3, f * 3, at, len * 0.3, vol * 0.14);
};
const brass = (n: number, at: number, len: number, vol: number): void => {
  const f = 440 * 2 ** ((n - 69) / 12);
  for (const d of [1, 1.004, 2.002]) tone(f * d, f * d * 0.998, at, len, vol * (d > 1.5 ? 0.25 : 0.5), 'sawtooth');
};
const FX = {
  click: () => noise(0, 0.05, 0.25, 2400, 2),
  page: () => { noise(0, 0.28, 0.35, 900, 0.8, 'bandpass', 4200); noise(0.16, 0.12, 0.2, 2600, 1); },
  book: () => { tone(120, 50, 0, 0.35, 0.5); noise(0, 0.5, 0.4, 500, 0.7, 'bandpass', 3000); },
  pick: () => { noise(0, 0.05, 0.2, 1500, 2); tone(420, 560, 0, 0.06, 0.1); },
  place: () => { tone(190, 90, 0, 0.12, 0.5); noise(0, 0.06, 0.45, 900, 1.2); },
  capture: () => { tone(150, 55, 0, 0.22, 0.65); noise(0, 0.16, 0.6, 700, 0.8); noise(0.05, 0.22, 0.25, 2200, 1.5, 'bandpass', 700); },
  check: () => { note(64, 0, 0.5, 0.28); note(70, 0.02, 0.6, 0.26); },
  damage: () => { tone(110, 40, 0, 0.4, 0.8); noise(0, 0.3, 0.5, 320, 0.7); tone(240, 90, 0, 0.2, 0.25, 'square'); },
  hurt: () => { tone(90, 34, 0, 0.55, 0.9); noise(0, 0.35, 0.5, 240, 0.7); },
  heal: () => [72, 76, 79, 84].forEach((n, i) => note(n, i * 0.07, 0.5, 0.18)),
  card: () => { noise(0, 0.14, 0.3, 1800, 1.4, 'bandpass', 5200); note(79, 0.05, 0.4, 0.12); },
  gold: () => [84, 88, 91, 96, 100].forEach((n, i) => note(n, i * 0.05, 0.7, 0.11)),
  coin: () => { note(93, 0, 0.18, 0.18); note(98, 0.07, 0.35, 0.18); },
  no: () => { tone(150, 120, 0, 0.12, 0.3, 'triangle'); tone(120, 95, 0.1, 0.16, 0.3, 'triangle'); },
  freeze: () => { [91, 96, 103].forEach((n, i) => note(n, i * 0.04, 0.5, 0.1)); noise(0, 0.3, 0.14, 6000, 3); },
  boom: () => { tone(80, 24, 0, 0.7, 1); noise(0, 0.5, 0.8, 200, 0.6, 'lowpass'); },
  promo: () => [67, 72, 76, 79].forEach((n, i) => brass(n, i * 0.08, 0.35, 0.12)),
  reveal: () => { noise(0, 1.1, 0.5, 200, 0.6, 'bandpass', 5000); [48, 55, 60, 64, 67, 72].forEach((n, i) => note(n, 0.1 + i * 0.05, 1.6, 0.16)); },
  tick: () => tone(900, 700, 0, 0.04, 0.2, 'square'),
  win: () => { [60, 64, 67, 72].forEach((n, i) => brass(n, i * 0.13, 0.32, 0.17)); [60, 67, 72, 76].forEach((n) => brass(n, 0.55, 1.1, 0.11)); },
  bigwin: () => {
    [55, 60, 64, 67].forEach((n, i) => brass(n, i * 0.12, 0.3, 0.18));
    [[53, 60, 65, 69], [55, 62, 67, 71], [48, 60, 64, 67, 72, 76]].forEach((c, i) => c.forEach((n) => brass(n, 0.6 + i * 0.42, i === 2 ? 1.9 : 0.42, 0.1)));
    [84, 88, 91, 96].forEach((n, i) => note(n, 1.5 + i * 0.09, 1.2, 0.13));
    for (let i = 0; i < 5; i++) tone(75, 40, 0.6 + i * 0.21, 0.25, 0.5);
  },
  lose: () => { [60, 56, 53, 48].forEach((n, i) => brass(n, i * 0.24, 0.5, 0.12)); tone(60, 26, 0.9, 1.3, 0.8); },
};
export type Sfx = keyof typeof FX;
export function sfx(k: Sfx): void {
  if (!ctx || settings.mute || !settings.sfx || document.hidden) return;
  FX[k]();
}
if (typeof document !== 'undefined')
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) void ctx.suspend();
    else void ctx.resume();
  });
