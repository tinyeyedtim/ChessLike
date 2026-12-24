/** Saving, settings and the backup file. */
import { newMeta, Run, type Meta } from '../run/run';

export interface Settings {
  music: number;
  sfx: number;
  mute: boolean;
  fast: boolean;
  low: boolean;
  shake: boolean;
  big: boolean;
  plain: boolean;
  symbols: boolean;
  preview: boolean;
  /** Has seen the lesson, or chose to skip it. */
  taught: boolean;
  /** Has been told that enemy pieces can be tapped. */
  peeked: boolean;
  /** The chess set the player uses. Looks only. */
  look: { set: string; cloth?: string; trim?: string; body?: string };
}
const KEY = 'chesslike.v1.';
const read = <X>(k: string): X | null => {
  try {
    const t = localStorage.getItem(KEY + k);
    return t ? (JSON.parse(t) as X) : null;
  } catch {
    return null;
  }
};
let warned = false;
export let onSaveFail: () => void = () => undefined;
export const setSaveFail = (f: () => void): void => {
  onSaveFail = f;
};
const write = (k: string, v: unknown): void => {
  try {
    if (v === null) localStorage.removeItem(KEY + k);
    else localStorage.setItem(KEY + k, JSON.stringify(v));
  } catch {
    if (!warned) onSaveFail();
    warned = true;
  }
};
const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const settings: Settings = {
  music: 0.6, sfx: 0.8, mute: false, fast: false, low: calm, shake: !calm, big: false, plain: false, symbols: true, preview: true, taught: false, peeked: false, look: { set: 'light' },
  ...read<Partial<Settings>>('settings'),
};
export const saveSettings = (): void => write('settings', settings);

export const game: { meta: Meta; run: Run | null } = { meta: { ...newMeta(), ...read<Partial<Meta>>('meta') }, run: null };
{
  const r = read<object>('run');
  // Runs from before the 10-battle version don't fit the new rules. Everything else is kept.
  if (r && (r as { v?: number }).v === 3) game.run = Run.load(r);
}
export function save(): void {
  write('meta', game.meta);
  write('run', game.run);
}

export function backupText(): string {
  return JSON.stringify({ game: 'chesslike', v: 1, meta: game.meta, run: game.run, settings });
}
/** Loads a backup file. Returns what went wrong, or '' if it worked. */
export function loadBackup(text: string): string {
  let d: { game?: string; v?: number; meta?: Partial<Meta>; run?: object | null; settings?: Partial<Settings> };
  try {
    d = JSON.parse(text);
  } catch {
    return "That file isn't a Chesslike save.";
  }
  if (d?.game !== 'chesslike' || !d.meta || !Array.isArray(d.meta.cards) || !Array.isArray(d.meta.history)) return "That file isn't a Chesslike save.";
  if (d.v !== 1) return 'That save comes from a newer version of the game.';
  game.meta = { ...newMeta(), ...d.meta };
  game.run = d.run && (d.run as { v?: number }).v === 3 ? Run.load(d.run) : null;
  Object.assign(settings, d.settings);
  save();
  saveSettings();
  return '';
}
export function wipe(): void {
  game.meta = newMeta();
  game.run = null;
  save();
}
