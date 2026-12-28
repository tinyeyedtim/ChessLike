/** Before a battle: arrange pieces, play cards, see what is coming. */
import { CARD } from '../data/cards';
import { BOSSES, UNDERBOSSES } from '../data/foes';
import { PIECE_NAME } from '../data/upgrades';
import { Rng } from '../engine/rng';
import type { Piece, PT } from '../engine/types';
import { activeIds, beginBattle, copyTarget, handLimit, cardCount, horses, isOn, maxHp, playCard, removeActive, slotLimit, tradeUp, whyNot, type ActiveCard, type PlayChoice, type Run } from '../run/run';
import { autoPlace, canPlace, currentMods, fieldArmy, livingWall, pickOk, zoneFor, type FieldPiece, type Placement } from '../run/battle';
import { cardEl, face, hasMate, hearts, pimg, readCard, readPiece, unitEl, upSeal } from './bits';
import { battleMusic, dressBattle, fitBoard, inky, theBoard } from './battle';
import type { Mark } from './board';
import { $, btn, h, modal, toast, wait } from './dom';
import { foeBtn, foePage, myBtn, myPage } from './foe';
import { icon } from './icons';
import { sfx } from './audio';
import { game, save } from './store';
import { foeName } from './words';

export class Setup {
  private place: Placement = {};
  private field: FieldPiece[] = [];
  private sel = '';
  private picking: ActiveCard | null = null;
  private dead = false;
  private cleanup: (() => void)[] = [];
  private side = h('section', { class: 'side low setup' });
  private top = h('section', { class: 'side foe', 'aria-label': 'Enemy' });
  onMenu: () => void = () => undefined;

  constructor(private run: Run, private go: () => void) {}
  close(): void {
    this.dead = true;
    this.cleanup.forEach((f) => f());
  }
  async open(): Promise<void> {
    $('ui').replaceChildren(h('main', { class: 'battle setupview' + (inky(this.run, this.run.foe!.fog || !this.run.bossKnown) ? ' inky' : '') }, this.top, h('div', { id: 'spot' }), this.side));
    fitBoard();
    this.refield();
    this.draw();
    const b = theBoard();
    b.zoom = 1;
    battleMusic(this.run, null);
    await dressBattle(this.run, false);
    if (this.dead) return;
    b.show(true);
    fitBoard();
    this.show();
    this.listen();
  }

  /** Rebuilds the army after a card changed it. Pieces that can stay where they were do. */
  private refield(): void {
    const { run } = this;
    const ids = activeIds(run);
    this.field = fieldArmy(run.army, ids, run.N);
    const old = Object.keys(this.place).length ? this.place : (run.place ?? {});
    const auto = autoPlace(new Rng(run.foe!.seed + 5), this.field, ids, run.N);
    const z = zoneFor(this.field, ids, run.N);
    const next: Placement = {};
    const used = new Set<number>();
    const N = run.N;
    for (const p of this.field) {
      const q = old[p.key];
      if (q === undefined || used.has(q) || !canPlace(z, N, this.field, next, p, q % N, (q / N) | 0)) continue;
      next[p.key] = q;
      used.add(q);
    }
    for (const p of this.field) {
      if (next[p.key] !== undefined) continue;
      let q = auto[p.key]!;
      if (used.has(q)) q = Array.from({ length: (N * N) / 2 }, (_, i) => i).find((i) => !used.has(i) && canPlace(z, N, this.field, next, p, i % N, (i / N) | 0)) ?? -1;
      if (q < 0) {
        this.place = auto;
        return;
      }
      next[p.key] = q;
      used.add(q);
    }
    this.place = next;
  }
  private get ps(): Piece[] {
    const wall = isOn(this.run, 'l2') ? livingWall(this.field, this.place, this.run.N) : [];
    const all: [Pick<FieldPiece, 't' | 'ups' | 'own' | 'lent'>, number][] = [...this.field.map((p): [FieldPiece, number] => [p, this.place[p.key]!]), ...wall.map((q): [Pick<FieldPiece, 't' | 'ups' | 'own' | 'lent'>, number] => [{ t: 'p', ups: [], own: 0, lent: true }, q])];
    return all.map(([p, sq], i) => ({ id: i + 1, side: 0, t: p.t, sq, ups: p.ups, own: p.own, lent: p.lent, n: 0, start: 0, base: p.t, fr: 0, slip: false, burn: false, fake: false, u: {} }));
  }
  private show(): void {
    const b = theBoard();
    const N = this.run.N;
    b.sync(this.ps);
    b.setFog(this.run.foe!.fog ? Uint8Array.from({ length: N * N }, (_, i) => (i < (N * N) / 2 ? 1 : 0)) : null);
    this.marks();
  }
  private marks(): void {
    const { run } = this;
    const N = run.N;
    const out: { sq: number; m: Mark }[] = [];
    const taken = new Set(Object.values(this.place));
    if (this.picking) {
      const id = this.picking.copy ?? this.picking.id;
      const k = CARD[id]!.pick;
      if (k === 'pawn') this.field.forEach((p) => p.t === 'p' && p.own && out.push({ sq: this.place[p.key]!, m: 'pick' }));
      else for (let q = 0; q < N * N; q++) if (pickOk(id, q, N) && !taken.has(q)) out.push({ sq: q, m: 'place' });
    } else {
      const p = this.field.find((x) => x.key === this.sel);
      theBoard().selected = p ? this.field.indexOf(p) + 1 : 0;
      if (p) {
        const z = zoneFor(this.field, activeIds(run), N);
        for (let q = 0; q < (N * N) / 2; q++) {
          if (this.place[p.key] === q) out.push({ sq: q, m: 'sel' });
          else if (this.canGo(p, q, z)) out.push({ sq: q, m: 'place' });
        }
      }
    }
    for (const a of run.active) {
      if (a.sq !== undefined && CARD[a.copy ?? a.id]!.pick !== 'first') out.push({ sq: a.sq, m: 'hint' });
      if (a.unit !== undefined) {
        const p = this.field.find((x) => x.own === a.unit);
        if (p) out.push({ sq: this.place[p.key]!, m: 'hint' });
      }
    }
    theBoard().marks(out);
  }
  private canGo(p: FieldPiece, q: number, z = zoneFor(this.field, activeIds(this.run), this.run.N)): boolean {
    const N = this.run.N;
    const from = this.place[p.key]!;
    const other = this.field.find((o) => o !== p && this.place[o.key] === q);
    const rest = { ...this.place };
    if (other) rest[other.key] = from;
    rest[p.key] = q;
    if (!canPlace(z, N, this.field, rest, p, q % N, (q / N) | 0)) return false;
    return !other || canPlace(z, N, this.field, rest, other, from % N, (from / N) | 0);
  }
  private moveTo(p: FieldPiece, q: number): boolean {
    if (!this.canGo(p, q)) return false;
    const other = this.field.find((o) => o !== p && this.place[o.key] === q);
    if (other) this.place[other.key] = this.place[p.key]!;
    this.place[p.key] = q;
    this.sel = '';
    this.run.place = { ...this.place };
    save();
    sfx('place');
    this.show();
    return true;
  }

  private listen(): void {
    const b = theBoard();
    const cv = $('stage');
    let down: { x: number; y: number; sq: number; t: number; drag: FieldPiece | null; held: boolean } | null = null;
    const on = (el: HTMLElement | Window, n: string, f: (e: never) => void): void => {
      el.addEventListener(n, f as EventListener);
      this.cleanup.push(() => el.removeEventListener(n, f as EventListener));
    };
    const at = (sq: number): FieldPiece | undefined => this.field.find((p) => this.place[p.key] === sq);
    const read = (sq: number): void => {
      const p = at(sq);
      if (p) readPiece(p.t, p.ups, { title: 'Your ' + PIECE_NAME[p.t].toLowerCase(), notes: p.lent ? ['Lent by a card. It leaves after this battle.'] : [] });
    };
    on(cv, 'pointerdown', (e: PointerEvent) => {
      if (e.button === 2) return;
      const d = { x: e.clientX, y: e.clientY, sq: b.at(e.clientX, e.clientY), t: 0, drag: null, held: false };
      d.t = window.setTimeout(() => {
        d.held = true;
        read(d.sq);
      }, 430);
      down = d;
    });
    on(cv, 'pointermove', (e: PointerEvent) => {
      if (!down || down.held || this.picking) return;
      if (!down.drag && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 9) {
        clearTimeout(down.t);
        down.drag = at(down.sq) ?? null;
        if (down.drag) {
          this.sel = down.drag.key;
          this.marks();
        }
      }
      if (down.drag) {
        const v = b.shown.get(this.field.indexOf(down.drag) + 1);
        if (v) b.drag(v, e.clientX, e.clientY);
      }
    });
    const up = (e: PointerEvent): void => {
      const d = down;
      down = null;
      if (!d) return;
      clearTimeout(d.t);
      if (d.held) return;
      const sq = b.at(e.clientX, e.clientY);
      if (d.drag) {
        if (sq < 0 || !this.moveTo(d.drag, sq)) {
          sfx('no');
          this.sel = '';
          this.show();
        }
        return;
      }
      if (sq >= 0) this.tap(sq);
    };
    on(cv, 'pointerup', up);
    on(cv, 'pointercancel', up);
    on(cv, 'contextmenu', (e: MouseEvent) => {
      e.preventDefault();
      if (document.querySelector('.back')) return;
      if (down) clearTimeout(down.t);
      down = null;
      read(b.at(e.clientX, e.clientY));
    });
    const ro = new ResizeObserver(() => fitBoard());
    ro.observe($('spot'));
    this.cleanup.push(() => ro.disconnect());
  }
  private tap(sq: number): void {
    const here = this.field.find((p) => this.place[p.key] === sq);
    if (this.picking) {
      const a = this.picking;
      const id = a.copy ?? a.id;
      if (CARD[id]!.pick === 'pawn') {
        if (here?.t !== 'p' || !here.own) return sfx('no');
        a.unit = here.own;
      } else {
        if (!pickOk(id, sq, this.run.N) || here) return sfx('no');
        a.sq = sq;
      }
      this.picking = null;
      sfx('card');
      save();
      this.draw();
      this.marks();
      return;
    }
    const sel = this.field.find((p) => p.key === this.sel);
    if (sel && this.place[sel.key] !== sq) {
      if (this.moveTo(sel, sq)) return;
      if (!here) sfx('no');
    }
    this.sel = here && here.key !== this.sel ? here.key : '';
    if (this.sel) sfx('pick');
    this.marks();
  }

  private draw(): void {
    const { run } = this;
    const secret = run.foe!.kind === 'boss' && !run.bossKnown;
    const f = secret ? { ...run.foe!, who: '' } : run.foe!;
    const boss = BOSSES.find((x) => x.id === f.who);
    const u = UNDERBOSSES.find((x) => x.id === f.who);
    const scout = isOn(run, 'm45');
    const sees = scout || isOn(run, 'e43');
    const all = currentMods(run, f);
    // Cards he adds on top stay unknown until the fight, unless a scout went ahead.
    const mods = scout || f.kind === 'normal' ? all : all.filter((m) => m === u?.card);
    const more = all.length - mods.length;
    const count = (t: PT): number => f.units.filter((x) => x === t).length;
    const set = f.who || 'dark';
    this.top.replaceChildren(
      h('div', { class: 'who' }, face(f.who || (secret ? 'unknown' : 'dark'), inky(run, run.foe!.fog || !run.bossKnown) ? 'gray' : ''), h('div', null, h('h2', null, f.who ? foeName(f.who) : secret ? 'Unknown' : 'The enemy'), hearts(f.hp, f.hp))),
      h('div', { class: 'chips' }, foeBtn(() => foePage({ who: f.who, secret, cards: mods, more: more > 0 || (f.kind === 'boss' && !scout), pieces: null, fog: f.fog })),
        boss ? h('button', { type: 'button', class: 'chip trait', on: { click: () => modal(boss.name, [h('p', null, h('b', null, boss.trait + ': '), boss.text), h('p', { class: 'dim' }, 'Tip: ' + boss.tip)]) } }, boss.trait) : '',
        mods.map((m) => h('button', { type: 'button', class: 'chip ' + CARD[m]!.tier, on: { click: () => readCard(m) } }, CARD[m]!.name)),
        f.stacked ? h('span', { class: 'chip' }, 'Stacked: stronger, pays double') : f.rich ? h('span', { class: 'chip' }, icon('coin'), 'Rich: pays double') : '', f.walls ? h('span', { class: 'chip' }, icon('wall'), 'Walls') : '',
        more > 0 || (f.kind === 'boss' && !scout) ? h('span', { class: 'chip' }, mods.length ? 'Other cards: Unknown' : 'Cards: Unknown') : '',
        f.fog ? h('span', { class: 'chip fogchip' }, icon('fog'), 'Fog') : ''),
      h('div', { class: 'lineup', 'aria-label': 'Enemy pieces' }, sees ? (['q', 'r', 'b', 'n', 'p'] as PT[]).filter(count).map((t) => h('span', { class: 'cnt', title: PIECE_NAME[t] }, pimg(t, set), '×' + count(t))) : h('i', { class: 'dim' }, 'His pieces: Unknown')),
      u ? h('p', { class: 'dim' }, u.note) : '');

    const hand = run.hand.map((id, i) => {
      const why = whyNot(run, i, 'setup');
      const el = cardEl(id, { small: true, off: !!why, combo: hasMate(run, id), click: () => this.cardMenu(i) });
      return el;
    });
    const active = run.active.map((a, i) => {
      const id = a.copy ?? a.id;
      const pick = CARD[id]!.pick;
      const set = pick === 'first' ? true : a.sq !== undefined || a.unit !== undefined;
      return h('div', { class: 'live' }, cardEl(id, { small: true, left: a.left, tag: 'In play', click: () => this.activeMenu(i) }),
        pick === 'first' ? btn(a.sq === 1 ? 'He goes first' : 'You go first', () => { a.sq = a.sq === 1 ? 0 : 1; save(); this.draw(); }, { class: 'tiny' })
          : pick ? btn(this.picking === a ? 'Tap the board' : set ? 'Change' : pick === 'pawn' ? 'Choose pawn' : 'Choose square', () => { this.picking = this.picking === a ? null : a; this.sel = ''; this.draw(); this.marks(); }, { class: 'tiny' + (set ? '' : ' gold') }) : '');
    });
    this.side.replaceChildren(
      h('div', { class: 'setuphead' }, h('div', { class: 'who' }, hearts(run.hp, maxHp(run)), h('span', { class: 'money' }, icon('coin'), '$' + run.money)), h('div', { class: 'btns' }, btn('☰', () => this.onMenu(), { class: 'round', title: 'Menu' }), btn('Fight', () => this.start(), { class: 'gold big', id: 'fight' }))),
      h('div', { class: 'myrow' }, myBtn(() => myPage(run, this.ps, this.picking ? undefined : (p) => { this.sel = this.field[p.id - 1]?.key ?? ''; this.marks(); })), h('p', { class: 'dim tipline' }, this.picking ? (CARD[this.picking.copy ?? this.picking.id]!.pick === 'pawn' ? 'Tap one of your pawns.' : 'Tap a marked square.') : 'Move your pieces where you want them. Tap a card to read or play it.')),
      h('div', { class: 'cardrow' }, h('h3', null, `Your cards ${cardCount(run)}/${handLimit(run)}` + (active.length ? `, ${run.active.length} of ${slotLimit(run)} in play` : '')), h('div', { class: 'strip' }, active, hand.length || active.length ? hand : h('p', { class: 'dim' }, 'No cards waiting. You’ll find some along the way.'))));
  }
  private cardMenu(i: number): void {
    const { run } = this;
    const id = run.hand[i]!;
    const why = whyNot(run, i, 'setup');
    const shut = readCard(id, [!!why && h('p', { class: 'warn' }, why), id === 'x41' && !!copyTarget(run) && h('p', { class: 'dim' }, 'It will copy ' + CARD[copyTarget(run)]!.name + '.'),
      h('div', { class: 'btns' }, btn('Play', () => {
        shut();
        askChoices(run, i, (ch) => this.playIt(i, ch));
      }, { class: 'gold', off: !!why, id: 'play' }), btn('Keep it', () => shut()))]);
  }
  private playIt(i: number, ch: PlayChoice): void {
    const { run } = this;
    const msg = playCard(run, game.meta, i, ch);
    sfx('card');
    if (msg) toast(msg);
    this.refield();
    const a = run.active.at(-1);
    const pick = a && CARD[a.copy ?? a.id]!.pick;
    if (a && pick && pick !== 'first' && a.sq === undefined && a.unit === undefined) this.picking = a;
    save();
    this.draw();
    this.show();
  }
  private activeMenu(i: number): void {
    const { run } = this;
    const a = run.active[i]!;
    const shut = readCard(a.copy ?? a.id, [h('p', { class: 'dim' }, a.left ? `${a.left} battle${a.left > 1 ? 's' : ''} left.` : 'Stays in play.'),
      h('div', { class: 'btns' }, btn('Throw away', () => {
        shut();
        const no = modal('Throw it away?', [h('p', null, `${CARD[a.copy ?? a.id]!.name} will be gone for good.`), h('div', { class: 'btns' }, btn('Throw away', () => { no(); removeActive(run, i); this.picking = null; this.refield(); save(); this.draw(); this.show(); }), btn('Keep it', () => no(), { class: 'gold' }))]);
      }), btn('Close', () => shut(), { class: 'gold' }))]);
  }
  private async start(): Promise<void> {
    const missing = this.run.active.find((a) => {
      const p = CARD[a.copy ?? a.id]!.pick;
      return p && p !== 'first' && a.sq === undefined && a.unit === undefined;
    });
    if (missing && this.picking !== missing) {
      this.picking = missing;
      this.draw();
      this.marks();
      toast(`${CARD[missing.copy ?? missing.id]!.name}: choose first, or press Fight again to leave it to luck.`);
      return;
    }
    sfx('page');
    beginBattle(this.run, { ...this.place });
    save();
    this.close();
    await wait(50);
    this.go();
  }
}

/** Some cards ask which piece to give up, or which card to sell. */
export function askChoices(run: Run, i: number, ok: (ch: PlayChoice) => void): void {
  const id = run.hand[i]!;
  const c = CARD[id]!;
  const picks: Partial<Record<string, [PT, number][]>> = { e5: [['p', 1]], m8: [['p', 2]], m9: [['n', 1], ['b', 1]] };
  const pickUnits = (then: (u: number[]) => void): void => {
    const need = (picks[id] ?? []).filter(([t, n]) => run.army.filter((u) => u.t === t).length > n);
    if (!need.length) return then([]);
    const on = new Set<number>();
    const box = h('div', { class: 'units' });
    const good = (): boolean => need.every(([t, n]) => run.army.filter((u) => u.t === t && on.has(u.id)).length === n);
    const done = btn('Give up', () => { shut(); then([...on]); }, { class: 'gold', off: true });
    const draw = (): void => {
      box.replaceChildren(...run.army.filter((u) => need.some(([t]) => t === u.t)).map((u) => unitEl(u, { on: on.has(u.id), click: () => {
        if (on.has(u.id)) on.delete(u.id);
        else {
          const n = need.find(([t]) => t === u.t)![1];
          const same = [...on].filter((x) => run.army.find((y) => y.id === x)!.t === u.t);
          if (same.length >= n) on.delete(same[0]!);
          on.add(u.id);
        }
        draw();
      } })));
      done.disabled = !good();
    };
    draw();
    const shut = modal(c.name, [h('p', null, 'Choose what to give up: ' + need.map(([t, n]) => `${n} ${PIECE_NAME[t].toLowerCase()}${n > 1 ? 's' : ''}`).join(' and ') + '.'), box, h('div', { class: 'btns' }, done, btn('Cancel', () => shut()))]);
  };
  const pickTo = (then: (t: PT) => void): void => {
    const shut = modal(c.name, [h('p', null, id === 'm8' ? 'Which piece joins you?' : 'Turn them all into which?'), h('div', { class: 'units' }, (id === 'm8' ? tradeUp(run) : horses(run)).map((t) =>
      h('button', { type: 'button', class: 'unit', on: { click: () => { shut(); then(t); } } }, pimg(t), h('span', { class: 'uname' }, PIECE_NAME[t] + (id === 'm10' ? 's' : '')))))]);
  };
  if (id === 'm8') return pickUnits((units) => pickTo((to) => ok({ units, to })));
  if (id === 'm10') return pickTo((to) => ok({ to }));
  if (id === 'e6') {
    const shut = modal(c.name, [h('p', null, c.text), h('div', { class: 'strip wrap' }, run.hand.map((x, j) => j !== i && cardEl(x, { small: true, click: () => { shut(); ok({ card: j }); } })))]);
    return;
  }
  pickUnits((units) => ok({ units }));
}
export { upSeal };
