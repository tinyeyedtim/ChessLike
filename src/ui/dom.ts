/** Tiny helpers for building page elements. */
type Child = Node | string | number | null | undefined | false | Child[];
type Props = Record<string, unknown> & { class?: string; on?: Partial<Record<keyof HTMLElementEventMap, (e: never) => void>> };

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props?: Props | null, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'on') for (const [n, f] of Object.entries(v as object)) el.addEventListener(n, f as EventListener);
    else if (k === 'class') el.className = String(v);
    else if (k === 'style' && typeof v === 'object') for (const [n, s] of Object.entries(v)) el.style.setProperty(n, String(s));
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  add(el, kids);
  return el;
}
export function add(el: Element, kids: Child[]): void {
  for (const k of kids) {
    if (k === null || k === undefined || k === false) continue;
    if (Array.isArray(k)) add(el, k);
    else el.append(k instanceof Node ? k : String(k));
  }
}
export const $ = (id: string): HTMLElement => document.getElementById(id)!;
export const wait = (ms: number): Promise<void> => new Promise((ok) => setTimeout(ok, ms));

export function btn(label: Child, click: () => void, o: { class?: string; off?: boolean; title?: string; id?: string } = {}): HTMLButtonElement {
  return h('button', { type: 'button', class: 'btn ' + (o.class ?? ''), disabled: o.off, title: o.title, id: o.id, on: { click } }, label);
}

/** Calls `read` on a long press, right click or keyboard question mark. A normal tap still works as usual. */
export function hold(el: HTMLElement, read: () => void): void {
  let t = 0;
  let x = 0;
  let y = 0;
  let held = false;
  const stop = (): void => clearTimeout(t);
  el.addEventListener('pointerdown', (e) => {
    held = false;
    x = e.clientX;
    y = e.clientY;
    t = window.setTimeout(() => {
      held = true;
      read();
    }, 420);
  });
  el.addEventListener('pointermove', (e) => Math.hypot(e.clientX - x, e.clientY - y) > 9 && stop());
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(n, stop);
  el.addEventListener('click', (e) => {
    if (!held) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    held = false;
  }, true);
  el.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    stop();
    if (!held) read();
  });
  el.addEventListener('keydown', (e) => e.key === '?' && read());
}

let toastN = 0;
export function toast(text: string, kind = ''): void {
  const t = h('div', { class: 'toast ' + kind }, text);
  $('toasts').append(t);
  const calm = !!document.querySelector('.page');
  while ($('toasts').children.length > (calm ? 1 : 3)) $('toasts').firstChild!.remove();
  const id = ++toastN;
  setTimeout(() => t.classList.add('bye'), (calm ? 1300 : 2400) + text.length * 25);
  setTimeout(() => t.remove(), (calm ? 1700 : 2900) + text.length * 25);
  void id;
}
export const say = (t: string): void => {
  $('say').textContent = t;
};

/** A pop-up page. Returns a function that closes it. */
export function modal(title: string, body: Child[], o: { class?: string; close?: boolean; onClose?: () => void } = {}): () => void {
  const before = document.activeElement as HTMLElement | null;
  const shut = (): void => {
    if (!back.isConnected) return;
    back.remove();
    document.removeEventListener('keydown', key);
    o.onClose?.();
    before?.focus?.();
  };
  const key = (e: KeyboardEvent): void => {
    if (document.querySelector('.back:last-of-type') !== back) return;
    if (e.key === 'Escape' && o.close !== false) {
      e.stopPropagation();
      shut();
    }
    if (e.key === 'Tab') {
      const f = [...back.querySelectorAll<HTMLElement>('button:not(:disabled),input,select,[tabindex="0"]')];
      if (!f.length) return;
      const at = f.indexOf(document.activeElement as HTMLElement);
      if (at < 0 || (e.shiftKey && at === 0) || (!e.shiftKey && at === f.length - 1)) {
        e.preventDefault();
        f[e.shiftKey ? f.length - 1 : 0]!.focus();
      }
    }
  };
  const sheet = h('div', { class: 'sheet ' + (o.class ?? ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': title, tabindex: '-1' },
    title && h('h2', null, title), body, o.close !== false && h('button', { type: 'button', class: 'x', 'aria-label': 'Close', on: { click: () => shut() } }, '✕'));
  const back = h('div', { class: 'back', on: { click: (e: MouseEvent) => e.target === back && o.close !== false && shut() } }, sheet);
  // A page opened by holding a finger down gets a click when that finger lifts. It must not close the page or press anything.
  let pressed = false;
  back.addEventListener('pointerdown', () => (pressed = true), true);
  back.addEventListener('click', (e) => {
    if (pressed || e.detail === 0) return;
    e.stopPropagation();
    e.preventDefault();
  }, true);
  $('ui').append(back);
  document.addEventListener('keydown', key);
  sheet.focus({ preventScroll: true });
  return shut;
}
