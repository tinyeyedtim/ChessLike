/** Looks for positions that should never happen. Used by tests and by the computer-played runs. */
import { inCheck } from './moves';
import type { State } from './types';

export function problems(s: State): string[] {
  const bad: string[] = [];
  const seen = new Set<number>();
  for (const p of s.ps) {
    if (s.b[p.sq] !== p) bad.push(`piece ${p.id} (${p.t}) is not on its square ${p.sq}`);
    if (seen.has(p.id)) bad.push(`piece ${p.id} appears twice`);
    seen.add(p.id);
    if (p.sq < 0 || p.sq >= s.N * s.N) bad.push('piece off the board');
    if (s.walls.includes(p.sq)) bad.push('piece inside a wall');
    if (p.fr < 0 || p.fr > 5) bad.push('odd freeze count ' + p.fr);
  }
  const on = s.b.filter(Boolean).length;
  if (on !== s.ps.length) bad.push(`board has ${on} pieces, list has ${s.ps.length}`);
  const k0 = s.ps.filter((p) => p.side === 0 && p.t === 'k').length;
  const k1 = s.ps.filter((p) => p.side === 1 && p.t === 'k' && !p.fake).length;
  if (k0 !== 1) bad.push(`player has ${k0} kings`);
  if (k1 !== (s.trait.includes('twins') ? 2 : 1)) bad.push(`enemy has ${k1} real kings`);
  if (s.ps.filter((p) => p.fake).length > 1) bad.push('too many fakes');
  for (const i of [0, 1] as const) {
    if (!Number.isInteger(s.hp[i]) || s.hp[i] < 0 || s.hp[i] > s.max[i]) bad.push(`health ${s.hp[i]} of ${s.max[i]}`);
    if (!s.over && s.hp[i] <= 0) bad.push('no health but still playing');
  }
  if (s.over?.win === 0 && s.hp[0] < 1) bad.push('player won with no health');
  // When the Puppet King's fake breaks, a piece behind it may give check. That is allowed.
  const broke = s.trait.includes('puppet') && !s.ps.some((p) => p.fake);
  if (!s.over && !s.bonus && !broke && inCheck(s, s.turn === 0 ? 1 : 0)) bad.push('the side that just moved is in check');
  if (s.dead.some((d) => s.ps.some((p) => p.id === d.id))) bad.push('a piece is both captured and on the board');
  return bad;
}
