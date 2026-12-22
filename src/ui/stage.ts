/** The living picture behind everything: backgrounds, candlelight, drifting things and the color flood. */
import { Application, Assets, Container, Graphics, Sprite, Texture } from 'pixi.js';
import { $ } from './dom';
import { settings } from './store';

export const app = new Application();
export const boardLayer = new Container();
const back = new Container();
const air = new Container();
export const glow: { tex: Texture } = { tex: Texture.EMPTY };

interface Look {
  /** Color of the single strong tint, for underbosses. */
  tint?: string;
  /** How much color shows, 0 to 1. */
  color: number;
}
let sceneName = '';
let look: Look = { color: 1 };
let shape = '';
let ink: Sprite | null = null;
let spot: Sprite | null = null;
let color: Sprite | null = null;
let mask: Graphics | null = null;
let floodAt = -1;
let floodDone: (() => void) | null = null;
let floodFrom = { x: 0.5, y: 0.4 };
export const onFlood: ((t: number) => void)[] = [];
let shakeAmt = 0;
let turn = 0;
export let sceneReady: Promise<void> = Promise.resolve();

export async function initStage(): Promise<void> {
  await app.init({ resizeTo: window, background: '#1a1310', antialias: true, autoDensity: true, resolution: Math.min(window.devicePixelRatio || 1, settings.low ? 1 : 2), preference: 'webgl', powerPreference: 'high-performance' });
  $('stage').append(app.canvas);
  app.stage.addChild(back, air, boardLayer);
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,.38)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  glow.tex = Texture.from(c);
  app.ticker.add((t) => frame(t.deltaMS / 1000));
  app.renderer.on('resize', () => void refit());
}

const wideNow = (): string => (app.screen.width >= app.screen.height * 0.95 ? 'wide' : 'tall');
const file = (v: string): string => `./art/scenes/${sceneName}-${shape}-${v}.webp`;
const hasInk = (n: string): boolean => /^(desk|under|boss|death)/.test(n);
const hasColor = (n: string): boolean => !n.startsWith('under') && n !== 'death';

/** Changes the background, fading from the last one. */
export function setScene(name: string, l: Look): Promise<void> {
  if (name === sceneName && shape === wideNow() && l.color === look.color && l.tint === look.tint) return sceneReady;
  sceneName = name;
  look = l;
  shape = wideNow();
  sceneReady = load(++turn);
  return sceneReady;
}
async function load(my: number): Promise<void> {
  const get = (v: string, yes: boolean): Promise<Texture | null> => (yes ? Assets.load<Texture>(file(v)).catch(() => null) : Promise.resolve(null));
  const needInk = hasInk(sceneName) && (look.color < 1 || sceneName.startsWith('boss'));
  const [a, b, c] = await Promise.all([get('ink', needInk || !hasColor(sceneName)), get('spot', !!look.tint), get('color', hasColor(sceneName) && (look.color > 0 || sceneName.startsWith('boss')))]);
  if (my !== turn) return;
  const old = back.children.slice();
  const box = new Container();
  const mk = (t: Texture | null): Sprite | null => {
    if (!t) return null;
    const s = new Sprite(t);
    s.anchor.set(0.5);
    box.addChild(s);
    return s;
  };
  ink = mk(a);
  spot = mk(b);
  color = mk(c);
  mask = null;
  floodAt = -1;
  floodDone?.();
  floodDone = null;
  if (spot) {
    spot.tint = look.tint!;
    spot.blendMode = 'multiply';
    spot.alpha = 0.95;
  }
  if (color && ink) color.alpha = look.color;
  back.addChild(box);
  place();
  if (old.length) {
    box.alpha = 0;
    fades.push({ box, old, t: 0 });
  }
  fillAir();
}
const fades: { box: Container; old: Container[]; t: number }[] = [];

/** Color spreads over the ink from one point, like wet paint. */
export function flood(x: number, y: number): Promise<void> {
  floodFrom = { x, y };
  look = { ...look, color: 1 };
  if (!color) return Promise.resolve();
  color.alpha = 1;
  if (settings.low) {
    onFlood.forEach((f) => f(1));
    return Promise.resolve();
  }
  mask = new Graphics();
  back.addChild(mask);
  color.mask = mask;
  floodAt = 0;
  return new Promise((ok) => (floodDone = ok));
}
export const floodRadius = (): number => (floodAt < 0 ? Infinity : floodAt ** 1.7 * Math.hypot(app.screen.width, app.screen.height) * 1.15);
export const floodCenter = (): { x: number; y: number } => ({ x: floodFrom.x, y: floodFrom.y });

async function refit(): Promise<void> {
  if (sceneName && wideNow() !== shape) {
    shape = wideNow();
    sceneReady = load(++turn);
    await sceneReady;
  }
  place();
}
function place(): void {
  const { width: w, height: h } = app.screen;
  for (const s of [ink, spot, color]) {
    if (!s) continue;
    s.position.set(w / 2, h / 2);
    s.scale.set(Math.max(w / s.texture.width, h / s.texture.height) * 1.03);
  }
}
export function shake(n: number): void {
  if (settings.shake && !settings.low) shakeAmt = Math.max(shakeAmt, n);
}

// ---------------------------------------------------------------- Things in the air
interface Mote { s: Sprite; vx: number; vy: number; p: number; life: number; a: number }
let motes: Mote[] = [];
const AIR: Record<string, { c: number[]; n: number; vy: number; size: number; a: number }> = {
  desk: { c: [0xf0e6cc], n: 16, vy: -5, size: 5, a: 0.35 }, under: { c: [0xf0e6cc], n: 16, vy: -5, size: 5, a: 0.35 },
  'boss-winter': { c: [0xffffff], n: 60, vy: 42, size: 8, a: 0.9 }, 'boss-tide': { c: [0xbdfbe8], n: 26, vy: 90, size: 5, a: 0.7 },
  'boss-moth': { c: [0xffe0a0, 0xc9a8ff], n: 34, vy: -12, size: 11, a: 0.75 }, 'boss-clockwork': { c: [0xffc860], n: 34, vy: -46, size: 6, a: 0.9 },
  'boss-butcher': { c: [0xffb060], n: 26, vy: -34, size: 6, a: 0.8 }, 'boss-beggar': { c: [0xf6e6a0, 0xffffff], n: 30, vy: 12, size: 7, a: 0.7 },
  'boss-puppet': { c: [0xf2c14e, 0x3aa6a0, 0xffffff], n: 34, vy: 22, size: 8, a: 0.85 }, 'boss-blind': { c: [0xd9c6ff, 0xffe6a0], n: 34, vy: -8, size: 8, a: 0.7 },
  'boss-mirror': { c: [0xffd27a, 0x9fb4ff], n: 44, vy: -16, size: 8, a: 0.85 }, 'boss-twins': { c: [0xffe08a, 0x9fbcff], n: 34, vy: -12, size: 8, a: 0.8 },
  shop: { c: [0xffd890], n: 18, vy: -7, size: 6, a: 0.45 }, menu: { c: [0xffd890], n: 22, vy: -8, size: 6, a: 0.5 }, map: { c: [0xffffff], n: 10, vy: -4, size: 5, a: 0.3 },
  win: { c: [0xffe48a, 0xffffff, 0xf0a030], n: 70, vy: 60, size: 9, a: 0.95 }, death: { c: [0xa8a6a4], n: 22, vy: 14, size: 5, a: 0.4 },
};
function fillAir(): void {
  air.removeChildren().forEach((c) => c.destroy());
  motes = [];
  if (settings.low) return;
  const key = Object.keys(AIR).filter((k) => sceneName.startsWith(k)).sort((a, b) => b.length - a.length)[0];
  if (!key) return;
  const o = AIR[key]!;
  for (let i = 0; i < o.n; i++) {
    const s = new Sprite(glow.tex);
    s.anchor.set(0.5);
    s.tint = o.c[i % o.c.length]!;
    s.blendMode = 'add';
    s.scale.set((o.size * (0.5 + Math.random())) / 64);
    s.position.set(Math.random() * app.screen.width, Math.random() * app.screen.height);
    air.addChild(s);
    motes.push({ s, vx: (Math.random() - 0.5) * 14, vy: o.vy * (0.6 + Math.random() * 0.8), p: Math.random() * 7, life: Math.random() * 7, a: o.a });
  }
}
let T0 = 0;
function frame(dt: number): void {
  dt = Math.min(dt, 0.05);
  T0 += dt;
  const { width: w, height: h } = app.screen;
  for (let i = fades.length - 1; i >= 0; i--) {
    const f = fades[i]!;
    f.t += dt / 0.7;
    f.box.alpha = Math.min(1, f.t);
    if (f.t >= 1) {
      f.old.forEach((o) => !o.destroyed && o.destroy({ children: true }));
      fades.splice(i, 1);
    }
  }
  if (!settings.low) {
    // The page breathes, and candlelight flickers.
    const sx = Math.sin(T0 * 0.21) * w * 0.004;
    const sy = Math.cos(T0 * 0.17) * h * 0.004;
    for (const s of [ink, spot, color]) s?.position.set(w / 2 + sx, h / 2 + sy);
    const f = 0.94 + 0.035 * Math.sin(T0 * 7.3) * Math.sin(T0 * 2.9) + 0.025 * Math.sin(T0 * 1.7);
    const v = Math.round(255 * Math.min(1, f + 0.03));
    if (ink) ink.tint = (v << 16) | (v << 8) | v;
    if (color) color.tint = (Math.min(255, v + 4) << 16) | (v << 8) | Math.max(0, v - 5);
    for (const m of motes) {
      m.life += dt;
      m.s.x += (m.vx + Math.sin(m.life * 1.3 + m.p) * 12) * dt;
      m.s.y += m.vy * dt;
      m.s.alpha = m.a * (0.55 + 0.45 * Math.sin(m.life * 2.1 + m.p));
      if (m.s.y < -20) m.s.y = h + 18;
      if (m.s.y > h + 20) m.s.y = -18;
      if (m.s.x < -20) m.s.x = w + 18;
      if (m.s.x > w + 20) m.s.x = -18;
    }
  }
  if (floodAt >= 0) {
    floodAt = Math.min(1, floodAt + dt / 1.7);
    onFlood.forEach((f) => f(floodAt));
    if (mask) {
      mask.clear();
      const R = floodRadius();
      const pts: number[] = [];
      for (let i = 0; i < 56; i++) {
        const t = (i / 56) * Math.PI * 2;
        const r = R * (1 + 0.09 * Math.sin(t * 5 + T0) + 0.06 * Math.sin(t * 11 - T0 * 2) + 0.05 * Math.sin(t * 17));
        pts.push(floodFrom.x + Math.cos(t) * r, floodFrom.y + Math.sin(t) * r);
      }
      mask.poly(pts).fill(0xffffff);
    }
    if (floodAt >= 1) {
      floodAt = -1;
      if (color) color.mask = null;
      mask?.destroy();
      mask = null;
      floodDone?.();
      floodDone = null;
    }
  }
  if (shakeAmt > 0.2) {
    app.stage.position.set((Math.random() - 0.5) * shakeAmt, (Math.random() - 0.5) * shakeAmt);
    shakeAmt *= Math.pow(0.002, dt);
  } else if (shakeAmt) {
    shakeAmt = 0;
    app.stage.position.set(0, 0);
  }
}
