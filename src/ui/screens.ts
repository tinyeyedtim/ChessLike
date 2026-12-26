/** The book, the menu and everything you can open from it. */
import { CARDS } from '../data/cards';
import { BOSSES, BUFFS, DIFFICULTIES, UNDERBOSSES } from '../data/foes';
import { ARMIES, T } from '../data/tuning';
import { PIECE_NAME } from '../data/upgrades';
import { SUDDEN_AFTER } from '../engine/play';
import { Rng } from '../engine/rng';
import type { PT } from '../engine/types';
import { buffDue, buffOffer, keepLimit, lessonRun, newRun, practiceRun, type Run } from '../run/run';
import { levels, music, nowPlaying, sfx, wake } from './audio';
import { buffEl, cardEl, pimg, unitEl } from './bits';
import { theBoard } from './battle';
import { $, btn, h, modal, toast } from './dom';
import { icon } from './icons';
import { asking, setOnStored, storeAll, stored } from './offline';
import { PARTS, prepare, SWATCHES } from './paint';
import { page } from './runview';
import { setScene } from './stage';
import { backupText, game, loadBackup, save, saveSettings, settings, wipe } from './store';
import { foeName } from './words';

type Go = () => void;
const newSeed = (): number => crypto.getRandomValues(new Uint32Array(1))[0]! >>> 1 || 1;

export function bookView(go: Go): void {
  void setScene('menu', { color: 1 });
  let done = false;
  const open = (): void => {
    if (done) return;
    done = true;
    wake();
    levels();
    sfx('book');
    cover.classList.add('open');
    setTimeout(go, settings.low ? 100 : 950);
  };
  const cover = h('button', { type: 'button', class: 'book', id: 'book', on: { click: open } }, h('span', { class: 'cover' }, h('span', { class: 'title' }, 'Chesslike'), h('span', { class: 'crest' }, icon('crown')), h('span', { class: 'open-me' }, 'Tap to open')));
  $('ui').replaceChildren(h('main', { class: 'bookwrap' }, cover));
  cover.focus({ preventScroll: true });
}

export function menuView(route: Go): void {
  const lesson = (): void => {
    if (game.run && !game.run.lesson) return toast('Finish or leave your run first.');
    game.run = lessonRun(1);
    save();
    route();
  };
  const begin = (): void => {
    if (settings.taught || game.meta.runs) return startView(route, back);
    const shut = modal('First time here?', [h('p', null, 'Three small battles show what is different from normal chess. It takes about two minutes.'),
      h('div', { class: 'btns' }, btn('Show me', () => { shut(); lesson(); }, { class: 'gold', id: 'learn' }), btn('I’ll find out', () => { shut(); settings.taught = true; saveSettings(); startView(route, back); }))]);
  };
  theBoard().show(false);
  void setScene('menu', { color: 1 });
  music('menu');
  const { meta, run } = game;
  const back = (): void => menuView(route);
  const item = (label: string, f: Go, o: { gold?: boolean; note?: string; id?: string } = {}): HTMLElement => btn([label, o.note && h('small', null, o.note)], () => { sfx('page'); f(); }, { class: 'mitem' + (o.gold ? ' gold' : ''), id: o.id });
  page('menu', h('h1', { class: 'logo' }, 'Chesslike'),
    h('nav', { class: 'mlist' },
      run ? item('Continue', route, { gold: true, note: run.lesson ? 'The lesson' : run.practice ? 'Practice battle' : `Run ${run.leg}, battle ${run.battle} of ${T.lastBattle}`, id: 'continue' })
        : item(meta.streak ? `Start run ${meta.streak + 1}` : 'New game', begin, { gold: true, note: meta.streak ? `${meta.streak} king${meta.streak > 1 ? 's' : ''} beaten in a row` : 'Ten kings, one after another', id: 'new' }),
      run && item('New game', () => {
        const shut = modal('Leave this run?', [h('p', null, 'The run you’re in will be lost.'), h('div', { class: 'btns' }, btn('Start over', () => { shut(); if (run.practice || run.diff === 0) { /* keeps the journey */ } else { meta.streak = 0; meta.carry = null; } game.run = null; save(); back(); }), btn('Keep playing', () => shut(), { class: 'gold' }))]);
      }),
      item('How to play', howView), item('Lesson', lesson, { id: 'lesson' }),
      item('Your chess set', () => setsView(back)), item('Collection', () => collectionView(back)), item('Past runs', () => historyView(back)),
      item('Practice on the big board', () => { if (run && !run.practice) return toast('Finish or leave your run first.'); game.run = practiceRun(newSeed()); save(); route(); }),
      item('Settings', () => settingsView(back))));
}

export function startView(route: Go, back: Go): void {
  const { meta } = game;
  const c = meta.streak > 0 ? meta.carry : null;
  const seed = newSeed();
  void setScene('menu', { color: 1 });
  if (!c) {
    let diff = Math.min(1, meta.runs ? (meta.history[0]?.diff ?? 1) : 0);
    let army = 'start';
    const draw = (): void => {
      page('begin', h('h1', null, 'New game'), h('h3', null, 'How hard?'),
        h('div', { class: 'choices' }, DIFFICULTIES.map((d, i) => h('button', { type: 'button', class: 'choice' + (diff === i ? ' on' : ''), 'aria-pressed': String(diff === i), id: 'diff' + i, on: { click: () => { diff = i; draw(); } } }, h('b', null, d.name, meta.crowns.includes(i) && icon('crown')), h('span', null, d.text)))),
        h('h3', null, 'Your army'), h('div', { class: 'choices' }, ARMIES.map((a) => {
          const has = meta.armies.includes(a.id);
          return h('button', { type: 'button', class: 'choice' + (army === a.id ? ' on' : '') + (has ? '' : ' off'), 'aria-pressed': String(army === a.id), on: { click: () => { if (has) { army = a.id; draw(); } else toast(a.how); } } }, h('b', null, has ? a.name : 'Locked'), h('span', { class: 'mini' }, has ? a.pieces.map((t) => pimg(t)) : a.how));
        })), h('div', { class: 'btns stick' }, btn('Back', back), btn('Begin', () => { sfx('book'); game.run = newRun(meta, { diff, army, buff: null, seed }); save(); route(); }, { class: 'gold big', id: 'begin' })));
    };
    return draw();
  }
  const max = keepLimit(meta);
  const others = c.army.filter((u) => u.t !== 'k');
  const keep = new Set((others.length <= max - 1 ? others : []).map((u) => u.id));
  // The same three buffs come back if the player leaves this page and returns.
  const offer = buffOffer(meta, new Rng(meta.runs * 977 + meta.wins * 31 + 7));
  let buff: string | null = null;
  const draw = (): void => {
    const ok = keep.size === Math.min(others.length, max - 1) && (!buffDue(meta) || !!buff);
    page('begin', h('h1', null, `Run ${meta.streak + 1} of ${T.runs}`), others.length > max - 1 ? h('p', { class: 'center' }, `Keep your king and ${max - 1} more. Chosen: ${keep.size}.`) : h('p', { class: 'center' }, 'Everyone comes along.'),
      h('div', { class: 'units center' }, c.army.map((u) => unitEl(u, { on: u.t === 'k' || keep.has(u.id), click: () => {
        if (u.t === 'k' || others.length <= max - 1) return;
        if (keep.has(u.id)) keep.delete(u.id);
        else if (keep.size < max - 1) keep.add(u.id);
        else return toast(`You can keep ${max - 1}. Tap one to leave it behind first.`);
        draw();
      } }))),
      offer.length > 0 && [h('h3', null, 'Choose a buff. It stays with you.'), h('div', { class: 'choices' }, offer.map((id) => h('button', { type: 'button', class: 'choice' + (buff === id ? ' on' : ''), 'data-buff': id, 'aria-pressed': String(buff === id), on: { click: () => { buff = id; draw(); } } }, buffEl(id))))],
      c.buffs.length > 0 && [h('h3', null, 'Buffs you have'), c.buffs.map(buffEl)],
      h('div', { class: 'btns stick' }, btn('Back', back), btn('Begin', () => { sfx('book'); game.run = newRun(meta, { diff: c.diff, army: 'start', keep: [...keep], buff, seed }); save(); route(); }, { class: 'gold big', off: !ok, id: 'begin' })));
  };
  draw();
}

export function setsView(back: Go): void {
  const recolor = async (): Promise<void> => {
    saveSettings();
    const want = JSON.stringify(settings.look);
    await prepare();
    // A later tap may have changed the colors again, or the player may have left.
    if (want !== JSON.stringify(settings.look) || !document.getElementById('mylook')) return;
    const top = document.querySelector('.page')?.scrollTop ?? 0;
    draw();
    document.querySelector('.page')!.scrollTop = top;
  };
  const own = ['light', ...BOSSES.map((b) => b.id)];
  const draw = (): void => {
    page('list', h('h1', null, 'Your chess set'), h('p', { class: 'center dim' }, 'Beat a final boss to win his set. Sets only change how your pieces look.'),
      h('div', { class: 'choices wide' }, own.map((id) => {
        const has = id === 'light' || game.meta.sets.includes(id);
        const file = id === 'light' ? 'light' : 'mine-' + id;
        const on = settings.look.set === file;
        return h('button', { type: 'button', class: 'choice' + (on ? ' on' : '') + (has ? '' : ' off'), on: { click: () => { if (!has) return toast('Beat this king at the end of a run.'); settings.look = { ...settings.look, set: file }; void recolor(); sfx('pick'); } } },
          h('b', null, id === 'light' ? 'The First Set' : has ? foeName(id) : 'Unknown'), h('span', { class: 'mini' + (has ? '' : ' shade') }, (['k', 'q', 'r', 'b', 'n', 'p'] as PT[]).map((t) => pimg(t, on ? undefined : file))));
      })),
      h('h3', null, 'Your colors'), h('p', { class: 'center dim' }, 'They go on any set. If they look too much like the enemy’s, your pieces get a bright outline.'),
      h('div', { class: 'units center', id: 'mylook' }, (['k', 'q', 'r', 'b', 'n', 'p'] as PT[]).map((t) => pimg(t, undefined, 'bigp'))),
      PARTS.map((part) => {
        const now = settings.look[part];
        const pick = (c?: string): void => {
          if (c) settings.look[part] = c;
          else delete settings.look[part];
          void recolor();
        };
        const own = h('input', { type: 'color', 'aria-label': `Any ${part} color`, value: now ?? SWATCHES[part][0], on: { change: () => pick(own.value) } });
        return h('div', { class: 'paints' }, h('b', null, { cloth: 'Cloth', trim: 'Trim', body: 'Body' }[part]),
          h('button', { type: 'button', class: 'swatch plain' + (now ? '' : ' on'), title: 'As painted', 'aria-label': `${part}: as painted`, 'aria-pressed': String(!now), on: { click: () => pick() } }, '✕'),
          SWATCHES[part].map((c, i) => h('button', { type: 'button', class: 'swatch' + (now === c ? ' on' : ''), style: `background:${c}`, 'aria-label': `${part} color ${i + 1}`, 'aria-pressed': String(now === c), on: { click: () => { sfx('pick'); pick(c); } } })), own);
      }), h('div', { class: 'btns stick' }, btn('Back', back, { class: 'gold' })));
  };
  draw();
}
export function collectionView(back: Go): void {
  const { meta } = game;
  const seen = CARDS.filter((c) => meta.cards.includes(c.id));
  page('list', h('h1', null, 'Collection'), h('h3', null, `Cards ${seen.length}/${CARDS.length}`), h('div', { class: 'strip wrap center' }, CARDS.map((c) => (meta.cards.includes(c.id) ? cardEl(c.id, { small: true }) : h('div', { class: 'card small unseen' }, '?')))),
    h('h3', null, 'Kings'), h('div', { class: 'units center' }, [...BOSSES, ...UNDERBOSSES].map((b) => {
      const has = meta.foes.includes(b.id);
      return h('button', { type: 'button', class: 'unit' + (has ? '' : ' off shade'), on: { click: () => has && modal(b.name, [h('div', { class: 'rowtop' }, pimg('k', b.id), h('p', null, 'text' in b ? `${b.trait}: ${b.text}` : b.note))]) } }, pimg('k', b.id), h('span', { class: 'uname' }, has ? b.name : 'Unknown'));
    })), h('h3', null, 'Buffs'), BUFFS.map((b) => buffEl(b.id)), h('div', { class: 'btns stick' }, btn('Back', back, { class: 'gold' })));
}
export function historyView(back: Go): void {
  const { meta } = game;
  page('list', h('h1', null, 'Past runs'), h('p', { class: 'center' }, `${meta.runs} runs, ${meta.wins} won. Longest streak: ${meta.bestStreak}.`), meta.crowns.length ? h('p', { class: 'center' }, 'The Last King has fallen as ' + meta.crowns.map((c) => DIFFICULTIES[c]!.name).join(' and ') + '.') : '',
    meta.history.length ? meta.history.map((x) => h('article', { class: 'past' + (x.won ? ' won' : '') }, h('b', null, x.won ? `Won run ${x.streak}` : `Fell in battle ${x.battle} of run ${x.streak}`), h('small', null, `${x.date} · ${DIFFICULTIES[x.diff]?.name ?? ''}`), h('span', { class: 'mini' }, x.army.map((t) => pimg(t, 'light'))), !x.won && h('p', null, 'Beaten by ' + (x.by ? foeName(x.by) : 'an ordinary enemy') + '.'), x.best && h('p', { class: 'dim' }, 'Best blow: ' + x.best))) : h('p', { class: 'center dim' }, 'Nothing written yet.'),
    h('div', { class: 'btns stick' }, btn('Back', back, { class: 'gold' })));
}

export function howView(): void {
  const li = (ic: string, t: string, b: string): HTMLElement => h('li', null, h('span', { class: 'seal' }, icon(ic)), h('span', null, h('b', null, t + ' '), b));
  modal('How to play', [h('ul', { class: 'how' },
    li('crown', 'Win a battle', 'by checkmate, or by taking all of the enemy king’s health.'),
    li('sword', 'Every check hurts.', 'Put his king in check and he loses 1 health. Upgrades and cards make it hurt more.'),
    li('heart', 'Your health stays', 'with you from battle to battle. At 0, the run is over. Heal in the shop or by beating an underboss.'),
    li('hand', 'Tap a piece, tap a square.', 'You can also drag. Hold your finger on anything (or right-click) to read about it.'),
    li('eye', 'Tap an enemy piece.', 'You’ll see where it can go. A gold star marks a move it only has because of an upgrade or a card. “His upgrades” shows everything you know about him, and “Your upgrades” does the same for your own army.'),
    li('fog', 'Fog', 'hides his half of the board. Your pieces light up the squares they can reach. Check him to find his king.'),
    li('plus', 'Recruit.', 'After battles 2, 5 and 8, pick an upgrade or pay for an enemy piece you captured. It keeps its upgrades. It fills an empty place, or takes the place of another piece.'),
    li('star', 'Every win brings one thing.', 'A symbol on the map shows what: a card, an upgrade, a shop, or a new piece from an underboss.'),
    li('arrows', 'Upgrades', 'can be collected. Two or three of the same on one piece make it stronger. A piece can hold 2 in the first runs, and up to 5 from run 8. After that, a new one takes the place of an old one.'),
    li('pawn', 'Armies', 'can have 3 queens, 4 rooks, 4 bishops and 6 knights at most, and a big army needs 3 or 4 pawns. The same goes for him.'),
    li('card', 'Cards', 'are played before a battle. You can carry 7 in all, with 5 in play. Sell or trade in the ones you don’t need.'),
    li('skull', 'Captured pieces', 'come back after the battle, but you pay for one of them or lose it.'),
    li('horse', 'First turn: one move.', 'Upgrades and cards that let you move twice, or make the other side skip a turn, work from turn 2. The same goes for him.'),
    li('hourglass', 'Sudden death:', `after ${SUDDEN_AFTER} quiet turns both kings lose 1 health every turn until someone does damage with a check, captures or moves a pawn.`),
    li('flag', 'The whole game', 'is 10 runs of 10 battles. Underbosses wait at 4 and 7, and a king at 10. Only underbosses make your army bigger, by one piece each.')),
  h('h3', null, 'How pieces move'), h('div', { class: 'units' }, (['p', 'n', 'b', 'r', 'q', 'k'] as PT[]).map((t) => h('div', { class: 'unit flat' }, pimg(t, 'light'), h('span', { class: 'uname' }, PIECE_NAME[t]), h('small', null, { p: 'One step forward, two on its first move. Captures diagonally. Becomes a better piece at the far end.', n: 'An L shape: two squares one way, one to the side. Jumps over others.', b: 'Any distance diagonally.', r: 'Any distance in a straight line.', q: 'Any distance, straight or diagonal.', k: 'One square in any direction. Never into check.' }[t]))))], { class: 'wide' });
}

export function settingsView(back: Go): void {
  const slide = (label: string, k: 'music' | 'sfx'): HTMLElement => h('label', { class: 'set' }, label, h('input', { type: 'range', min: 0, max: 100, value: settings[k] * 100, 'aria-label': label, on: { input: (e: Event) => { settings[k] = +(e.target as HTMLInputElement).value / 100; saveSettings(); levels(); }, change: () => k === 'sfx' && sfx('place') } }));
  const flip = (label: string, k: 'mute' | 'fast' | 'low' | 'shake' | 'big' | 'plain' | 'preview', note = ''): HTMLElement => {
    const i = h('input', { type: 'checkbox', id: 'set-' + k, on: { change: () => { settings[k] = i.checked; saveSettings(); applySettings(); levels(); } } });
    i.checked = settings[k];
    return h('label', { class: 'set' }, h('span', null, label, note && h('small', null, note)), i);
  };
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, on: { change: async () => {
    const f = file.files?.[0];
    if (!f) return;
    const err = loadBackup(await f.text());
    toast(err || 'Your save is loaded.');
    applySettings();
    if (!err) back();
  } } });
  const now = nowPlaying();
  page('list settings', h('h1', null, 'Settings'), slide('Music', 'music'), slide('Sounds', 'sfx'), flip('Mute everything', 'mute'), now.track ? h('p', { class: 'dim' }, 'Now playing: ' + now.track.replace(/\.mp3$/, '')) : '',
    flip('Fast animations', 'fast'), flip('Calm effects', 'low', 'Less movement. Easier on older phones.'), flip('Screen shake', 'shake'), flip('Larger text', 'big'), flip('Easy-to-read font', 'plain'), flip('Show damage before a move', 'preview'),
    offlineLine(), h('h3', null, 'Your save'), h('p', { class: 'dim' }, 'The game saves by itself after every move, on this device. To move to another device, download the save and load it there.'),
    h('div', { class: 'btns' }, btn('Download save', () => {
      const a = h('a', { href: URL.createObjectURL(new Blob([backupText()], { type: 'application/json' })), download: 'chesslike-save.json' });
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }), btn('Load save', () => file.click()), file, btn('Erase everything', () => {
      const shut = modal('Erase everything?', [h('p', null, 'Your run, chess sets, unlocks and history will be gone for good.'), h('div', { class: 'btns' }, btn('Erase', () => { wipe(); settings.look = { set: 'light' }; saveSettings(); shut(); back(); }), btn('Keep my save', () => shut(), { class: 'gold' }))]);
    })), h('div', { class: 'btns stick' }, btn('Back', back, { class: 'gold' })));
}
function offlineLine(): HTMLElement {
  const p = h('div', { id: 'offline' });
  const draw = (): void => {
    const t = stored < 0 ? 'Offline play isn’t possible at this address. It needs one that starts with https.' : stored >= 1 ? 'Ready to play without internet.' : asking ? 'You seem to be on mobile data. The whole game is about 90 MB.' : `Getting ready to play without internet: ${Math.floor(stored * 100)}%.`;
    p.replaceChildren(h('p', { class: 'dim' }, t), ...(asking && stored < 1 ? [btn('Download it now', () => void storeAll(true).catch(() => undefined))] : []));
  };
  draw();
  setOnStored(() => { if (p.isConnected) draw(); });
  return p;
}
export function applySettings(): void {
  void prepare();
  document.documentElement.classList.toggle('big', settings.big);
  document.documentElement.classList.toggle('plain', settings.plain);
  document.documentElement.classList.toggle('low', settings.low);
}
export type { Run };
