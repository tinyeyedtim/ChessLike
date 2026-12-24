/**
 * Offline play. The browser keeps the game's files, first the ones needed to start, then quietly
 * all pictures and music. When a new version is ready, a small notice offers it. It never reloads by itself.
 */
import { registerSW } from 'virtual:pwa-register';
import { btn, h, wait } from './dom';

/** 0 to 1, or -1 where offline play isn't possible (an address without https, or a private window). */
export let stored = -1;
export let onStored: () => void = () => undefined;
export const setOnStored = (f: () => void): void => {
  onStored = f;
};
const tell = (v: number): void => {
  stored = v;
  onStored();
};

/** Fetches everything once so it is there without internet. Skipped when the player asked to save data. */
async function storeAll(): Promise<void> {
  const list = (await (await fetch('./files.json')).json()) as string[];
  const have = new Set<string>();
  for (const n of ['art', 'music']) for (const r of await (await caches.open(n)).keys()) have.add(decodeURI(new URL(r.url).pathname));
  const path = (f: string): string => decodeURI(new URL(f, location.href).pathname);
  const todo = list.filter((f) => !have.has(path(f)));
  let left = todo.length;
  tell(1 - left / list.length);
  const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  if (saver) return;
  const next = async (): Promise<void> => {
    for (let f = todo.shift(); f; f = todo.shift()) {
      // Never slow down a page that is still loading or being played in.
      while (document.hidden || !navigator.onLine) await wait(4000);
      const kind = f.startsWith('art/') ? 'art' : 'music';
      const r = await fetch('./' + f).catch(() => null);
      if (r?.status === 200) {
        await (await caches.open(kind)).put(new URL(f, location.href).href, r);
        left--;
        tell(1 - left / list.length);
      } else await wait(3000);
      await wait(60);
    }
  };
  await Promise.all([next(), next()]);
}

function notice(update: () => void): void {
  if (document.getElementById('update')) return;
  const box = h('div', { id: 'update', role: 'status' }, h('span', null, 'A new version is ready. Your run is saved.'),
    btn('Update now', update, { class: 'gold' }), btn('Later', () => box.remove()));
  document.body.append(box);
}
export function startOffline(): void {
  if (!('serviceWorker' in navigator) || !('caches' in window) || !window.isSecureContext) return;
  stored = 0;
  const update = registerSW({
    onNeedRefresh: () => notice(() => void update(true)),
    onRegisteredSW: (_url, reg) => {
      setTimeout(() => void storeAll().catch(() => undefined), 6000);
      // A tab can stay open for days, so it looks again now and then.
      if (reg) setInterval(() => { if (navigator.onLine && !document.hidden) void reg.update().catch(() => undefined); }, 30 * 60 * 1000);
    },
    onRegisterError: () => tell(-1),
  });
}
