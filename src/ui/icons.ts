/** Small ink symbols, 24 by 24, used on badges, buttons and pieces. */
export const ICON: Record<string, string> = {
  arrow: 'M12 21V5M6 11l6-6 6 6', arrows: 'M8 21V9M4 13l4-4 4 4M16 15V3M12 7l4-4 4 4', side: 'M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4', diag: 'M5 19L19 5M10 5h9v9',
  spear: 'M12 22V9M12 2l4 7H8z', shield: 'M12 2l8 3v6c0 6-4 9-8 11-4-2-8-5-8-11V5z', heart: 'M12 21C5 15 3 12 3 8a4.5 4.5 0 0 1 9-1.500a4.500 4.500 0 0 1 9 1.500c0 4-2 7-9 13z', crown: 'M3 19h18M4 16L3 6l5 4 4-7 4 7 5-4-1 10z',
  horse: 'M7 21c-1-7 0-13 6-17l1 3c4 1 5 5 6 8l-3 2-4-3c-1 3 2 4 2 7z', eye: 'M2 12q10-12 20 0q-10 12-20 0zM12 9a3 3 0 1 0 .1 0', star: 'M12 2l3 7 7 .5-5.500 4.500 2 7.500L12 17l-6.500 4.500 2-7.500L2 9.500 9 9z', bolt: 'M13 2L5 13h6l-1 9 9-12h-7z',
  wall: 'M3 6h18v14H3zM3 11h18M3 15.500h18M9 6v5M15 11v4.500M8 15.500V20', wing: 'M3 19C3 9 9 4 21 4c-1 4-4 5-6 6 1 3-3 5-5 5 0 3-4 4-7 4z', ghost: 'M5 21V11a7 7 0 0 1 14 0v10l-3-3-2 3-2-3-2 3-2-3zM9.500 11v1M14.500 11v1', coin: 'M12 3a9 9 0 1 0 .1 0M12 7v10M15 9q-6-3-6 0t6 3-6 3',
  snow: 'M12 2v20M3.500 7l17 10M20.500 7l-17 10M9 3.500l3 3 3-3M9 20.500l3-3 3 3', flame: 'M12 2c1 5 7 7 6 13a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 2-3 2-6 1-10z', lock: 'M6 11h12v10H6zM8.500 11V7a3.500 3.500 0 0 1 7 0v4', skull: 'M6 15a8 7 0 1 1 12 0v5H6zM9 11v1M15 11v1M10 20v-2M14 20v-2',
  hourglass: 'M6 3h12M6 21h12M7 3c0 6 10 7 10 18M17 3c0 6-10 7-10 18', undo: 'M8 5L3 10l5 5M3 10h11a6 6 0 0 1 0 11h-3', bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10l1 2h6l1-2a6 6 0 0 0-4-10', gear: 'M12 8.500a3.500 3.500 0 1 0 .1 0M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3', flag: 'M5 22V3M5 4h13l-3 4 3 4H5', card: 'M5 4l11-2 3 17-11 2zM9 8l5-1',
  zoom: 'M10 3a7 7 0 1 0 .1 0M15 15l6 6M7 10h6M10 7v6', sound: 'M4 9v6h4l5 4V5L8 9zM16 9q2 3 0 6M18.500 6q4 6 0 12', mute: 'M4 9v6h4l5 4V5L8 9zM16 9l5 6M21 9l-5 6', fork: 'M12 22V13M6 3v5q0 5 6 5t6-5V3M12 3v10', hand: 'M7 21l-3-8 2-1 2 3V5a1.500 1.500 0 0 1 3 0v6-7a1.500 1.500 0 0 1 3 0v7-5a1.500 1.500 0 0 1 3 0v9l-2 6z', fog: 'M3 8q4-4 8 0t10-1M3 13q4-4 8 0t10-1M3 18q4-4 8 0t10-1', plus: 'M12 4v16M4 12h16',
  sword: 'M12 2v14M8 16h8M12 16v6M12 2l2 3v11h-4V5z', target: 'M12 3a9 9 0 1 0 .1 0M12 8a4 4 0 1 0 .1 0M12 1v5M12 18v5M1 12h5M18 12h5', pawn: 'M12 3a4 4 0 1 0 .1 0M9 11h6M10 11q0 5-4 8h12q-4-3-4-8M5 21h14',
};
export const UP_ICON: Record<string, string> = {
  quickfeet: 'arrows', spear: 'spear', stoneskin: 'shield', wide: 'side', ambitious: 'crown', martyr: 'heart', djump: 'horse', longlegs: 'arrows', hooves: 'bolt', slippery: 'ghost', steady: 'arrow', forkh: 'fork',
  heart: 'side', gaze: 'eye', sniper: 'target', slip: 'ghost', blessing: 'heart', guardian: 'shield', ram: 'bolt', sidedoor: 'diag', watch: 'eye', escort: 'crown', walls: 'wall', breakthrough: 'sword',
  fury: 'flame', dancer: 'horse', regal: 'crown', vanish: 'ghost', commander: 'flag',
  lunge: 'sword', grudge: 'snow', loyal: 'crown', stepback: 'undo', shoulder: 'pawn', pickpocket: 'coin', entrance: 'star', thickhide: 'shield', nighteyes: 'eye', thunder: 'snow', pair: 'horse', trample: 'arrows', ambush: 'sword', dismount: 'pawn',
  pilgrim: 'arrow', sanctuary: 'shield', rites: 'plus', tithe: 'coin', crossfire: 'flame', leapfrog: 'arrows', ricochet: 'diag', rolling: 'ghost', siege: 'flag', buttress: 'shield', homecoming: 'heart', plunder: 'coin', lone: 'flame', cannon: 'target',
  outreach: 'shield', grace: 'heart', allseeing: 'eye', wing: 'wing', tradeplaces: 'side', decree: 'snow', vengeance: 'skull', encore: 'arrows', nerves: 'hourglass', forward: 'arrow', royalpurse: 'coin', spoils: 'plus', shelter: 'wing', battlecry: 'flame', escape: 'horse', stout: 'plus', lightfeet: 'arrows', brave: 'shield', handson: 'sword', rest: 'heart',
};
export function icon(name: string, cls = ''): SVGSVGElement {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('class', 'ico ' + cls);
  s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', ICON[name] ?? ICON.star!);
  s.append(p);
  return s;
}
