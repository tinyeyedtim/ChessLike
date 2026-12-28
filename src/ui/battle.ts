/** The battle screen: taps, previews, animation, the enemy's turns. */
import { CARD } from '../data/cards';
import { BOSSES, LINES, UNDERBOSSES } from '../data/foes';
import { aiLevel, T } from '../data/tuning';
import { jumpsTwice, reach } from '../engine/look';
import { LESSONS } from '../data/lessons';
import { copies, PIECE_NAME, UP, upText } from '../data/upgrades';
import { attacks, bestDead, doubles, firstTurn, genArms, inCheck, kings } from '../engine/moves';
import { calmLeft, known, legal, play, SUDDEN_AFTER, visible } from '../engine/play';
import { positions, type Review } from '../engine/review';
import type { Ev, Move, Piece, State } from '../engine/types';
import { activeIds, endBattle, isOn, lessonRun, type Run } from '../run/run';
import type { Ask } from './ai.worker';
import { danger, drive, music, sfx } from './audio';
import { face, hearts, myFace, pimg, readCard, readPiece } from './bits';
import { BoardView, bossPalette, flushTweens, INK, underPalette, type Mark, type SetName } from './board';
import { eyes, lastPanel, slam, splash } from './comic';
import { $, btn, h, hold, modal, say, toast, wait } from './dom';
import { foeBtn, foePage, HIS, myBtn, myPage } from './foe';
import { icon } from './icons';
import { lookAgainst } from './paint';
import { flood, sceneReady, setScene } from './stage';
import { game, save, saveSettings, settings } from './store';
import { endWords, foeName, nameOf, pieceNotes, turnWords } from './words';

let board: BoardView | null = null;
export const theBoard = (): BoardView => (board ??= new BoardView());

// ---------------------------------------------------------------- The thinking enemy
let worker: Worker | null = null;
let asks = 0;
const waiting = new Map<number, (v: { out?: unknown; err?: string }) => void>();
type Asked = Ask extends infer A ? (A extends Ask ? Omit<A, 'n'> : never) : never;
function ask(q: Asked): Promise<{ out?: unknown; err?: string }> {
  if (!worker) {
    worker = new Worker(new URL('./ai.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<{ n: number }>) => {
      waiting.get(e.data.n)?.(e.data as never);
      waiting.delete(e.data.n);
    };
    worker.onerror = () => {
      for (const f of waiting.values()) f({ err: 'worker' });
      waiting.clear();
      worker = null;
    };
  }
  const n = ++asks;
  return new Promise((ok) => {
    waiting.set(n, ok);
    worker!.postMessage({ ...q, n });
  });
}

/** Fits the board to the space the page leaves for it. */
export function fitBoard(): void {
  const spot = document.getElementById('spot');
  if (!spot || !board) return;
  const r = spot.getBoundingClientRect();
  const s = Math.min(r.width, r.height);
  board.fit(r.x + (r.width - s) / 2, r.y + (r.height - s) / 2, s);
}

/** Normal battles are the inked page: black and gray with blood red. So is a boss until he is found. Everyone else is in full color. */
export const inky = (run: Run, hidden: boolean): boolean => run.foe!.kind === 'normal' || (run.foe!.kind === 'boss' && hidden);

/** Sets up the right place, colors and chess sets for a fight. */
export async function dressBattle(run: Run, revealed: boolean): Promise<void> {
  const f = run.foe!;
  const b = theBoard();
  const unknown = f.kind === 'boss' && !run.bossKnown && !revealed;
  const me = async (): Promise<SetName> => ({ set: await lookAgainst(f.kind === 'normal' || unknown ? 'dark' : f.who), inkToo: true });
  if (f.kind === 'boss' && !unknown) {
    const boss = BOSSES.find((x) => x.id === f.who)!;
    const c = !f.fog || revealed ? 1 : 0;
    void setScene('boss-' + f.who, { color: c });
    await b.setup(run.N, INK, bossPalette(boss.colors), c, [await me(), { set: f.who, inkToo: true }], [c, c]);
  } else if (f.kind === 'underboss') {
    const u = UNDERBOSSES.find((x) => x.id === f.who)!;
    void setScene('under' + (UNDERBOSSES.indexOf(u) % 3), { color: 1 });
    await b.setup(run.N, INK, underPalette(u.color), 1, [await me(), { set: f.who, inkToo: false }], [1, 1]);
  } else {
    void setScene('desk' + ((run.battle + run.leg) % 3), { color: 1 });
    await b.setup(run.N, INK, INK, 0, [await me(), { set: 'dark', inkToo: true }], [0, 0]);
  }
}
export function battleMusic(run: Run, s: State | null): void {
  const f = run.foe!;
  const hidden = s ? s.fog[1] : f.fog;
  if (f.kind === 'normal') return music('battle');
  if (hidden || (!s && f.kind === 'boss' && !run.bossKnown)) return music('fog');
  music(f.kind === 'underboss' ? 'underboss' : f.who === 'mirror' ? 'last_king' : 'boss');
}

const ABILITY: Record<string, [string, string, string]> = {
  m18: ['Marching Orders', 'arrows', 'Move two different pawns this turn.'], jump: ['Double jump', 'horse', 'Your next knight move can be followed by a second jump.'],
  x18: ['Tempo Thief', 'hourglass', 'Take two turns in a row.'], x47: ['Freeze the Clock', 'snow', 'The enemy skips a turn after your move.'],
};
const LATER = 'Nobody can move twice on their first turn. You can use this from turn 2.';
const BONUS: Record<string, string> = {
  x2: 'Your pawn can move again.', breakthrough: 'Your rook can move again.', trample: 'Your knight can jump again.', encore: 'Your queen can move again, but not to give a new check.', x38: 'Your new piece can move at once.', jump: 'Jump again with the same knight.', m18: 'Move a second pawn.', x18: 'Take your second turn. It can’t give check.',
};

/** The sound of a capture, by who does it. */
const HIT: Record<string, string> = { p: 'STAB!', n: 'STOMP!', b: 'SLASH!', r: 'SMASH!', q: 'KRUNCH!', k: 'THUD!' };

export class Battle {
  s: State;
  private sel = 0;
  /** The enemy piece the player is looking at. */
  private peek = 0;
  private legal: Move[] = [];
  private busy = true;
  private dead = false;
  private showDanger = false;
  private zugMode = false;
  private planned = 0;
  private hint: Move | null = null;
  private cursor = -1;
  private saidHalf = false;
  private saidSudden = false;
  private el!: { foe: HTMLElement; me: HTMLElement; bar: HTMLElement; msg: HTMLElement; acts: HTMLElement };
  private cleanup: (() => void)[] = [];

  constructor(private run: Run, private done: () => void) {
    this.s = run.state!;
  }
  /** A card can keep the final boss secret until his king is found. */
  private get unknown(): boolean {
    return this.run.foe!.kind === 'boss' && !this.run.bossKnown && this.s.fog[1];
  }
  private get b(): BoardView {
    return theBoard();
  }

  async open(): Promise<void> {
    const { run } = this;
    const foe = h('section', { class: 'side foe', 'aria-label': 'Enemy' });
    const me = h('section', { class: 'side me', 'aria-label': 'You' });
    const msg = h('div', { class: 'msg', role: 'status' });
    const acts = h('div', { class: 'acts' });
    const bar = h('div', { class: 'bar' });
    this.el = { foe, me, bar, msg, acts };
    $('ui').replaceChildren(h('main', { class: 'battle' + (this.inky ? ' inky' : '') }, foe, h('div', { id: 'spot' }), h('section', { class: 'side low' }, msg, acts, me, bar)));
    fitBoard();
    await dressBattle(run, !this.s.fog[1]);
    if (this.dead) return;
    this.b.zoom = 1;
    this.b.pan = { x: 0, y: 0 };
    this.b.show(true);
    fitBoard();
    battleMusic(run, this.s);
    this.settle();
    this.listen();
    danger(this.s.hp[0] <= 3);
    if (run.foe!.kind !== 'normal' && this.s.tn[0] + this.s.tn[1] === 0) await this.intro();
    this.busy = false;
    void this.next();
  }
  close(): void {
    this.dead = true;
    this.cleanup.forEach((f) => f());
    this.b.show(false);
    danger(false);
    drive(false);
  }

  private async intro(): Promise<void> {
    const f = this.run.foe!;
    const boss = BOSSES.find((x) => x.id === f.who);
    const u = UNDERBOSSES.find((x) => x.id === f.who);
    const kick = boss ? `Final boss of run ${this.run.leg}` : 'Underboss';
    sfx(boss ? 'boom' : 'page');
    if (this.unknown) return splash({ who: '', kick, name: 'Unknown', text: 'A card keeps him hidden. Find his king to see his face.', colors: ['#3c3c45', '#0a0a10'], inky: true });
    return splash({ who: f.who, kick, name: foeName(f.who), text: boss ? `${boss.trait}: ${boss.text}` : u!.note, colors: boss ? [boss.colors[1], boss.colors[0]] : ['#ffd400', u!.color], inky: this.inky });
  }
  /** Who shows his eyes in the big moments. Empty while he is a secret. */
  private get foeFace(): string {
    return this.unknown ? '' : this.run.foe!.who || 'dark';
  }
  private get inky(): boolean {
    return inky(this.run, this.s.fog[1]);
  }

  // ------------------------------------------------------------ Showing the position
  private seen(): Uint8Array {
    return visible(this.s, 0);
  }
  private settle(): void {
    const k = known(this.s, 0);
    this.b.sync(k.ps);
    this.b.setFog(this.s.fog[1] ? this.seen() : null);
    this.ground();
    this.legal = this.s.turn === 0 && !this.s.over ? legal(this.s, true) : [];
    this.hud();
    this.mark();
  }
  private ground(): void {
    const { s } = this;
    const N = s.N;
    const out: Parameters<BoardView['ground']>[0] = [];
    if (s.trait.includes('tide') && Math.max(s.tn[0], s.tn[1]) >= 7) for (let y = 0; y < N; y++) out.push({ sq: y * N, kind: 'tide' }, { sq: y * N + N - 1, kind: 'tide' });
    s.walls.forEach((sq) => out.push({ sq, kind: 'wall' }));
    s.paint.forEach((p) => (p.side === 1 ? 3 - s.tn[0] : 3 - s.tn[1]) > 0 && out.push({ sq: p.sq, kind: 'paint' }));
    // Traps the enemy hid stay hidden.
    s.sand.forEach((p) => p.side === 0 && out.push({ sq: p.sq, kind: 'sand' }));
    s.mines.forEach((p) => p.side === 0 && out.push({ sq: p.sq, kind: 'mine' }));
    this.b.ground(out);
  }
  private moveSq(m: Move): number {
    if (m.k === 'm') return m.to;
    if (m.k === 'swap') return this.s.ps.find((p) => p.id === (m.id === this.sel ? m.id2 : m.id))?.sq ?? -1;
    return -1;
  }
  private mine(m: Move): boolean {
    return (m.k === 'm' && m.id === this.sel) || (m.k === 'swap' && (m.id === this.sel || m.id2 === this.sel));
  }
  /** Damage a move would do, from what the player can see. Undefined while the king is hidden. */
  private preview(m: Move): { amt: number; why: string[] } | null {
    if (!settings.preview) return null;
    const k = known(this.s, 0);
    if (!k.ps.some((p) => p.side === 1 && p.t === 'k')) return null;
    try {
      const n = play(k, m);
      let amt = 0;
      const why: string[] = [];
      for (const e of n.ev ?? []) if (e.e === 'dmg' && e.side === 1) {
        amt += e.amt;
        why.push(...e.why);
      }
      return amt > 0 ? { amt, why } : null;
    } catch {
      return null;
    }
  }
  private mark(): void {
    const { s } = this;
    const out: { sq: number; m: Mark; dmg?: number; star?: boolean }[] = [];
    const vis = known(s, 0).ps;
    for (const side of [1, 0] as const) {
      const p = vis.find((x) => x.id === s.last[side]);
      if (p && s.turn !== side) out.push({ sq: p.sq, m: 'last' });
    }
    const p = s.ps.find((x) => x.id === this.sel);
    this.b.selected = p?.id ?? 0;
    if (p) {
      out.push({ sq: p.sq, m: 'sel' });
      const best = new Map<number, { sq: number; m: Mark; dmg?: number }>();
      for (const m of this.legal) {
        if (!this.mine(m)) continue;
        const sq = this.moveSq(m);
        const d = this.preview(m)?.amt;
        const old = best.get(sq);
        if (old && (old.dmg ?? 0) >= (d ?? 0)) continue;
        best.set(sq, { sq, m: m.k === 'swap' ? 'swap' : m.k === 'm' && m.cap >= 0 ? 'take' : 'move', dmg: d });
      }
      out.push(...best.values());
    }
    const foe = vis.find((x) => x.id === this.peek);
    if (foe) out.push({ sq: foe.sq, m: 'peek' }, ...reach(s, foe.id).map((r) => ({ sq: r.sq, m: ('foe' + r.kind) as Mark, star: !!r.by })));
    if (this.hint?.k === 'm') out.push({ sq: this.hint.from, m: 'hint' }, { sq: this.hint.to, m: 'hint' });
    if (this.zugMode) vis.filter((x) => x.side === 1).forEach((x) => out.push({ sq: x.sq, m: 'pick' }));
    const plan = vis.find((x) => x.id === this.planned);
    if (plan) out.push({ sq: plan.sq, m: 'hint' });
    if (this.cursor >= 0) out.push({ sq: this.cursor, m: 'pick' });
    const checks: number[] = [];
    for (const side of [0, 1] as const) if (inCheck(s, side)) for (const k of kings(s, side)) if (vis.some((v) => v.id === k.id) && !k.fake && s.ps.some((a) => a.side !== side && attacks(s, a, k.sq))) checks.push(k.sq);
    this.b.marks(out, checks);
    this.drawDanger();
  }
  private drawDanger(): void {
    if (!this.showDanger) return this.b.setDanger([]);
    const k = known(this.s, 0);
    const list: number[] = [];
    for (let q = 0; q < k.N * k.N; q++) if (k.ps.some((p) => p.side === 1 && attacks(k, p, q))) list.push(q);
    this.b.setDanger(list);
  }

  private hud(): void {
    const { s, run } = this;
    const f = this.unknown ? { ...run.foe!, who: '' } : run.foe!;
    const boss = BOSSES.find((x) => x.id === f.who);
    const u = UNDERBOSSES.find((x) => x.id === f.who);
    const set = f.who || 'dark';
    const chip = (id: string, extra = ''): HTMLElement => h('button', { type: 'button', class: 'chip ' + CARD[id]!.tier, on: { click: () => readCard(id) } }, CARD[id]!.name + extra);
    document.querySelector('.battle')?.classList.toggle('inky', this.inky);
    const takenIds = s.dead.filter((p) => p.side === 1).map((p) => p.t);
    this.el.foe.replaceChildren(
      h('div', { class: 'who' }, face(this.foeFace || 'unknown', this.inky ? 'gray' : ''), h('div', null, h('h2', null, f.who ? foeName(f.who) : this.unknown ? 'Unknown' : 'The enemy'), hearts(Math.max(0, s.hp[1]), s.max[1])), takenIds.length > 0 ? h('div', { class: 'taken', 'aria-label': 'Enemy pieces you have captured' }, takenIds.map((t) => pimg(t, set))) : ''),
      h('div', { class: 'chips' }, foeBtn(() => this.army()), boss && h('button', { type: 'button', class: 'chip trait', on: { click: () => modal(boss.name, [h('div', { class: 'rowtop' }, pimg('k', boss.id), h('div', null, h('p', null, h('b', null, boss.trait + ': '), boss.text), h('p', { class: 'dim' }, 'Tip: ' + boss.tip)))]) } }, boss.trait),
        f.mods.map((m) => chip(m)), f.stacked && h('span', { class: 'chip' }, 'Stacked: pays double'), f.rich && !f.stacked && h('span', { class: 'chip' }, icon('coin'), 'Rich'), s.fog[1] && h('span', { class: 'chip fogchip' }, icon('fog'), 'His king: Unknown'), u && !f.mods.length && u.note));
    this.el.me.replaceChildren(
      h('div', { class: 'who' }, face(myFace(), this.inky ? 'gray' : ''), h('div', null, h('h2', null, 'You'), hearts(Math.max(0, s.hp[0]), s.max[0])), s.dead.some((p) => p.side === 0) ? h('div', { class: 'taken', 'aria-label': 'Your captured pieces' }, s.dead.filter((p) => p.side === 0).map((p) => pimg(p.t))) : ''),
      h('div', { class: 'chips' }, myBtn(() => this.mineArmy()), run.active.map((a) => chip(a.copy ?? a.id, a.left ? ` (${a.left})` : '')), run.buffs.length > 0 && h('span', { class: 'chip' }, `${run.buffs.length} buff${run.buffs.length > 1 ? 's' : ''}`)));
    // Abilities
    const acts: HTMLElement[] = [];
    if (s.turn === 0 && !s.over && !this.busy) {
      const arms = genArms(s, 0);
      const armed = Object.keys(s.u[0]).filter((k) => k.startsWith('arm:') && s.u[0][k]).map((k) => k.slice(4));
      for (const use of new Set([...arms.flatMap((a) => (a.k === 'arm' ? [a.use] : [])), ...armed])) {
        const [n, ic, tx] = ABILITY[use]!;
        acts.push(this.act(n, ic, tx, () => this.doArm({ k: 'arm', use }), armed.includes(use)));
      }
      if (firstTurn(s, 0)) for (const a of doubles(s, 0)) if (a.k === 'arm') {
        const [n, ic, tx] = ABILITY[a.use]!;
        const b = this.act(`${n}: from turn 2`, ic, `${tx} ${LATER}`, () => this.message(LATER));
        b.classList.add('later');
        acts.push(b);
      }
      if (arms.some((a) => a.k === 'zug')) acts.push(this.act('Zugzwang', 'target', CARD.x29!.text, () => {
        this.zugMode = !this.zugMode;
        this.sel = 0;
        this.peek = 0;
        this.message(this.zugMode ? 'Tap the enemy piece that must move.' : '');
        this.mark();
      }, this.zugMode));
      if (this.legal.some((m) => m.k === 'raise')) acts.push(this.act('Back From the Dead', 'ghost', `Bring back your ${PIECE_NAME[bestDead(s, 0)!.base].toLowerCase()}. It uses your turn.`, () => this.go(this.legal.find((m) => m.k === 'raise')!)));
      const g = this.legal.find((m) => m.k === 'gambit');
      if (g) acts.push(this.act("Queen's Gambit", 'crown', CARD.x25!.text, () => {
        const shut = modal("Queen's Gambit", [h('p', null, CARD.x25!.text), h('div', { class: 'btns' }, btn('Give her up', () => { shut(); this.go(g); }, { class: 'gold' }), btn('Keep her', () => shut()))]);
      }));
      if (isOn(run, 'e44') && !s.u[0].e44) acts.push(this.act('Hint', 'bulb', CARD.e44!.text, () => void this.doHint()));
      if (run.undo && isOn(run, 'm47') && !s.u[0].m47) acts.push(this.act('Take It Back', 'undo', CARD.m47!.text, () => this.doUndo('m47')));
      else if (run.undo && isOn(run, 'e45') && !s.u[0].e45) acts.push(this.act('Butterfingers', 'undo', CARD.e45!.text, () => this.doUndo('e45')));
      if (run.lesson) acts.push(btn('Skip the lesson', () => this.leaveLesson(), { id: 'skiplesson' }));
      if (s.bonus) acts.push(btn('Done', () => this.go({ k: 'pass' }), { class: 'gold' }));
    }
    this.el.acts.replaceChildren(...acts);
    const calm = calmLeft(s);
    this.el.bar.replaceChildren(
      h('span', { class: 'turn', title: `Battle ${run.battle} of ${T.lastBattle}` }, run.lesson ? `Lesson ${run.lesson} of ${LESSONS.length}` : `Turn ${Math.min(s.tn[0], s.tn[1]) + 1}`),
      h('span', { class: 'calm' + (calm <= 2 ? ' hot' : ''), title: `After ${SUDDEN_AFTER} quiet turns, both kings lose 1 health every turn until someone does damage with a check, captures or moves a pawn.` }, icon('hourglass'), calm ? `Sudden death in ${calm}` : 'Sudden death'),
      this.dangerBtn(),
      this.b.zoom > 1 ? btn(icon('zoom'), () => { this.b.setZoom(1, 0, 0); this.hud(); }, { class: 'round', title: 'Show the whole board' }) : '',
      btn('☰', () => this.menu(), { class: 'round', title: 'Menu' }));
  }
  private dangerBtn(): HTMLElement {
    const b = btn(icon('eye'), () => {
      this.showDanger = !this.showDanger;
      b.classList.toggle('on', this.showDanger);
      b.setAttribute('aria-pressed', String(this.showDanger));
      this.drawDanger();
    }, { class: 'round' + (this.showDanger ? ' on' : ''), title: 'Show squares the enemy pieces you can see attack (hold D)' });
    b.setAttribute('aria-pressed', String(this.showDanger));
    return b;
  }
  private act(n: string, ic: string, text: string, f: () => void, on = false): HTMLElement {
    const b = btn([icon(ic), n], f, { class: 'ability' + (on ? ' on' : ''), title: text });
    hold(b, () => modal(n, [h('p', null, text)]));
    return b;
  }
  private message(t: string): void {
    this.el.msg.textContent = t;
    if (t) say(t);
  }
  onMenu: () => void = () => undefined;
  private menu(): void {
    this.onMenu();
  }

  // ------------------------------------------------------------ Taps
  private listen(): void {
    const cv = $('stage');
    const pts = new Map<number, { x: number; y: number }>();
    let down: { x: number; y: number; sq: number; t: number; drag: number; pan: boolean; held: boolean } | null = null;
    let pinch = 0;
    const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement | Window | Document, n: K | string, f: (e: never) => void, o?: AddEventListenerOptions): void => {
      el.addEventListener(n, f as EventListener, o);
      this.cleanup.push(() => el.removeEventListener(n, f as EventListener, o));
    };
    on(cv, 'pointerdown', (e: PointerEvent) => {
      if (this.busy && !this.s.over) flushTweens();
      // The first finger down means no other finger is. Forgets any whose lift the browser never reported.
      if (e.isPrimary) {
        pts.clear();
        if (down) clearTimeout(down.t);
        down = null;
      }
      cv.setPointerCapture?.(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        pinch = Math.hypot(a!.x - b!.x, a!.y - b!.y);
        if (down) clearTimeout(down.t);
        down = null;
        return;
      }
      if (e.button === 2) return;
      const sq = this.b.at(e.clientX, e.clientY);
      const d = { x: e.clientX, y: e.clientY, sq, t: 0, drag: 0, pan: false, held: false };
      d.t = window.setTimeout(() => {
        d.held = true;
        pts.clear();
        this.read(sq);
      }, 430);
      down = d;
    });
    on(cv, 'pointermove', (e: PointerEvent) => {
      const p = pts.get(e.pointerId);
      if (!p) return this.hover(e);
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        const n = Math.hypot(a!.x - b!.x, a!.y - b!.y);
        this.b.setZoom((this.b.zoom * n) / (pinch || n), (a!.x + b!.x) / 2, (a!.y + b!.y) / 2);
        pinch = n;
        return;
      }
      if (!down || down.held) return;
      if (!down.drag && !down.pan && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 9) {
        clearTimeout(down.t);
        const mine = this.s.ps.find((q) => q.sq === down!.sq && q.side === 0);
        if (mine && !this.busy && this.s.turn === 0 && this.canPick(mine)) {
          this.pick(mine);
          down.drag = mine.id;
        } else down.pan = true;
      }
      if (down.drag) {
        const v = this.b.shown.get(down.drag);
        if (v) this.b.drag(v, e.clientX, e.clientY);
      } else if (down.pan && this.b.zoom > 1) this.b.panBy(dx, dy);
    });
    const up = (e: PointerEvent): void => {
      pts.delete(e.pointerId);
      const d = down;
      down = null;
      if (!d) return;
      clearTimeout(d.t);
      if (d.held || d.pan || e.type === 'pointercancel') return;
      const sq = this.b.at(e.clientX, e.clientY);
      if (d.drag) {
        const v = this.b.shown.get(d.drag);
        if (v) this.b.home(v);
        if (sq >= 0 && sq !== d.sq) this.tap(sq, true);
        return;
      }
      if (sq >= 0) this.tap(sq);
      else {
        this.sel = 0;
        this.mark();
      }
    };
    on(cv, 'pointerup', up);
    on(cv, 'pointercancel', up);
    on(cv, 'lostpointercapture', (e: PointerEvent) => pts.delete(e.pointerId));
    on(cv, 'contextmenu', (e: MouseEvent) => {
      e.preventDefault();
      // Phones send this for a long press too, when the page is already open.
      if (document.querySelector('.back')) return;
      if (down) clearTimeout(down.t);
      down = null;
      this.read(this.b.at(e.clientX, e.clientY));
    });
    on(cv, 'wheel', (e: WheelEvent) => {
      e.preventDefault();
      this.b.setZoom(this.b.zoom * (e.deltaY < 0 ? 1.12 : 0.89), e.clientX, e.clientY);
    }, { passive: false });
    on(document, 'keydown', (e: KeyboardEvent) => this.key(e));
    on(document, 'keyup', (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'd' && this.showDanger) {
        this.showDanger = false;
        this.hud();
        this.drawDanger();
      }
    });
    const ro = new ResizeObserver(() => fitBoard());
    ro.observe($('spot'));
    this.cleanup.push(() => ro.disconnect());
  }
  private hover(e: PointerEvent): void {
    if (e.pointerType !== 'mouse' || !this.sel || this.busy) return;
    const sq = this.b.at(e.clientX, e.clientY);
    const m = this.legal.find((x) => this.mine(x) && this.moveSq(x) === sq);
    const p = m && this.preview(m);
    const t = p ? `Deals ${p.amt} damage${p.why.length ? ': ' + [...new Set(p.why.map(nameOf).filter(Boolean))].join(', ') : ''}` : '';
    if (this.el.msg.textContent !== t) this.el.msg.textContent = t;
  }
  private key(e: KeyboardEvent): void {
    if (document.querySelector('.back')) return;
    const N = this.s.N;
    const k = e.key;
    if (k.toLowerCase() === 'd' && !e.repeat) {
      this.showDanger = true;
      this.drawDanger();
      return;
    }
    if (k === 'Escape') {
      if (this.sel || this.zugMode || this.peek) {
        this.sel = 0;
        this.unpeek();
        this.zugMode = false;
        this.mark();
      } else this.menu();
      return;
    }
    const step = { ArrowUp: N, ArrowDown: -N, ArrowLeft: -1, ArrowRight: 1 }[k];
    if (step !== undefined) {
      e.preventDefault();
      const c = this.cursor < 0 ? kings(this.s, 0)[0]!.sq : this.cursor;
      const x = (c % N) + (Math.abs(step) === 1 ? step : 0);
      const y = Math.floor(c / N) + (Math.abs(step) === N ? Math.sign(step) : 0);
      if (x >= 0 && y >= 0 && x < N && y < N) this.cursor = y * N + x;
      this.mark();
      say(this.describe(this.cursor));
      return;
    }
    if ((k === 'Enter' || k === ' ') && this.cursor >= 0 && !(e.target as HTMLElement).closest?.('button')) {
      e.preventDefault();
      this.tap(this.cursor);
    }
    if (k === '?' && this.cursor >= 0) this.read(this.cursor);
  }
  private describe(sq: number): string {
    const n = String.fromCharCode(97 + (sq % this.s.N)) + (Math.floor(sq / this.s.N) + 1);
    if (this.s.fog[1] && !this.seen()[sq]) return n + ', unknown';
    const p = known(this.s, 0).ps.find((x) => x.sq === sq);
    return n + (p ? `, ${p.side ? 'enemy' : 'your'} ${PIECE_NAME[p.t].toLowerCase()}` : ', empty');
  }
  private canPick(p: Piece): boolean {
    return p.side === 0 && this.legal.some((m) => (m.k === 'm' && m.id === p.id) || (m.k === 'swap' && (m.id === p.id || m.id2 === p.id)));
  }
  private pick(p: Piece): void {
    this.unpeek();
    if (this.sel !== p.id) sfx('pick');
    this.sel = p.id;
    this.mark();
  }
  private tap(sq: number, dragged = false): void {
    if (this.busy || this.s.turn !== 0 || this.s.over) return;
    const here = known(this.s, 0).ps.find((p) => p.sq === sq);
    if (this.zugMode) {
      this.zugMode = false;
      const m = here && genArms(this.s, 0).find((a) => a.k === 'zug' && a.id === here.id);
      if (m) return this.doArm(m);
      this.message('');
      return this.mark();
    }
    if (this.sel) {
      const ms = this.legal.filter((m) => this.mine(m) && this.moveSq(m) === sq);
      if (ms.length) return this.pickMove(ms);
    }
    if (dragged) {
      sfx('no');
      return this.mark();
    }
    if (here?.side === 0) {
      if (here.id === this.sel) {
        this.sel = 0;
        return this.mark();
      }
      if (this.canPick(here)) {
        this.message('');
        return this.pick(here);
      }
      sfx('no');
      const v = this.b.shown.get(here.id);
      if (v) void this.b.jolt(v);
      this.message(here.fr > 0 ? 'That piece is frozen for now.' : this.s.bonus ? BONUS[this.s.bonus.why] ?? '' : inCheck(this.s, 0) ? 'You’re in check. That piece can’t help.' : 'That piece has no legal move.');
      return;
    }
    this.sel = 0;
    if (here && here.id !== this.peek) this.look(here);
    else this.unpeek();
    this.mark();
  }
  /** Shows what an enemy piece can do, and what is special about it. */
  private look(p: Piece): void {
    this.peek = p.id;
    document.querySelector('.peektip')?.remove();
    sfx('pick');
    const name = 'Enemy ' + PIECE_NAME[p.t].toLowerCase();
    const cards = [...new Set(reach(this.s, p.id).filter((r) => r.by && !p.ups.includes(r.by)).map((r) => (r.by === 'arch' ? (p.t === 'b' ? 'x15' : 'x16') : r.by)))];
    if (jumpsTwice(this.s, p) && !p.ups.includes('djump')) cards.push('x9');
    const all = [...new Set([...p.ups, ...cards])];
    const only = all.length === 1 ? (UP[all[0]!] && upText(all[0]!, copies(p.ups, all[0]!))) ?? CARD[all[0]!]?.text : '';
    this.message(p.fr > 0 ? `${name}: can’t move for now.` : !all.length ? `${name}: moves as usual.` : only ? `${name}. ${nameOf(all[0]!)}: ${only}` : `${name}: ${all.map(nameOf).join(', ')}.`);
    if (all.length) this.el.msg.append(' ', btn('Read more', () => this.read(p.sq), { class: 'tiny' }));
  }
  private unpeek(): void {
    if (!this.peek) return;
    this.peek = 0;
    this.message(this.standing());
  }
  /** The page with everything known about the enemy. */
  private army(): void {
    const f = this.run.foe!;
    document.querySelector('.peektip')?.remove();
    foePage({
      who: this.unknown ? '' : f.who, secret: this.unknown, cards: f.mods, more: false, pieces: known(this.s, 0).ps.filter((p) => p.side === 1), fog: this.s.fog[1],
      show: this.s.turn === 0 && !this.busy && !this.s.over ? (p) => {
        this.sel = 0;
        this.look(p);
        this.mark();
      } : undefined,
    });
  }
  /** The same page about the player's own army. */
  private mineArmy(): void {
    document.querySelector('.peektip')?.remove();
    myPage(this.run, this.s.ps.filter((p) => p.side === 0), this.s.turn === 0 && !this.busy && !this.s.over ? (p) => {
      this.sel = 0;
      this.zugMode = false;
      this.unpeek();
      this.tap(p.sq);
    } : undefined);
  }
  /** Several moves can lead to one square: promotions, or one that spends a card. */
  private pickMove(ms: Move[]): void {
    const promos = ms.filter((m) => m.k === 'm' && m.promo);
    if (promos.length) {
      const seen = new Set<string>();
      const list = promos.filter((m) => m.k === 'm' && !m.use).concat(promos).filter((m) => m.k === 'm' && !seen.has(m.promo!) && seen.add(m.promo!));
      const shut = modal('Promote to', [h('div', { class: 'units' }, list.map((m) => m.k === 'm' && h('button', { type: 'button', class: 'unit', on: { click: () => { shut(); this.go(m); } } }, pimg(m.promo!), h('span', { class: 'uname' }, PIECE_NAME[m.promo!]))))]);
      return;
    }
    const plain = ms.find((m) => m.k === 'm' && !m.use && !m.castle);
    const kinds = new Map<string, Move>();
    for (const m of ms) kinds.set(m.k === 'swap' ? 'Swap places' + (m.use ? ` (${nameOf(m.use)})` : '') : m.k === 'm' ? (m.castle ? 'Castle' : m.use ? nameOf(m.use) : 'Move') : '', m);
    if (plain && ![...kinds.keys()].some((k) => k === 'Castle')) return this.go(plain);
    if (kinds.size === 1) return this.go(ms[0]!);
    const shut = modal('Which move?', [h('div', { class: 'btns' }, [...kinds].map(([n, m]) => btn(n, () => { shut(); this.go(m); })))]);
  }

  /** Reads a square: a piece, its upgrades and state, or "Unknown". */
  private read(sq: number): void {
    if (sq < 0) return;
    if (this.s.fog[1] && !this.seen()[sq]) return void modal('Unknown', [h('p', null, 'This part of the board is hidden in black smoke. Move a piece so that it could reach this square, and you’ll see what’s there.')]);
    const p = known(this.s, 0).ps.find((x) => x.sq === sq);
    if (!p) {
      const m = this.sel ? this.legal.find((x) => this.mine(x) && this.moveSq(x) === sq) : undefined;
      const d = m && this.preview(m);
      if (d) modal(`${d.amt} damage`, [h('p', null, 'A check here hits the enemy king.'), h('ul', null, [...new Set(d.why.map(nameOf).filter(Boolean))].map((w) => h('li', null, w)))]);
      return;
    }
    readPiece(p.t, p.ups, { tip: p.side ? HIS : '', set: p.side ? (!this.unknown && this.run.foe!.who) || 'dark' : undefined, title: (p.side ? 'Enemy ' : 'Your ') + PIECE_NAME[p.t].toLowerCase(), notes: pieceNotes(p) });
  }

  // ------------------------------------------------------------ Turns
  private doArm(m: Move): void {
    this.peek = 0;
    sfx('card');
    this.s = play(this.s, m);
    this.run.tale?.ms.push(m);
    if (m.k === 'zug') toast('He has to move that piece next turn.');
    else if (m.k === 'arm' && this.s.u[0]['arm:' + m.use]) this.message(ABILITY[m.use]![2]);
    else this.message('');
    this.sel = 0;
    this.keep();
    this.settle();
  }
  private keep(): void {
    this.run.state = this.s;
    save();
  }
  private async doHint(): Promise<void> {
    this.busy = true;
    this.message('Thinking…');
    const r = await ask({ s: this.s, lv: { depth: 2, noise: 0, blunder: 0, ms: 900 }, seed: this.s.rng, kind: 'move' });
    if (this.dead) return;
    this.busy = false;
    this.hint = (r.out as Move) ?? null;
    this.s = { ...this.s, u: [{ ...this.s.u[0], e44: 1 }, this.s.u[1]] };
    this.keep();
    this.message(this.hint?.k === 'm' ? 'Try this one.' : 'Use one of your abilities.');
    this.settle();
  }
  private doUndo(id: 'm47' | 'e45'): void {
    const old = this.run.undo!;
    sfx('page');
    this.s = { ...old, u: [{ ...old.u[0], ...(this.s.u[0].e44 ? { e44: 1 } : {}), ...(this.s.u[0].m47 ? { m47: 1 } : {}), ...(this.s.u[0].e45 ? { e45: 1 } : {}), [id]: 1 }, old.u[1]] };
    this.run.undo = null;
    this.rewind(old);
    this.sel = 0;
    this.peek = 0;
    this.hint = null;
    this.planned = 0;
    this.keep();
    danger(this.s.hp[0] <= 3);
    this.settle();
    this.message('Your last move is undone.');
  }
  /** Forgets the moves that were taken back. */
  private rewind(to: State): void {
    const { tale } = this.run;
    if (!tale) return;
    const at = positions(tale).findLastIndex((s) => s.tn[0] === to.tn[0] && s.tn[1] === to.tn[1] && s.turn === 0 && !s.bonus && s.rng === to.rng && s.ps.every((p, i) => p.sq === to.ps[i]?.sq));
    this.run.tale = at < 0 ? null : { s: tale.s, ms: tale.ms.slice(0, at) };
  }
  private go(m: Move): void {
    void this.turn(m);
  }
  private async turn(m: Move): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    if (!this.s.bonus) this.run.undo = this.s;
    this.sel = 0;
    this.peek = 0;
    this.hint = null;
    this.planned = 0;
    this.message('');
    await this.advance(m);
    if (this.dead) return;
    this.busy = false;
    void this.next();
  }
  /** Plays one move, saves, then shows it. */
  private async advance(m: Move): Promise<void> {
    const before = this.s;
    const after = play(before, m);
    this.s = after;
    this.run.tale?.ms.push(m);
    this.count(after.ev ?? []);
    this.keep();
    this.legal = [];
    this.b.marks([]);
    this.b.setDanger([]);
    this.b.selected = 0;
    await this.animate(before, after);
    if (this.dead) return;
    this.settle();
    danger(this.s.hp[0] <= 3 && !this.s.over);
    if (this.s.trait.includes('mirror')) drive(this.s.hp[1] <= this.s.max[1] / 2 && !this.s.over);
  }
  private count(ev: readonly Ev[]): void {
    const st = this.run.stats;
    for (const e of ev) {
      if (e.e === 'dmg') {
        if (e.side === 1) {
          st.damage += e.amt;
          if (e.amt > st.bestDamage) {
            st.bestDamage = e.amt;
            const why = [...new Set(e.why.map(nameOf).filter(Boolean))].join(', ');
            st.best = `${e.amt} damage in one blow${why ? ` (${why})` : ''}, battle ${this.run.battle}`;
          }
        } else st.taken += e.amt;
      } else if (e.e === 'cap' && this.s.dead.some((p) => p.id === e.id && p.side === 1)) st.captures++;
    }
  }
  /** What the message line says at rest on the player's turn. */
  private standing(): string {
    if (this.s.bonus) return BONUS[this.s.bonus.why] ?? 'You can move again.';
    if (inCheck(this.s, 0)) return 'Check! Your king is under attack.';
    return this.run.lesson ? LESSONS[this.run.lesson - 1]!.say : '';
  }
  private async next(): Promise<void> {
    while (!this.dead) {
      if (this.s.over) return this.finish();
      if (this.s.turn === 0) {
        this.busy = false;
        this.hud();
        const t = this.standing();
        if (t) this.message(t);
        if (!settings.peeked && !this.run.lesson && known(this.s, 0).ps.some((p) => p.side === 1 && p.ups.length)) {
          settings.peeked = true;
          saveSettings();
          toast('The symbols under a piece are its upgrades. Tap an enemy piece to see what it can do.', 'peektip');
        }
        this.mark();
        if (isOn(this.run, 'm48') && !this.s.bonus && !this.planned) void this.readMind();
        return;
      }
      this.busy = true;
      this.hud();
      const t0 = performance.now();
      const slow = setTimeout(() => this.message('The enemy is thinking…'), 900);
      const lv = aiLevel(this.run.battle, this.run.leg, this.run.practice ? 1 : this.run.diff);
      const s = this.s;
      const r = await ask({ s, lv, seed: (s.rng ^ (s.tn[1] * 7919 + s.moved.length)) >>> 0, kind: 'move' });
      clearTimeout(slow);
      if (this.dead) return;
      if (this.el.msg.textContent?.startsWith('The enemy')) this.message('');
      let m = r.out as Move | undefined;
      if (!m || r.err) m = legal(s)[0] ?? { k: 'pass' };
      const rest = (settings.fast ? 200 : 520) - (performance.now() - t0);
      if (rest > 0) await wait(rest);
      if (this.dead) return;
      await this.advance(m);
    }
  }
  private async readMind(): Promise<void> {
    const s = this.s;
    const r = await ask({ s, lv: { depth: 2, noise: 0, blunder: 0, ms: 400 }, seed: s.rng, kind: 'plan' });
    if (this.dead || this.s !== s || !r.out) return;
    this.planned = r.out as number;
    const p = known(s, 0).ps.find((x) => x.id === this.planned);
    this.message(p ? `Mind Reader: he would like to move his ${PIECE_NAME[p.t].toLowerCase()}.` : 'Mind Reader: Unknown.');
    this.mark();
  }

  // ------------------------------------------------------------ Showing what happened
  private async animate(a: State, z: State): Promise<void> {
    const b = this.b;
    const seen1 = new Set(known(z, 0).ps.map((p) => p.id));
    const vis = this.seen();
    const ev = z.ev ?? [];
    const at = (id: number): Piece | undefined => z.ps.find((p) => p.id === id) ?? z.dead.find((p) => p.id === id) ?? a.ps.find((p) => p.id === id);
    const kingSq = (side: 0 | 1): number => {
      for (const k of kings(z, side)) if (b.shown.has(k.id)) return b.shown.get(k.id)!.sq;
      return -1;
    };
    const skip = new Set<Ev>();
    for (let i = 0; i < ev.length; i++) {
      const e = ev[i]!;
      if (this.dead) return;
      if (skip.has(e)) continue;
      switch (e.e) {
        case 'move':
          await this.showMove(e, a, z, seen1);
          break;
        case 'cap': {
          const mv = ev.slice(i + 1).find((x) => x.e === 'move' && x.id === e.by);
          const v = b.shown.get(e.id);
          if (mv && mv.e === 'move') {
            skip.add(mv);
            const run = this.showMove(mv, a, z, seen1, true);
            await run;
          }
          sfx('capture');
          if (v) {
            const mine = v.side === 0;
            // A taker the player can't see keeps his kind a secret.
            b.word(v.sq, b.shown.has(e.by) ? HIT[at(e.by)!.t]! : 'SNATCH!', 0.95);
            void b.fall(v, Math.random() < 0.5 ? 1 : -1);
            if (mine && !b.shown.has(e.by)) toast(`Something in the fog took your ${PIECE_NAME[at(e.id)!.t].toLowerCase()}.`);
          }
          await wait(settings.fast ? 40 : 110);
          break;
        }
        case 'gone': {
          const v = b.shown.get(e.id);
          if (v) {
            sfx('capture');
            await b.fall(v);
            this.tell(e.why, e.sq);
          }
          break;
        }
        case 'bounce': {
          const v = b.shown.get(e.by);
          const t = b.shown.get(e.id);
          sfx('no');
          if (v) await b.bump(v, e.sq);
          if (t) {
            b.ring(t.sq, 0xffd400);
            b.word(t.sq, 'KLANG!', 0.8);
            b.float(t.sq, 'Blocked!', 'note');
          }
          break;
        }
        case 'spawn': {
          const p = z.ps.find((x) => x.id === e.id);
          if (p && seen1.has(p.id)) {
            const old = b.shown.get(p.id);
            if (old) b.home(old);
            const v = b.appear({ ...p, sq: e.sq });
            sfx('card');
            b.sparkle(e.sq);
            await b.fadeIn(v);
            this.tell(e.why, e.sq);
          }
          break;
        }
        case 'promo': {
          const v = b.shown.get(e.id);
          const p = z.ps.find((x) => x.id === e.id);
          if (v && p) {
            sfx('promo');
            b.sparkle(v.sq);
            b.ring(v.sq, 0xffd400);
            b.appear({ ...p, t: e.t });
            await wait(200);
          }
          break;
        }
        case 'check': {
          sfx('check');
          for (const id of e.kings) {
            const v = b.shown.get(id);
            if (v) b.ring(v.sq, 0xe0140c);
          }
          if (e.side === 1) say('Your king is in check');
          await wait(settings.fast ? 60 : 160);
          break;
        }
        case 'dmg': {
          const sq = kingSq(e.side);
          const why = [...new Set(e.why.map(nameOf).filter(Boolean))].join(', ');
          if (e.amt <= 0) {
            if (sq >= 0) b.float(sq, 'No damage', 'note');
            if (why) toast(why);
            break;
          }
          sfx(e.side === 0 ? 'hurt' : 'damage');
          if (sq >= 0) {
            b.hitKing(sq, e.amt);
            for (const k of kings(z, e.side)) {
              const v = b.shown.get(k.id);
              if (v) void b.jolt(v);
            }
          }
          if (why) toast(`${e.side ? 'Enemy king' : 'Your king'} −${e.amt}: ${why}`, 'dmg');
          say(`${e.side ? 'Enemy' : 'Your'} king loses ${e.amt} health`);
          await this.big(e.side, e.amt, z);
          await wait(settings.fast ? 120 : 380);
          break;
        }
        case 'heal': {
          const sq = kingSq(e.side);
          if (sq >= 0) {
            sfx('heal');
            b.float(sq, '+' + e.amt, 'heal');
            b.sparkle(sq, 0x9be08a);
          }
          if (e.side === 0) toast(`Healed ${e.amt}${nameOf(e.why) ? ': ' + nameOf(e.why) : ''}`);
          break;
        }
        case 'freeze':
        case 'warn': {
          const v = b.shown.get(e.id);
          if (!v) break;
          sfx('freeze');
          b.ring(v.sq, 0x9fd4f5);
          b.float(v.sq, e.e === 'warn' ? 'Freezes next!' : 'Stuck!', 'note');
          break;
        }
        case 'fog':
          if (e.side === 1) await this.reveal(z);
          else toast('He found your king. Your fog is gone.');
          break;
        case 'fake': {
          const v = b.shown.get(e.id);
          sfx('boom');
          toast('A decoy! The real king is still hiding.');
          if (v) {
            b.word(e.sq, 'FAKE!', 1.2);
            b.sparkle(e.sq, 0xff5aa0);
            await b.fall(v);
          }
          break;
        }
        case 'stale':
          toast(e.side ? 'Stalemate: he has no move and pays for it.' : 'Stalemate: you have no move, and it hurts.');
          break;
        case 'skip':
          toast(e.side ? `He skips a turn${e.why === 'x47' ? ': Freeze the Clock' : ''}.` : `You skip a turn${e.why === 'x47' ? ': Freeze the Clock' : ''}.`);
          break;
        case 'sudden':
          sfx('tick');
          if (!this.saidSudden) {
            this.saidSudden = true;
            await slam('Sudden death!', this.inky);
          }
          toast('Sudden death: both kings lose 1.');
          break;
        case 'bonus':
          if (e.side === 1 && this.foeFace === 'clockwork' && !nameOf(e.why)) await eyes('clockwork', 'Tick. Tock.', { inky: this.inky });
          if (e.side === 1) toast(`${nameOf(e.why) || 'He'}: he moves again.`);
          break;
        case 'wait':
          if (e.side === 0) toast(`${nameOf(e.why) || 'A second move'}: not on your first turn. It isn’t used up.`);
          break;
        case 'note':
          if (e.side === 0 || e.why !== 'vanish' || !z.fog[1]) this.tell(e.why, e.side === 0 ? kingSq(0) : -1);
          break;
        case 'over':
          break;
      }
    }
    void vis;
  }
  /** Close-ups for a heavy hit, and for a named enemy who drops to half his health. */
  private async big(side: 0 | 1, amt: number, z: State): Promise<void> {
    const who = this.foeFace;
    const half = side === 1 && this.run.foe!.kind !== 'normal' && !this.saidHalf && z.hp[1] > 0 && z.hp[1] <= z.max[1] / 2;
    if (half && who) {
      this.saidHalf = true;
      return eyes(who, LINES[who]!.hurt, { inky: this.inky, long: true });
    }
    if (amt < 3) return;
    if (side === 1) return eyes(myFace(), `−${amt}!`, { mine: true, inky: this.inky });
    if (who) return eyes(who, `−${amt}!`, { inky: this.inky });
  }
  private tell(why: string, sq: number): void {
    const n = nameOf(why);
    if (!n) return;
    if (sq >= 0) this.b.float(sq, n, 'note');
    else toast(n);
  }
  private async showMove(e: Extract<Ev, { e: 'move' }>, a: State, z: State, seen1: Set<number>, taking = false): Promise<void> {
    const b = this.b;
    const v = b.shown.get(e.id);
    const p = z.ps.find((x) => x.id === e.id) ?? a.ps.find((x) => x.id === e.id);
    if (!p) return;
    const still = z.ps.some((x) => x.id === e.id);
    if (v) {
      if (seen1.has(e.id) || !still) {
        await b.move(v, e.to, { hop: p.t === 'n' || !!e.castle, heavy: p.t === 'r' || p.t === 'q' });
        if (!taking) sfx('place');
      } else {
        // It walked into the fog. Don't show where to.
        b.shown.delete(v.id);
        const box = v.box;
        await wait(120);
        box.destroy({ children: true });
        sfx('place');
      }
    } else if (seen1.has(e.id)) {
      // It stepped out of the fog. Don't show where from.
      const n = b.appear({ ...p, sq: e.to });
      sfx('place');
      await b.fadeIn(n);
    } else if (p.side === 1) sfx('place');
  }
  /** The hidden king is found: silence, then color floods the page. */
  private async reveal(z: State): Promise<void> {
    const f = this.run.foe!;
    const b = this.b;
    const k = kings(z, 1).find((x) => !x.fake) ?? kings(z, 1)[0]!;
    music('', { fade: 0.08 });
    this.message('');
    await wait(settings.fast ? 250 : 520);
    if (this.dead) return;
    sfx('reveal');
    battleMusic(this.run, z);
    if (f.kind === 'boss' && !this.run.bossKnown) {
      // Only now may the screen show who he is.
      this.run.bossKnown = true;
      await dressBattle(this.run, false);
      await sceneReady;
    }
    b.setFog(null);
    b.sync(known(z, 0).ps);
    const v = b.shown.get(k.id);
    if (f.kind === 'boss') {
      const at = b.screen(k.sq);
      b.startFlood();
      const fl = flood(at.x, at.y);
      this.hud();
      if (v) await b.pop(v);
      await fl;
      if (this.dead) return;
      await eyes(f.who, `${foeName(f.who)}!`, { long: true });
    } else {
      toast('You found the king!', 'big');
      if (v) await b.pop(v);
    }
  }

  private async finish(): Promise<void> {
    this.busy = true;
    const o = this.s.over!;
    const won = o.win === 0;
    danger(false);
    drive(false);
    const loser = kings(this.s, won ? 1 : 0).find((k) => !k.fake);
    const v = loser && this.b.shown.get(loser.id);
    if (!won) music('', { fade: 0.4 });
    await wait(300);
    if (this.dead) return;
    if (won) sfx(this.run.foe!.kind === 'normal' ? 'win' : 'bigwin');
    else sfx('lose');
    if (v) {
      if (won) for (let i = 0; i < 3; i++) this.b.sparkle(v.sq);
      await this.b.fall(v);
    }
    if (this.run.lesson) return this.lessonEnd(won);
    const how = { checkmate: won ? 'Checkmate.' : 'Checkmated.', health: won ? 'His king has no health left.' : 'Your king has no health left.', resign: 'You gave up.' }[o.how];
    // After a loss the player can look back at it. It works from the first position and the moves, so a reload keeps it.
    const tale = !won && this.run.tale?.ms.length ? this.run.tale : null;
    const why = h('p', { class: 'center why', role: 'status' }, tale ? 'Looking back at your battle…' : '');
    let looking = false;
    const show = btn('Show me', () => undefined, { off: true, id: 'showwhy' });
    const go = (): void => {
      shut();
    };
    const dawn = !won && o.how !== 'resign' && this.run.active.some((a) => a.id === 'l3');
    const shut = modal(won ? 'Victory' : dawn ? 'Second Dawn' : 'Defeat', [lastPanel(this.foeFace, won, { how: o.how, inky: this.inky }), h('p', { class: 'center' }, dawn ? how + ' But the sun comes up, and so does he. Fight this battle again with full health.' : how), tale && why, h('div', { class: 'btns' }, tale && show, btn('Continue', go, { class: 'gold', id: 'continue' }))], {
      class: 'over ' + (won ? 'won' : 'lost'), close: false,
      onClose: () => {
        if (!looking) this.leave();
      },
    });
    if (tale)
      void ask({ kind: 'review', tale }).then((r) => {
        if (this.dead || !why.isConnected) return;
        const v = r.out as Review | undefined;
        why.textContent = v ? [endWords(v), v.turn ? (v.turn.sharp ? `It turned on turn ${v.turn.turn}.` : `Your costliest move was on turn ${v.turn.turn}.`) : 'No single move lost it. He wore you down.'].join(' ') : '';
        if (!v?.turn) return show.remove();
        show.disabled = false;
        show.onclick = () => {
          looking = true;
          shut();
          this.lookBack(v, positions(tale));
        };
      });
    document.getElementById('continue')?.focus();
  }
  private leave(): void {
    endBattle(this.run, game.meta);
    save();
    this.close();
    this.done();
  }
  /** Shows the move where the battle turned, a better one, what came of it, and the end. Nothing here is saved. */
  private lookBack(v: Review, all: State[]): void {
    const t = v.turn!;
    const [before, then, end] = [all[t.at]!, all[t.next]!, all[all.length - 1]!];
    const words = turnWords(t, before.N);
    const steps: [string, State, string, number[]][] = [
      ['Your move', before, words.did, [t.did.from, t.did.to]],
      ['A better move', before, words.better, [t.better.from, t.better.to]],
      ...(t.ended ? [] : [['What happened', then, words.then, []] as [string, State, string, number[]]]),
      ['The end', end, t.ended ? `${words.then} ${endWords(v)}` : endWords(v), []],
    ];
    const draw = (at: number): void => {
      const [, s, text, sq] = steps[at]!;
      this.s = s;
      this.busy = true;
      this.settle();
      const near = sq.filter((q) => q >= 0);
      if (near.length) this.b.marks(near.map((q) => ({ sq: q, m: at ? 'hint' : 'sel' })));
      this.message(`Turn ${Math.max(1, s.tn[0] + (s === end || s === then ? 0 : 1))}. ${text}`);
      this.el.acts.replaceChildren(...steps.map(([n], i) => btn(n, () => draw(i), { class: 'ability' + (i === at ? ' on' : ''), id: 'look' + i })), btn('Continue', () => this.leave(), { class: 'gold ability', id: 'continue' }));
      this.el.bar.replaceChildren();
    };
    this.onMenu = () => undefined;
    draw(0);
  }
  private lessonEnd(won: boolean): void {
    const n = this.run.lesson;
    const l = LESSONS[n - 1]!;
    const last = n === LESSONS.length;
    const go = (to: number): void => {
      shut();
      game.run = lessonRun(to);
      save();
      this.close();
      this.done();
    };
    const shut = modal(won ? l.title : 'Try again', [h('p', { class: 'center' }, won ? l.done : 'That happens to every king. This one was only practice.'),
      h('div', { class: 'btns' }, !won ? btn('Try again', () => go(n), { class: 'gold', id: 'continue' }) : last ? btn('I’m ready', () => { shut(); this.leaveLesson(); }, { class: 'gold', id: 'continue' }) : btn('Next', () => go(n + 1), { class: 'gold', id: 'continue' }))], { class: 'over ' + (won ? 'won' : 'lost'), close: false });
    document.getElementById('continue')?.focus();
  }
  private leaveLesson(): void {
    settings.taught = true;
    saveSettings();
    game.run = null;
    save();
    this.close();
    this.done();
  }
  /** Used by "Give up" in the menu. */
  resign(): void {
    if (this.run.lesson) return this.leaveLesson();
    this.s = { ...this.s, over: { win: 1, how: 'resign' } };
    this.keep();
    void this.finish();
  }
}
export { activeIds, UP };
