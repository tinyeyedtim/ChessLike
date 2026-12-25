import '@fontsource/almendra/400.css';
import '@fontsource/almendra/700.css';
import '@fontsource/im-fell-english/400.css';
import '@fontsource/im-fell-english/400-italic.css';
import '@fontsource/uncial-antiqua/400.css';
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import './style.css';
import { play } from '../engine/play';
import { endBattle } from '../run/run';
import { Battle, theBoard } from './battle';
import { btn, h, modal, toast } from './dom';
import { newest, startOffline } from './offline';
import { prepare } from './paint';
import { bossPieceView, capturedView, freeCardView, mapView, overView, shopView, start, upgradeView, wonView } from './runview';
import { applySettings, bookView, howView, menuView, settingsView } from './screens';
import { Setup } from './setup';
import { initStage } from './stage';
import { game, save, setSaveFail, settings } from './store';

let live: Battle | Setup | null = null;
/** Test pages always show the newest files and skip the question about the lesson. */
const testing = location.search.includes('test');
/** Shows the page that fits where the run is. Safe to call at any time. */
function route(): void {
  live?.close();
  live = null;
  const old = document.getElementById('toasts')!;
  while (old.children.length > 1) old.firstChild!.remove();
  old.querySelectorAll('.big, .dmg').forEach((x) => x.remove());
  const run = game.run;
  if (run?.phase !== 'battle' && run?.phase !== 'setup') theBoard().show(false);
  if (!run) return menuView(route);
  if (run.phase === 'battle' && !run.state) run.phase = 'map';
  switch (run.phase) {
    case 'map': return mapView(run, () => { start(run); route(); }, () => pause());
    case 'setup': {
      const v = new Setup(run, route);
      v.onMenu = pause;
      live = v;
      return void v.open();
    }
    case 'battle': {
      const v = new Battle(run, route);
      v.onMenu = pause;
      live = v;
      return void v.open();
    }
    case 'captured': return capturedView(run, route, pause);
    case 'bosspiece': return bossPieceView(run, route, pause);
    case 'upgrade': return upgradeView(run, route, pause);
    case 'card': return freeCardView(run, route, pause);
    case 'shop': return shopView(run, route, pause);
    case 'won': return wonView(run, route);
    case 'over': return overView(run, route);
  }
}
function toMenu(): void {
  live?.close();
  live = null;
  menuView(route);
}
function pause(): void {
  const shut = modal('Menu', [h('div', { class: 'mlist' },
    btn('Keep playing', () => shut(), { class: 'gold mitem' }), btn('How to play', howView, { class: 'mitem' }),
    btn('Settings', () => { shut(); live?.close(); live = null; theBoard().show(false); settingsView(route); }, { class: 'mitem' }),
    btn('Save and go to the menu', () => { shut(); toMenu(); }, { class: 'mitem', id: 'tomenu' }),
    game.run && btn('Give up this run', () => {
      const no = modal('Give up?', [h('p', null, 'Your king lays down his crown and this run ends.'), h('div', { class: 'btns' }, btn('Give up', () => {
        no();
        shut();
        const run = game.run!;
        if (live instanceof Battle) return live.resign();
        live?.close();
        live = null;
        run.state = { over: { win: 1, how: 'resign' }, hp: [run.hp, 1], tn: [0, 0], u: [{}, {}] } as never;
        run.foe ??= { who: '' } as never;
        endBattle(run, game.meta);
        run.state = null;
        save();
        route();
      }), btn('Fight on', () => no(), { class: 'gold' }))]);
    }, { class: 'mitem' }))]);
}

async function boot(): Promise<void> {
  if (!testing && import.meta.env.PROD) {
    if (await newest()) return;
    startOffline();
  }
  applySettings();
  setSaveFail(() => toast('This browser won’t let the game save. Download your save in Settings before you leave.'));
  await initStage();
  await Promise.all([prepare(), document.fonts.load('700 20px Almendra'), document.fonts.load('20px "IM Fell English"'), document.fonts.load('700 20px Num', '0123')]).catch(() => undefined);
  bookView(route);
}
boot().catch((e: unknown) => {
  document.getElementById('ui')!.replaceChildren(h('main', { class: 'page' }, h('h1', null, 'The book won’t open'), h('p', null, 'The game could not start on this device. Your save is safe. Try closing other tabs and loading the page again.'), h('p', { class: 'dim' }, String(e))));
});
declare global {
  interface Window { __game?: { game: typeof game; route: () => void; live: () => Battle | Setup | null; play: typeof play } }
}
if (testing) settings.taught = true;
if (import.meta.env.DEV || testing) window.__game = { game, route, live: () => live, play };
