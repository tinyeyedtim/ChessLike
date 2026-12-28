/** The board on screen. It only shows what `known()` allows; it holds no game rules. */
import { Assets, Container, Graphics, Sprite, Text, Texture, type Ticker } from 'pixi.js';
import { stacks } from '../data/upgrades';
import { ICON, UP_ICON } from './icons';
import { app, boardLayer, floodCenter, floodRadius, glow, onFlood, shake } from './stage';
import { paintedUrl } from './paint';
import { settings } from './store';
import type { Piece, PT } from '../engine/types';

const hex = (c: string): number[] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (a: string, b: string, t: number): string => {
  const A = hex(a);
  const B = hex(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i]! - v) * t).toString(16).padStart(2, '0')).join('');
};
const num = (c: string): number => parseInt(c.slice(1), 16);

export interface Palette { light: string; dark: string; frame: string; gold: string }
export const INK: Palette = { light: '#ddd6c7', dark: '#8b8579', frame: '#3d3833', gold: '#a39a86' };
export const PLAIN: Palette = { light: '#efe0bb', dark: '#a68657', frame: '#4d3420', gold: '#d8a83e' };
export const bossPalette = (c: readonly [string, string, string]): Palette => ({ light: mix('#f4e6c4', c[1], 0.16), dark: mix(c[0], c[2], 0.12), frame: mix(c[2], '#120c10', 0.25), gold: '#e2b04a' });
export const underPalette = (c: string): Palette => ({ light: mix('#ddd6c7', c, 0.05), dark: mix('#857f76', c, 0.42), frame: '#36312d', gold: mix('#a39a86', c, 0.6) });

/** Same picture every time, so nothing flickers when it is redrawn. */
function rnd(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}
export const FRAME = 0.46;
/** Round shapes drawn at square size come out blocky, so their points are spelled out. */
const oval = (x: number, y: number, rx: number, ry = rx, n = 28): number[] => Array.from({ length: n * 2 }, (_, i) => (i % 2 ? y + Math.sin(((i >> 1) / n) * 6.2832) * ry : x + Math.cos(((i >> 1) / n) * 6.2832) * rx));

function boardCanvas(N: number, p: Palette, C: number): HTMLCanvasElement {
  const F = C * FRAME;
  const S = Math.round(N * C + 2 * F);
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d')!;
  const r = rnd(77 + N);
  const wob = (n: number): number => (r() - 0.5) * n;
  x.fillStyle = p.frame;
  x.beginPath();
  x.moveTo(2, 4);
  for (let i = 0; i <= 20; i++) x.lineTo((i / 20) * (S - 4) + 2, 2 + r() * 4);
  for (let i = 0; i <= 20; i++) x.lineTo(S - 2 - r() * 4, (i / 20) * (S - 4) + 2);
  for (let i = 20; i >= 0; i--) x.lineTo((i / 20) * (S - 4) + 2, S - 2 - r() * 4);
  for (let i = 20; i >= 0; i--) x.lineTo(2 + r() * 4, (i / 20) * (S - 4) + 2);
  x.fill();
  // Frame: gold rules, a leafy vine and corner flowers
  x.lineCap = 'round';
  const rule = (d: number, w: number, col: string): void => {
    x.strokeStyle = col;
    x.lineWidth = w;
    x.strokeRect(d, d, S - 2 * d, S - 2 * d);
  };
  rule(F * 0.16, C * 0.03, p.gold);
  rule(F - C * 0.035, C * 0.05, p.gold);
  rule(F - C * 0.012, C * 0.018, '#17110e');
  for (let side = 0; side < 4; side++) {
    x.save();
    x.translate(S / 2, S / 2);
    x.rotate((side * Math.PI) / 2);
    x.translate(-S / 2, -S / 2);
    x.strokeStyle = mix(p.gold, p.frame, 0.45);
    x.lineWidth = C * 0.018;
    x.beginPath();
    for (let i = 0; i <= N * 8; i++) x.lineTo(F + (i / (N * 8)) * N * C, F * 0.52 + Math.sin((i / 8) * Math.PI) * F * 0.17);
    x.stroke();
    for (let i = 0; i < N; i++) {
      const cx = F + (i + 1) * C - C * 0.0;
      if (i === N - 1) continue;
      x.fillStyle = mix(p.gold, p.frame, 0.25);
      for (const d of [-1, 1]) {
        x.beginPath();
        x.ellipse(cx + d * C * 0.08, F * 0.52, C * 0.07, C * 0.032, d * 0.5, 0, 7);
        x.fill();
      }
      x.fillStyle = p.gold;
      x.beginPath();
      x.arc(cx, F * 0.52, C * 0.028, 0, 7);
      x.fill();
    }
    const q = F * 0.55;
    x.fillStyle = p.gold;
    for (let k = 0; k < 6; k++) {
      const t = (k / 6) * 6.283;
      x.beginPath();
      x.arc(q + Math.cos(t) * F * 0.2, q + Math.sin(t) * F * 0.2, F * 0.13, 0, 7);
      x.fill();
    }
    x.fillStyle = p.frame;
    x.beginPath();
    x.arc(q, q, F * 0.12, 0, 7);
    x.fill();
    x.restore();
  }
  // Squares: parchment and inked parchment
  for (let y = 0; y < N; y++)
    for (let i = 0; i < N; i++) {
      const dk = (i + y) % 2 === 0;
      const X = F + i * C;
      const Y = F + (N - 1 - y) * C;
      const base = mix(dk ? p.dark : p.light, r() < 0.5 ? '#2a1d14' : '#fff6e0', r() * 0.07);
      const g = x.createRadialGradient(X + C * (0.3 + r() * 0.4), Y + C * (0.3 + r() * 0.4), C * 0.1, X + C / 2, Y + C / 2, C * 0.8);
      g.addColorStop(0, mix(base, '#fff6e0', 0.1));
      g.addColorStop(1, mix(base, '#2a1d14', 0.1));
      x.fillStyle = g;
      x.fillRect(X, Y, C + 0.5, C + 0.5);
      x.save();
      x.beginPath();
      x.rect(X, Y, C, C);
      x.clip();
      x.strokeStyle = dk ? 'rgba(22,15,12,.17)' : 'rgba(80,60,36,.09)';
      x.lineWidth = C * 0.011;
      const gap = C * (dk ? 0.066 : 0.13);
      for (let k = -C; k < C; k += gap) {
        x.beginPath();
        x.moveTo(X + k + wob(2), Y + C);
        x.quadraticCurveTo(X + k + C / 2 + wob(5), Y + C / 2, X + k + C + wob(2), Y);
        x.stroke();
      }
      for (let k = 0; k < 9; k++) {
        x.fillStyle = `rgba(40,28,18,${0.05 + r() * 0.12})`;
        x.beginPath();
        x.arc(X + r() * C, Y + r() * C, C * 0.004 + r() * r() * C * 0.022, 0, 7);
        x.fill();
      }
      x.restore();
    }
  x.strokeStyle = 'rgba(24,17,13,.6)';
  x.lineWidth = C * 0.014;
  for (let i = 0; i <= N; i++) {
    x.beginPath();
    for (let k = 0; k <= N * 2; k++) x.lineTo(F + i * C + wob(1.6), F + (k * C) / 2);
    x.stroke();
    x.beginPath();
    for (let k = 0; k <= N * 2; k++) x.lineTo(F + (k * C) / 2, F + i * C + wob(1.6));
    x.stroke();
  }
  x.fillStyle = mix(p.gold, '#fff6e0', 0.35);
  x.font = `700 ${C * 0.2}px Almendra, Georgia, serif`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  for (let i = 0; i < N; i++) {
    const mid = F + (i + 0.5) * C;
    for (const [t, tx, ty] of [[String.fromCharCode(97 + i), mid, S - F * 0.52], [String(N - i), F * 0.52, mid]] as const) {
      x.save();
      x.lineWidth = C * 0.06;
      x.strokeStyle = p.frame;
      x.strokeText(t, tx, ty);
      x.fillText(t, tx, ty);
      x.restore();
    }
  }
  return c;
}

/** The unpainted page over squares the player can't see. */
function fogCanvas(N: number, seen: Uint8Array, C: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = N * C;
  const x = c.getContext('2d')!;
  const hid = (i: number, y: number): boolean => i >= 0 && y >= 0 && i < N && y < N && !seen[y * N + i];
  const r = rnd(41);
  const shape = new Path2D();
  for (let y = 0; y < N; y++)
    for (let i = 0; i < N; i++) {
      const jag = Array.from({ length: 24 }, () => r());
      if (!hid(i, y)) continue;
      const X = i * C;
      const Y = (N - 1 - y) * C;
      // Edges that meet a seen square look torn. Edges between hidden squares overlap.
      const pts: [number, number][] = [];
      const edge = (torn: boolean, k: number, f: (t: number, d: number) => [number, number]): void => {
        for (let j = 0; j < 6; j++) pts.push(f(j / 6, torn ? 0.02 + jag[k * 6 + j]! * 0.09 : -0.02));
      };
      edge(!hid(i, y + 1), 0, (t, d) => [X + t * C, Y + d * C]);
      edge(!hid(i + 1, y), 1, (t, d) => [X + C - d * C, Y + t * C]);
      edge(!hid(i, y - 1), 2, (t, d) => [X + C - t * C, Y + C - d * C]);
      edge(!hid(i - 1, y), 3, (t, d) => [X + d * C, Y + C - t * C]);
      shape.moveTo(...pts[0]!);
      pts.slice(1).forEach((p) => shape.lineTo(...p));
      shape.closePath();
    }
  x.save();
  x.shadowColor = 'rgba(20,12,6,.65)';
  x.shadowBlur = C * 0.1;
  x.shadowOffsetY = C * 0.05;
  x.fillStyle = '#ece4d0';
  x.fill(shape);
  x.restore();
  x.save();
  x.clip(shape);
  const S = N * C;
  for (let i = 0; i < 60; i++) {
    x.fillStyle = i % 2 ? 'rgba(170,150,115,.07)' : 'rgba(255,255,250,.13)';
    x.beginPath();
    x.arc(r() * S, r() * S, r() * C * 0.9, 0, 7);
    x.fill();
  }
  // Faint pencil sketch: hills, a tower, circles. It never depends on what is hidden.
  x.strokeStyle = 'rgba(96,80,60,.3)';
  x.lineWidth = C * 0.018;
  for (let k = 0; k < 4; k++) {
    x.beginPath();
    for (let i = 0; i <= 40; i++) x.lineTo((i / 40) * S, S * (0.1 + k * 0.12) + Math.sin(i * 0.4 + k * 2) * C * 0.22 + Math.sin(i * 0.17 + k) * C * 0.3);
    x.stroke();
  }
  for (let i = 0; i < N; i++) {
    const X = (i + 0.5) * C;
    const Y = C * (0.6 + (i % 3) * 1.1);
    x.beginPath();
    if (i % 2) x.arc(X, Y, C * 0.24, 0, 6);
    else {
      x.moveTo(X - C * 0.18, Y + C * 0.35);
      x.lineTo(X - C * 0.18, Y - C * 0.1);
      x.lineTo(X, Y - C * 0.4);
      x.lineTo(X + C * 0.18, Y - C * 0.1);
      x.lineTo(X + C * 0.18, Y + C * 0.35);
    }
    x.stroke();
  }
  x.strokeStyle = 'rgba(120,100,74,.22)';
  x.lineWidth = C * 0.01;
  for (let i = 1; i < N; i++) {
    x.beginPath();
    x.moveTo(i * C, 0);
    x.lineTo(i * C, S);
    x.moveTo(0, i * C);
    x.lineTo(S, i * C);
    x.stroke();
  }
  x.restore();
  x.strokeStyle = 'rgba(110,88,58,.75)';
  x.lineWidth = C * 0.012;
  x.stroke(shape);
  return c;
}

export const ease = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const easeOut = (t: number): number => 1 - (1 - t) ** 3;
const running = new Set<{ t: number; len: number; f: (t: number) => void; ok: () => void }>();
/** Runs f from 0 to 1. Never waits forever, even if the tab is hidden. */
export function tween(ms: number, f: (t: number) => void): Promise<void> {
  const len = settings.fast ? ms * 0.4 : ms;
  if (document.hidden) {
    f(1);
    return Promise.resolve();
  }
  return new Promise((ok) => running.add({ t: 0, len, f, ok }));
}
export function flushTweens(): void {
  for (const r of [...running]) {
    running.delete(r);
    r.f(1);
    r.ok();
  }
}
export function tweenTick(t: Ticker): void {
  for (const r of [...running]) {
    r.t += Math.min(t.deltaMS, 60);
    const k = Math.min(1, r.t / r.len);
    r.f(k);
    if (k >= 1) {
      running.delete(r);
      r.ok();
    }
  }
}
document.addEventListener('visibilitychange', () => document.hidden && flushTweens());

/** Painted boards are kept and reused. Throwing one away while it is on screen made the board vanish. */
const boards = new Map<string, Texture>();
function boardTex(N: number, p: Palette, cell: number, inUse: readonly Texture[]): Texture {
  const key = N + JSON.stringify(p);
  const t = boards.get(key) ?? Texture.from(boardCanvas(N, p, cell));
  boards.delete(key);
  boards.set(key, t);
  for (const [k, old] of boards) {
    if (boards.size <= 5) break;
    if (old === t || inUse.includes(old)) continue;
    boards.delete(k);
    old.destroy(true);
  }
  return t;
}
const texCache = new Map<string, Texture>();
/** Loads a picture. Mipmaps keep small pieces sharp instead of sparkly. */
async function tex(url: string): Promise<Texture> {
  const hit = texCache.get(url);
  if (hit) return hit;
  try {
    const t = await Assets.load<Texture>({ src: url, data: { autoGenerateMipmaps: true } });
    texCache.set(url, t);
    return t;
  } catch {
    return Texture.EMPTY;
  }
}
/** File name stem of a side's chess set. */
export interface SetName { set: string; inkToo: boolean }
export const pieceUrl = (set: string, t: string, v: 'ink' | 'color'): string => paintedUrl(set, t, v);
const loadSet = (s: SetName, ts: string[]): Promise<unknown> => Promise.all(ts.flatMap((t) => [tex(pieceUrl(s.set, t, 'color')), ...(s.inkToo ? [tex(pieceUrl(s.set, t, 'ink'))] : [])]));

export interface Shown {
  id: number;
  box: Container;
  body: Container;
  ink: Sprite;
  color: Sprite;
  shadow: Sprite;
  marks: Container;
  sq: number;
  t: PT;
  key: string;
  phase: number;
  lift: number;
  color01: number;
  side: 0 | 1;
}
export type Mark = 'move' | 'take' | 'sel' | 'last' | 'swap' | 'place' | 'hint' | 'pick' | 'peek' | 'foemove' | 'foetake' | 'foeguard';

/** Moves an enemy piece could make. Special ones, from an upgrade or a card, get a gold star. */
const FOE = 0x5a2470;
function foeMark(m: Mark, star: boolean): Graphics {
  const o = new Graphics();
  if (m !== 'foemove') {
    const w = m === 'foeguard' ? 0.05 : 0.1;
    for (const [width, color] of [[w + 0.05, 0xf6e7bd], [w, FOE]] as const) {
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) o.moveTo(a * 0.42, b * 0.2).lineTo(a * 0.42, b * 0.42).lineTo(a * 0.2, b * 0.42);
      o.stroke({ width, color, cap: 'square' });
    }
  }
  if (star) {
    const pts = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.12 : 0.27; const a = (i * Math.PI) / 5 - Math.PI / 2; return [Math.cos(a) * r, Math.sin(a) * r]; }).flat();
    // On a piece the star moves to the corner, so the piece stays readable.
    const s = new Graphics().poly(pts).fill(0xf0c040).stroke({ width: 0.045, color: 0x2a1a10, join: 'round' });
    if (m === 'foetake') s.position.set(-0.27, -0.27);
    o.addChild(s);
  } else if (m === 'foemove') o.poly([0, -0.17, 0.17, 0, 0, 0.17, -0.17, 0]).fill({ color: FOE, alpha: 0.9 }).stroke({ width: 0.035, color: 0xf6e7bd });
  return o;
}

export class BoardView {
  N = 8;
  C = 80;
  root = new Container();
  private zoomBox = new Container();
  private inkB = new Sprite();
  private colB = new Sprite();
  private colMask = new Graphics();
  private under = new Graphics();
  private danger = new Graphics();
  private fogS = new Sprite();
  private fogKey = '';
  private squares = new Graphics();
  private pieces = new Container();
  private over = new Container();
  private fx = new Container();
  private glows = new Container();
  shown = new Map<number, Shown>();
  sets: [SetName, SetName] = [{ set: 'light', inkToo: false }, { set: 'dark', inkToo: false }];
  /** How much color each side shows. */
  color: [number, number] = [0, 0];
  private T = 0;
  private flooding = false;
  private rect = { x: 0, y: 0, s: 100 };
  zoom = 1;
  pan = { x: 0, y: 0 };
  selected = 0;

  constructor() {
    this.zoomBox.addChild(this.inkB, this.colB, this.colMask, this.under, this.fogS, this.squares, this.danger, this.glows, this.pieces, this.over, this.fx);
    this.root.addChild(this.zoomBox);
    this.pieces.sortableChildren = true;
    this.colB.mask = this.colMask;
    this.root.visible = false;
    boardLayer.addChild(this.root);
    app.ticker.add((t) => {
      tweenTick(t);
      if (this.root.visible) this.tick(Math.min(0.05, t.deltaMS / 1000));
    });
    onFlood.push(() => this.onFlood());
  }

  async setup(N: number, ink: Palette, color: Palette, amount: number, sets: [SetName, SetName], colors: [number, number]): Promise<void> {
    this.N = N;
    this.sets = sets;
    this.color = colors;
    this.fogKey = '';
    this.clear();
    const R = N * (N > 8 ? 116 : 140);
    const cell = R / N;
    for (const [s, p] of [[this.inkB, ink], [this.colB, color]] as const) {
      s.texture = boardTex(N, p, cell, [this.inkB.texture, this.colB.texture]);
      s.scale.set(1 / cell);
      s.position.set(-FRAME, -FRAME);
    }
    this.colB.alpha = amount;
    this.colB.mask = null;
    this.colMask.clear();
    this.layout();
    await Promise.all([loadSet(sets[0], ['p', 'n', 'b', 'r', 'q', 'k']), loadSet(sets[1], ['p', 'n', 'b', 'r', 'q', 'k', ...(sets[1].set === 'twins' ? ['k2'] : [])])]);
  }
  clear(): void {
    for (const s of this.shown.values()) s.box.destroy({ children: true });
    this.shown.clear();
    this.fx.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.over.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.squares.clear();
    this.danger.clear();
    this.under.clear();
    this.selected = 0;
    this.fogS.visible = false;
  }
  show(yes: boolean): void {
    this.root.visible = yes;
  }
  /** Fits the board, frame included, into a square on screen. */
  fit(x: number, y: number, size: number): void {
    this.rect = { x, y, s: size };
    this.layout();
  }
  private layout(): void {
    const u = this.rect.s / (this.N + 2 * FRAME);
    this.C = u * this.zoom;
    const span = this.rect.s * (this.zoom - 1);
    this.pan.x = Math.max(-span, Math.min(0, this.pan.x));
    this.pan.y = Math.max(-span, Math.min(0, this.pan.y));
    this.root.position.set(this.rect.x + this.pan.x, this.rect.y + this.pan.y);
    this.zoomBox.scale.set(this.C);
    this.zoomBox.position.set(FRAME * this.C, FRAME * this.C);
  }
  setZoom(z: number, cx: number, cy: number): void {
    z = Math.max(1, Math.min(2.6, z));
    const k = z / this.zoom;
    this.pan.x = cx - this.rect.x - (cx - this.rect.x - this.pan.x) * k;
    this.pan.y = cy - this.rect.y - (cy - this.rect.y - this.pan.y) * k;
    this.zoom = z;
    this.layout();
  }
  panBy(dx: number, dy: number): void {
    this.pan.x += dx;
    this.pan.y += dy;
    this.layout();
  }
  /** Square under a point on screen, or -1. */
  at(px: number, py: number): number {
    const x = Math.floor((px - this.root.x) / this.C - FRAME);
    const y = this.N - 1 - Math.floor((py - this.root.y) / this.C - FRAME);
    return x < 0 || y < 0 || x >= this.N || y >= this.N ? -1 : y * this.N + x;
  }
  private xy(sq: number): [number, number] {
    return [(sq % this.N) + 0.5, this.N - 1 - Math.floor(sq / this.N) + 0.5];
  }
  /** Where a square is on screen. */
  screen(sq: number): { x: number; y: number } {
    const [x, y] = this.xy(sq);
    return { x: this.root.x + (x + FRAME) * this.C, y: this.root.y + (y + FRAME) * this.C };
  }

  private make(p: Piece): Shown {
    const box = new Container();
    const body = new Container();
    const shadow = new Sprite(glow.tex);
    shadow.anchor.set(0.5);
    shadow.tint = 0x0a0608;
    shadow.alpha = 0.55;
    shadow.scale.set(0.86 / 128, 0.32 / 128);
    shadow.position.set(0.05, 0.34);
    const ink = new Sprite();
    const color = new Sprite();
    for (const s of [ink, color]) {
      s.anchor.set(0.5, 0.945);
      s.scale.set(0.00275);
      body.addChild(s);
    }
    body.y = 0.4;
    const marks = new Container();
    box.addChild(shadow, body, marks);
    this.pieces.addChild(box);
    const v: Shown = { id: p.id, box, body, ink, color, shadow, marks, sq: p.sq, t: p.t, key: '', phase: Math.random() * 7, lift: 0, color01: this.color[p.side], side: p.side };
    this.shown.set(p.id, v);
    this.put(v, p.sq);
    return v;
  }
  private put(v: Shown, sq: number): void {
    v.sq = sq;
    const [x, y] = this.xy(sq);
    v.box.position.set(x, y);
    v.box.zIndex = y * 10;
  }
  private dress(v: Shown, p: Piece): void {
    const set = this.sets[p.side];
    const second = set.set === 'twins' && p.t === 'k' && p.lent ? 'k2' : p.t;
    const key = [second, p.ups.join(), p.fr > 0, p.burn, p.u.brave, p.u.named].join('|');
    if (v.key === key) return;
    v.key = key;
    v.t = p.t;
    const c = texCache.get(pieceUrl(set.set, second, 'color')) ?? Texture.EMPTY;
    v.color.texture = c;
    v.ink.texture = (set.inkToo ? texCache.get(pieceUrl(set.set, second, 'ink')) : c) ?? Texture.EMPTY;
    v.color.alpha = v.color01;
    v.ink.tint = v.color.tint = p.fr > 0 ? 0x9fd4f5 : p.burn ? 0xffb27a : 0xffffff;
    v.marks.removeChildren().forEach((m) => m.destroy({ children: true }));
    const list = stacks(p.ups);
    // Five badges still fit on one square. Copies share one, with a brighter color.
    const gap = Math.min(0.25, 0.8 / Math.max(1, list.length - 1));
    list.forEach(([id, copies], i) => {
      const g = badge(UP_ICON[id] ?? 'star', [0xe0ae45, 0xffe88a, 0xff8f5c][copies - 1] ?? 0xff8f5c, 0x2a1a10);
      if (list.length > 4) g.scale.set(0.85);
      g.position.set((i - (list.length - 1) / 2) * gap, 0.4);
      v.marks.addChild(g);
    });
    const state = p.fr > 0 ? 'snow' : p.burn ? 'flame' : p.u.brave ? 'shield' : p.u.named ? 'coin' : '';
    if (state) {
      const g = badge(state, p.fr > 0 ? 0xbfe6fb : 0xf0e2be, 0x1c2a3a);
      g.scale.set(1.25);
      g.position.set(0.33, -0.28);
      v.marks.addChild(g);
    }
  }
  /** Makes the picture match the pieces the player may see. */
  sync(ps: readonly Piece[]): void {
    const keep = new Set(ps.map((p) => p.id));
    for (const [id, v] of this.shown)
      if (!keep.has(id)) {
        v.box.destroy({ children: true });
        this.shown.delete(id);
      }
    for (const p of ps) {
      const v = this.shown.get(p.id) ?? this.make(p);
      this.dress(v, p);
      this.put(v, p.sq);
      v.box.alpha = 1;
      v.body.rotation = 0;
      v.body.scale.set(1);
      v.lift = 0;
    }
  }
  appear(p: Piece): Shown {
    const v = this.shown.get(p.id) ?? this.make(p);
    this.dress(v, p);
    return v;
  }

  setFog(seen: Uint8Array | null): void {
    const key = seen ? seen.join('') : '';
    if (key === this.fogKey) return;
    this.fogKey = key;
    const old = this.fogS;
    if (seen?.includes(0)) {
      const cell = this.N > 8 ? 84 : 100;
      const s = new Sprite(Texture.from(fogCanvas(this.N, seen, cell)));
      s.scale.set(1 / cell);
      this.zoomBox.addChildAt(s, this.zoomBox.getChildIndex(old));
      this.fogS = s;
    } else {
      this.fogS = new Sprite();
      this.zoomBox.addChildAt(this.fogS, this.zoomBox.getChildIndex(old));
    }
    void tween(450, (t) => !old.destroyed && (old.alpha = 1 - t)).then(() => {
      const t = old.texture;
      old.destroy();
      if (t !== Texture.EMPTY && t.width > 1) setTimeout(() => t.destroy(true), 300);
    });
  }

  /** Things on the ground: walls, paint, sand, the player's own mines, flooded columns. */
  ground(items: { sq: number; kind: 'wall' | 'paint' | 'sand' | 'mine' | 'tide' }[]): void {
    const g = this.under.clear();
    for (const { sq, kind } of items) {
      const [x, y] = this.xy(sq);
      if (kind === 'wall') {
        g.roundRect(x - 0.46, y - 0.46, 0.92, 0.92, 0.05).fill(0x5d564e).stroke({ width: 0.04, color: 0x1a1412 });
        for (let i = 0; i < 4; i++) {
          const yy = y - 0.46 + i * 0.23;
          g.moveTo(x - 0.46, yy).lineTo(x + 0.46, yy);
          for (let k = 0; k < 2; k++) g.moveTo(x - 0.25 + k * 0.4 + (i % 2) * 0.15, yy).lineTo(x - 0.25 + k * 0.4 + (i % 2) * 0.15, yy + 0.23);
        }
        g.stroke({ width: 0.03, color: 0x1f1916 });
      } else if (kind === 'tide') g.rect(x - 0.5, y - 0.5, 1, 1).fill({ color: 0x1f8f86, alpha: 0.5 });
      else {
        const c = { paint: 0xe9e4d6, sand: 0xc9a866, mine: 0x2a2320 }[kind];
        for (let k = 0; k < 5; k++) g.poly(oval(x + Math.cos(k * 1.3) * 0.16, y + Math.sin(k * 1.3) * 0.14, 0.24, 0.19)).fill({ color: c, alpha: 0.75 });
        if (kind === 'mine') g.poly(oval(x, y, 0.15)).fill(0x14100e).stroke({ width: 0.03, color: 0xd9a531 });
      }
    }
  }

  marks(list: { sq: number; m: Mark; dmg?: number; star?: boolean }[], check: number[] = []): void {
    const g = this.squares.clear();
    this.over.removeChildren().forEach((c) => c.destroy({ children: true }));
    const gold = 0xe0ae45;
    for (const { sq, m, dmg, star } of list) {
      const [x, y] = this.xy(sq);
      if (m === 'last') g.rect(x - 0.5, y - 0.5, 1, 1).fill({ color: 0xe0ae45, alpha: 0.2 });
      else if (m === 'sel') g.rect(x - 0.48, y - 0.48, 0.96, 0.96).fill({ color: gold, alpha: 0.34 }).stroke({ width: 0.05, color: gold });
      else if (m === 'place') g.rect(x - 0.48, y - 0.48, 0.96, 0.96).fill({ color: gold, alpha: 0.13 }).stroke({ width: 0.025, color: gold, alpha: 0.7 });
      else if (m === 'peek') g.rect(x - 0.48, y - 0.48, 0.96, 0.96).fill({ color: FOE, alpha: 0.3 }).stroke({ width: 0.05, color: FOE });
      else if (m === 'foemove' || m === 'foetake' || m === 'foeguard') {
        const o = foeMark(m, !!star);
        o.position.set(x, y);
        this.over.addChild(o);
      } else if (m === 'hint' || m === 'pick') g.rect(x - 0.46, y - 0.46, 0.92, 0.92).stroke({ width: 0.07, color: 0x3f7fc0 });
      else {
        const o = new Graphics();
        if (m === 'move') o.poly(oval(0, 0, 0.15)).fill({ color: 0x1c1512, alpha: 0.72 }).stroke({ width: 0.035, color: 0xf6e7bd });
        else {
          // Corner brackets, so a capture isn't shown by color alone.
          for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) o.moveTo(a * 0.45, b * 0.2).lineTo(a * 0.45, b * 0.45).lineTo(a * 0.2, b * 0.45);
          o.stroke({ width: 0.12, color: 0x17110e, cap: 'square' });
          for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) o.moveTo(a * 0.45, b * 0.2).lineTo(a * 0.45, b * 0.45).lineTo(a * 0.2, b * 0.45);
          o.stroke({ width: 0.06, color: m === 'swap' ? 0x6fb7dd : 0xf0c659 });
        }
        o.position.set(x, y);
        this.over.addChild(o);
      }
      if (dmg !== undefined) {
        const t = new Text({ text: '−' + dmg, style: { fontFamily: 'Num, Almendra, Georgia, serif', fontWeight: '700', fontSize: 44, fill: '#ffffff', stroke: { color: '#a3100c', width: 11, join: 'round' } } });
        t.anchor.set(0.5);
        t.scale.set(0.0092);
        t.position.set(x + 0.26, y - 0.3);
        this.over.addChild(t);
      }
    }
    this.glows.removeChildren().forEach((c) => c.destroy());
    for (const sq of check) {
      const [x, y] = this.xy(sq);
      const s = new Sprite(glow.tex);
      s.anchor.set(0.5);
      s.tint = 0xff1a10;
      s.scale.set(1.9 / 128);
      s.position.set(x, y);
      this.glows.addChild(s);
      g.rect(x - 0.48, y - 0.48, 0.96, 0.96).stroke({ width: 0.06, color: 0xe0140c });
    }
  }
  setDanger(sqs: number[]): void {
    const g = this.danger.clear();
    for (const sq of sqs) {
      const [x, y] = this.xy(sq);
      for (let k = -2; k <= 2; k++) {
        const a = Math.max(-0.5, -0.5 + k * 0.25);
        const b = Math.min(0.5, 0.5 + k * 0.25);
        g.moveTo(x + a, y + a - k * 0.25).lineTo(x + b, y + b - k * 0.25);
      }
      g.stroke({ width: 0.045, color: 0x5b1f6e, alpha: 0.75 });
    }
  }

  // ------------------------------------------------------------ Movement
  async move(v: Shown, to: number, o: { hop?: boolean; heavy?: boolean } = {}): Promise<void> {
    const [x0, y0] = [v.box.x, v.box.y];
    const [x1, y1] = this.xy(to);
    const d = Math.hypot(x1 - x0, y1 - y0);
    v.box.zIndex = 500;
    const h = o.hop ? 0.75 : 0.28;
    await tween(230 + d * 38, (t) => {
      const e = ease(t);
      v.box.position.set(x0 + (x1 - x0) * e, y0 + (y1 - y0) * e);
      v.lift = Math.sin(Math.PI * Math.min(1, t * 1.02)) * h;
      v.body.rotation = Math.sin(Math.PI * t) * 0.16 * Math.sign(x1 - x0);
    });
    v.lift = 0;
    v.body.rotation = 0;
    this.put(v, to);
    this.dust(to, o.heavy ? 9 : 5);
    void tween(150, (t) => {
      if (v.box.destroyed) return;
      const k = Math.sin(Math.PI * t) * 0.1;
      v.body.scale.set(1 + k, 1 - k);
    });
  }
  async fadeIn(v: Shown): Promise<void> {
    await tween(260, (t) => {
      v.box.alpha = t;
      v.body.scale.set(0.6 + 0.4 * easeOut(t));
    });
  }
  /** A beaten piece tips over into a blot of ink. */
  async fall(v: Shown, dir = 1): Promise<void> {
    this.shown.delete(v.id);
    this.splat(v.sq, 0x15100f);
    v.box.zIndex = 400;
    await tween(330, (t) => {
      v.body.rotation = dir * easeOut(t) * 1.5;
      v.body.x = dir * t * 0.3;
      v.box.alpha = 1 - t * t;
    });
    v.box.destroy({ children: true });
  }
  async bump(v: Shown, to: number): Promise<void> {
    const [x0, y0] = [v.box.x, v.box.y];
    const [x1, y1] = this.xy(to);
    await tween(360, (t) => {
      const k = Math.sin(Math.PI * t) * 0.72;
      v.box.position.set(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k);
    });
    this.put(v, v.sq);
  }
  async jolt(v: Shown): Promise<void> {
    await tween(300, (t) => {
      if (!v.box.destroyed) v.body.x = Math.sin(t * 26) * 0.09 * (1 - t);
    });
    if (!v.box.destroyed) v.body.x = 0;
  }
  drag(v: Shown, px: number, py: number): void {
    v.box.position.set((px - this.root.x) / this.C - FRAME, (py - this.root.y) / this.C - FRAME);
    v.box.zIndex = 900;
    v.lift = 0.25;
  }
  home(v: Shown): void {
    v.lift = 0;
    this.put(v, v.sq);
  }

  // ------------------------------------------------------------ Effects
  private bits(sq: number, n: number, col: number, speed: number, size: number, add = false): void {
    if (settings.low) n = Math.ceil(n / 3);
    const [x, y] = this.xy(sq);
    const g = Array.from({ length: n }, () => {
      const s = new Sprite(glow.tex);
      s.anchor.set(0.5);
      s.tint = col;
      if (add) s.blendMode = 'add';
      s.scale.set((size * (0.5 + Math.random())) / 128);
      s.position.set(x, y + 0.25);
      this.fx.addChild(s);
      const a = Math.random() * 6.283;
      const v = speed * (0.4 + Math.random());
      return { s, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - speed * 0.25 };
    });
    void tween(520, (t) => {
      for (const b of g) {
        if (b.s.destroyed) continue;
        b.s.position.set(x + b.vx * easeOut(t), y + 0.25 + b.vy * easeOut(t) + t * t * 0.25);
        b.s.alpha = 1 - t;
      }
    }).then(() => g.forEach((b) => !b.s.destroyed && b.s.destroy()));
  }
  dust(sq: number, n = 5): void {
    this.bits(sq, n, 0xcbb890, 0.45, 0.3);
  }
  sparkle(sq: number, col = 0xffd66b): void {
    this.bits(sq, 16, col, 0.95, 0.34, true);
  }
  splat(sq: number, col: number): void {
    const [x, y] = this.xy(sq);
    const g = new Graphics();
    for (let i = 0; i < 13; i++) {
      const a = Math.random() * 6.283;
      const d = Math.random() ** 0.6 * 0.42;
      g.poly(oval(x + Math.cos(a) * d, y + 0.15 + Math.sin(a) * d * 0.8, 0.03 + Math.random() * 0.1 * (1 - d))).fill({ color: col, alpha: 0.8 });
    }
    this.fx.addChildAt(g, 0);
    void tween(1500, (t) => !g.destroyed && (g.alpha = 1 - t * t)).then(() => !g.destroyed && g.destroy());
  }
  /** A number that floats up from a king. */
  float(sq: number, text: string, kind: 'dmg' | 'heal' | 'note'): void {
    const [x, y] = this.xy(sq);
    const t = new Text({ text, style: { fontFamily: 'Num, Almendra, Georgia, serif', fontWeight: '700', fontSize: kind === 'note' ? 40 : 84, fill: kind === 'heal' ? '#e9ffd9' : '#ffffff', stroke: { color: kind === 'dmg' ? '#b80f0a' : kind === 'heal' ? '#2d6b34' : '#2a1a10', width: kind === 'note' ? 10 : 16, join: 'round' } } });
    t.anchor.set(0.5);
    const k = kind === 'note' ? 0.0075 : 0.0098;
    this.fx.addChild(t);
    void tween(kind === 'note' ? 1500 : 1150, (p) => {
      if (t.destroyed) return;
      t.position.set(Math.max(1, Math.min(this.N - 1, x)), Math.max(0.2, y - 0.5 - easeOut(p) * 0.8));
      t.scale.set(k * (p < 0.15 ? 0.6 + p * 4 : 1.2 - Math.min(0.2, p - 0.15)));
      t.alpha = p > 0.7 ? (1 - p) / 0.3 : 1;
    }).then(() => !t.destroyed && t.destroy());
  }
  hitKing(sq: number, amt: number): void {
    this.float(sq, '−' + amt, 'dmg');
    this.bits(sq, 14, 0xe0140c, 0.9, 0.36);
    shake(4 + amt * 4);
  }
  ring(sq: number, col: number): void {
    const [x, y] = this.xy(sq);
    const g = new Graphics();
    this.fx.addChild(g);
    void tween(520, (t) => {
      if (g.destroyed) return;
      g.clear().poly(oval(x, y, 0.3 + easeOut(t) * 1.3)).stroke({ width: 0.1 * (1 - t) + 0.005, color: col, alpha: 1 - t });
    }).then(() => !g.destroyed && g.destroy());
  }
  /** The found king rises off the page. */
  async pop(v: Shown): Promise<void> {
    v.box.zIndex = 950;
    this.sparkle(v.sq);
    await tween(1150, (t) => {
      const k = Math.sin(Math.PI * Math.min(1, t * 1.05));
      v.body.scale.set(1 + k * 0.95);
      v.lift = k * 0.35;
    });
    v.body.scale.set(1);
    v.lift = 0;
    this.put(v, v.sq);
  }

  // ------------------------------------------------------------ Color
  startFlood(): void {
    this.colB.alpha = 1;
    this.colB.mask = this.colMask;
    this.colMask.clear().rect(-9, -9, 0.01, 0.01).fill(0xffffff);
    this.flooding = true;
  }
  private onFlood(): void {
    if (!this.flooding) return;
    const R = floodRadius();
    const c = floodCenter();
    const cx = (c.x - this.root.x) / this.C - FRAME;
    const cy = (c.y - this.root.y) / this.C - FRAME;
    const r = Math.min(60, R / this.C);
    this.colMask.clear();
    const pts: number[] = [];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * 6.283;
      const k = r * (1 + 0.08 * Math.sin(a * 5 + this.T * 2) + 0.05 * Math.sin(a * 13));
      pts.push(cx + Math.cos(a) * k, cy + Math.sin(a) * k);
    }
    this.colMask.poly(pts).fill(0xffffff);
    for (const v of this.shown.values()) if (Math.hypot(v.box.x - cx, v.box.y - cy) < r) v.color01 = Math.min(1, v.color01 + 0.09);
    if (r >= 24) {
      this.flooding = false;
      this.colB.mask = null;
      this.colMask.clear();
      this.color = [1, 1];
      for (const v of this.shown.values()) v.color01 = 1;
    }
  }

  private tick(dt: number): void {
    this.T += dt;
    const T = this.T;
    for (const v of this.shown.values()) {
      const king = v.t === 'k';
      if (!settings.low) {
        // Everyone breathes. Kings breathe deeper and sway.
        const b = Math.sin(T * (king ? 1.7 : 2.1) + v.phase);
        const a = king ? 0.02 : 0.011;
        v.ink.scale.set(0.00275 * (1 - b * a * 0.5), 0.00275 * (1 + b * a));
        v.color.scale.copyFrom(v.ink.scale);
        v.ink.rotation = v.color.rotation = king ? Math.sin(T * 0.9 + v.phase) * 0.014 : 0;
      }
      const want = this.selected === v.id ? 0.13 + Math.sin(T * 4) * 0.02 : 0;
      const cur = v.lift || want;
      v.body.y += (0.4 - cur - v.body.y) * Math.min(1, dt * (v.lift ? 60 : 14));
      const up = 0.4 - v.body.y;
      v.shadow.alpha = 0.55 - Math.min(0.3, up * 0.5);
      v.shadow.x = 0.05 + up * 0.2;
      if (Math.abs(v.color.alpha - v.color01) > 0.004) v.color.alpha += (v.color01 - v.color.alpha) * Math.min(1, dt * 5);
      // The ink version is hidden once the paint covers it.
      v.ink.visible = v.color.alpha < 0.985 || !this.sets[v.side].inkToo;
    }
    for (const s of this.glows.children) s.alpha = 0.65 + 0.3 * Math.sin(T * 5);
  }
}

/** A small round seal with an ink symbol, about a quarter of a square wide. */
function badge(name: string, fill: number, ink: number): Graphics {
  const g = new Graphics();
  g.poly(oval(0, 0, 0.125)).fill(fill).stroke({ width: 0.022, color: 0x17110e });
  const s = 0.19 / 24;
  const p = new Graphics().svg(`<svg viewBox="0 0 24 24"><path d="${ICON[name] ?? ICON.star}" fill="none" stroke="#${ink.toString(16).padStart(6, '0')}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`);
  p.scale.set(s);
  p.position.set(-12 * s, -12 * s);
  g.addChild(p);
  return g;
}
export { num };
