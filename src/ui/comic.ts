/**
 * The comic book moments: the opening page of a big fight, a strip with only the eyes, speech bubbles and slammed words.
 * Nothing here holds game rules, and nobody here may name or draw an enemy the player hasn't found yet.
 */
import { LINES } from '../data/foes';
import { face, myFace } from './bits';
import { $, h, say, wait } from './dom';
import { settings } from './store';

export interface Opening { who: string; kick: string; name: string; text: string; colors: readonly [string, string]; inky?: boolean }
/** The opening page. His picture starts as an inked sketch and the color washes in. A tap closes it. */
export async function splash(o: Opening): Promise<void> {
  const line = LINES[o.who || 'unknown']!;
  const id = o.who || 'unknown';
  let shut = false;
  const el = h('div', { class: 'splash' + (o.inky ? ' inky' : ''), style: `--a:${o.colors[0]};--b:${o.colors[1]}`, role: 'dialog', 'aria-label': `${o.kick}: ${o.name}`, on: { click: () => (shut = true) } },
    h('section', { class: 'sp1' }, h('div', { class: 'guides' }), h('div', { class: 'portrait' }, face(id, 'raw'), o.inky ? '' : face(id, 'wash')),
      h('small', { class: 'cap' }, o.kick), h('h1', null, o.name), h('p', { class: 'balloon' }, line.hello)),
    h('section', { class: 'sp2' }, face(myFace(), o.inky ? 'gray' : '')),
    h('section', { class: 'sp3' }, h('p', null, o.text), h('small', null, 'Tap to fight')));
  $('ui').append(el);
  say(`${o.kick}: ${o.name}. ${o.text}`);
  const key = (e: KeyboardEvent): void => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      shut = true;
    }
  };
  document.addEventListener('keydown', key, true);
  for (let t = 0; t < (settings.fast ? 30 : 80) && !shut && el.isConnected; t++) await wait(100);
  document.removeEventListener('keydown', key, true);
  el.classList.add('bye');
  setTimeout(() => el.remove(), 260);
}

/** Only the eyes, across the whole page, while something big happens. */
export async function eyes(who: string, text: string, o: { inky?: boolean; mine?: boolean; long?: boolean } = {}): Promise<void> {
  document.querySelector('.eyes')?.remove();
  const file = `./art/faces/${who}-eyes${o.inky && who === 'dark' ? '-ink' : ''}.webp`;
  const el = h('div', { class: `eyes${o.mine ? ' mine' : ''}${o.inky ? ' inky' : ''}`, 'aria-hidden': 'true' }, h('img', { src: file, alt: '' }), h('b', null, text));
  $('ui').append(el);
  await wait((o.long ? 1500 : 800) * (settings.fast ? 0.5 : 1));
  el.classList.add('bye');
  setTimeout(() => el.remove(), 220);
}

/** One word over the whole page. */
export async function slam(text: string, inky = false): Promise<void> {
  const el = h('div', { class: 'slam' + (inky ? ' inky' : ''), 'aria-hidden': 'true' }, h('b', null, text));
  $('ui').append(el);
  await wait(settings.fast ? 420 : 950);
  el.classList.add('bye');
  setTimeout(() => el.remove(), 220);
}

/** The last panel of a fight: who fell, and his last words. */
export function lastPanel(who: string, won: boolean, o: { how: string; inky: boolean }): HTMLElement {
  const word = o.how === 'checkmate' ? 'Checkmate!' : o.how === 'resign' ? 'The end' : won ? 'Down he goes!' : 'Down you go!';
  const id = won ? who || 'unknown' : myFace();
  return h('div', { class: `last ${won ? 'won' : 'lost'}${o.inky ? ' inky' : ''}` }, face(id, o.inky || !won ? 'gray' : ''), h('b', null, word), won && !!who && h('p', { class: 'balloon' }, LINES[who]!.end));
}
