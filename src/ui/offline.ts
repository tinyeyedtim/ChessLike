/**
 * Offline play. The browser keeps the game's files, first the ones needed to start, then quietly
 * all pictures and music. When a new version is ready, a small notice offers it. It never reloads by itself.
 */
import { registerSW } from 'virtual:pwa-register';
import { btn, h, toast, wait } from './dom';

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

type Net = { saveData?: boolean; type?: string };
/** Mobile data, or a phone set to save data, where the browser can tell. iPhones can't. */
export const costly = (n?: Net): boolean => !!n && (!!n.saveData || n.type === 'cellular');

/** True while the player still has to say yes, because the download could cost them. */
export let asking = false;
let going = false;
/** Fetches everything once, so it is there without internet. */
export async function storeAll(yes = false): Promise<void> {
  if (going || stored < 0) return;
  const answer = await fetch('./files.json');
  if (!answer.ok) return;
  const list = (await answer.json()) as string[];
  const have = new Set<string>();
  for (const n of ['art', 'music']) for (const r of await (await caches.open(n)).keys()) have.add(decodeURI(new URL(r.url).pathname));
  const todo = list.filter((f) => !have.has(decodeURI(new URL(f, location.href).pathname)));
  let left = todo.length;
  asking = left > 0 && !yes && costly((navigator as { connection?: Net }).connection);
  tell(1 - left / list.length);
  if (!left || asking || going) return;
  going = true;
  const next = async (): Promise<void> => {
    let fails = 0;
    for (let f = todo.shift(); f && fails < 20; f = todo.shift()) {
      // It waits while the page is hidden or the connection is gone.
      while (document.hidden || !navigator.onLine) await wait(4000);
      const r = await fetch('./' + f).catch(() => null);
      if (r?.status === 200) {
        await (await caches.open(f.startsWith('art/') ? 'art' : 'music')).put(new URL(f, location.href).href, r);
        left--;
        tell(1 - left / list.length);
      } else {
        // Try this one again later.
        todo.push(f);
        fails++;
        await wait(3000);
      }
      await wait(60);
    }
  };
  await Promise.all([next(), next()]).finally(() => { going = false; });
  if (!left) toast('Ready to play offline.');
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
