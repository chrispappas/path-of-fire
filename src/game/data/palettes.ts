// Fur colours: b base, d dark/stripes, l light/belly, e eyes, o outline.
export interface Pal { b: string; d: string; l: string; e: string; o: string }

export const PAL: Record<string, Pal> = {
  rusty: { b: '#e8782a', d: '#b44e18', l: '#f8c98e', e: '#7bd23c', o: '#2a1408' },
  smudge: { b: '#26262c', d: '#141418', l: '#f2f2f2', e: '#e8c84a', o: '#08080a' },
  graypaw: { b: '#8d929b', d: '#646972', l: '#c3c6cc', e: '#f0c43a', o: '#24262b' },
  bluestar: { b: '#6f8099', d: '#53627a', l: '#c4ceda', e: '#6cb6ff', o: '#1c2230' },
  lionheart: { b: '#dcaa3a', d: '#b78526', l: '#f6df98', e: '#8fd04a', o: '#3a2608' },
  tigerclaw: { b: '#5b3c25', d: '#1e140c', l: '#8a6a4c', e: '#f0a020', o: '#100a06' },
  ravenpaw: { b: '#25252c', d: '#16161b', l: '#f0f0f0', e: '#e8c84a', o: '#08080a' },
  spottedleaf: { b: '#b8692e', d: '#3a2a1e', l: '#efd8aa', e: '#e0b030', o: '#24160a' },
  longtail: { b: '#ddd0aa', d: '#2a2620', l: '#f4ecd2', e: '#c8b030', o: '#2a2620' },
  whitestorm: { b: '#eeeeee', d: '#c8c8cc', l: '#ffffff', e: '#e8c84a', o: '#3a3a40' },
  sandpaw: { b: '#e8c48a', d: '#d0a46a', l: '#f8e4c0', e: '#6ac07a', o: '#3a2810' },
  dustpaw: { b: '#7a5a3a', d: '#4e3520', l: '#a88a68', e: '#e8c84a', o: '#1a1008' },
  elder: { b: '#8c7a62', d: '#64553f', l: '#c0b098', e: '#d0c070', o: '#241c12' },
  halftail: { b: '#6a4a30', d: '#3e2a1a', l: '#9a7a5a', e: '#e0b030', o: '#1a1008' },
  oneeye: { b: '#b8b4b0', d: '#8a8682', l: '#e0dcd8', e: '#9a9a9a', o: '#2a2a2a' },
  yellowfang: { b: '#55555c', d: '#3a3a40', l: '#77777e', e: '#ff9a20', o: '#141418' },
  shadow: { b: '#3d3a3a', d: '#262222', l: '#5c5656', e: '#e0d040', o: '#0e0c0c' },
  clawface: { b: '#6b4a2e', d: '#3e2a18', l: '#8e6a48', e: '#e04a20', o: '#1a0e06' },
  brokenstar: { b: '#5a3e2a', d: '#2e1e12', l: '#7a5a40', e: '#f0a020', o: '#140c06' },
  frostfur: { b: '#f4f4f6', d: '#d8d8de', l: '#ffffff', e: '#6cb6ff', o: '#3a3a44' },
  barley: { b: '#2a2a2e', d: '#18181c', l: '#f0f0f0', e: '#e8c84a', o: '#0a0a0c' },
  cinderpaw: { b: '#55565e', d: '#3a3b42', l: '#7a7b84', e: '#6cb6ff', o: '#141418' },
  brackenpaw: { b: '#a8742e', d: '#6e4a1a', l: '#d8b078', e: '#e8c84a', o: '#2a1808' },
  tallstar: { b: '#222226', d: '#141418', l: '#eeeeee', e: '#e8b040', o: '#08080a' },
  deadfoot: { b: '#2c2c30', d: '#1a1a1e', l: '#4a4a50', e: '#e0c050', o: '#0a0a0c' },
  onewhisker: { b: '#8a6a44', d: '#5a4228', l: '#c0a27a', e: '#e8c84a', o: '#22160a' },
  morningflower: { b: '#b07a3a', d: '#3a2618', l: '#e8c8a0', e: '#d8b030', o: '#22140a' },
  silverstream: { b: '#b8bcc4', d: '#6c7280', l: '#e6e8ee', e: '#6cb6ff', o: '#262830' },
  crookedstar: { b: '#a88a62', d: '#6a5236', l: '#d4bc98', e: '#e0b030', o: '#24180c' },
  princess: { b: '#b08858', d: '#6a4c2c', l: '#f4eee4', e: '#58a848', o: '#1e140a' },
  cloudkit: { b: '#f4f2ee', d: '#c8c4bc', l: '#ffffff', e: '#58a0e0', o: '#3a3632' },
  brindleface: { b: '#a8a49c', d: '#6e6a62', l: '#d0ccc4', e: '#68b058', o: '#22201c' },
  mistyfoot: { b: '#8a9aaa', d: '#5a6878', l: '#c4ccd6', e: '#4a9ad8', o: '#1a1e24' },
  stonefur: { b: '#7a7e86', d: '#4e5258', l: '#a8acb4', e: '#e0a020', o: '#16181c' },
  scourge: { b: '#1c1a1e', d: '#0a090c', l: '#3a3640', e: '#58a8e8', o: '#000000' },
  bone: { b: '#26242a', d: '#101014', l: '#e8e6e2', e: '#d0b040', o: '#060608' },
  rogue: { b: '#7a7064', d: '#4a4238', l: '#a49a8c', e: '#c8c040', o: '#1a1612' },
  river: { b: '#7a6a52', d: '#4c4030', l: '#a8987c', e: '#9ad070', o: '#1a140c' },
  redtail: { b: '#a8542a', d: '#6e3014', l: '#d89a6a', e: '#e0b030', o: '#2a1006' },
};

/** tabby: stripes all over. backstripe: one dark stripe from the brow to the tail. patched: tortoiseshell and white. */
type Coat = 'plain' | 'tabby' | 'backstripe' | 'patched';
export const COATS: Record<string, Coat> = {
  rusty: 'tabby', tigerclaw: 'tabby', longtail: 'tabby', dustpaw: 'tabby', halftail: 'tabby', sandpaw: 'tabby', brackenpaw: 'tabby',
  graypaw: 'backstripe', spottedleaf: 'patched',
};
/** Long-furred cats: shaggy edges, a ruff round the neck and a thick tail. */
export const SHAGGY = new Set(['graypaw', 'tigerclaw', 'lionheart', 'bluestar', 'whitestorm', 'frostfur', 'spottedleaf', 'yellowfang']);
