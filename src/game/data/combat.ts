// Battle moves and opponents. Player moves are learned through the story (see story/).
export interface Move { n: string; pow?: number; acc?: number; self?: boolean; d?: string }
/** cat: the CATS id, if this foe is a named cat. stranger: what you call them before you've met (lower case). */
export interface Foe { name: string; cat?: string; stranger?: string; pal: string; max: number; str: number; agi: number; def: number; xp: number; moves: string[] }

export const MOVES: Record<string, Move> = {
  scratch: { n: 'Scratch', pow: 6, acc: 95, d: 'A quick swipe of claws.' },
  pounce: { n: 'Leap-and-hold', pow: 11, acc: 72, d: 'Strong, but easier to dodge.' },
  bellyrake: { n: 'Belly rake', pow: 9, acc: 88, d: 'Extra strong after a foe lunges at you.' },
  dodge: { n: 'Duck and twist', self: true, d: 'Get ready to dodge. Catch your breath: +3 HP.' },
  hiss: { n: 'Bristle and hiss', self: true, d: "Puff up your fur. The foe's next attack is weaker." },
  tackle: { n: 'Shoulder barge', pow: 7, acc: 90 },
  crush: { n: 'Heavy blow', pow: 10, acc: 78 },
  taunt: { n: 'Sneer', self: true },
};

export const FOES: Record<string, Foe> = {
  graypaw: { name: 'Graypaw', cat: 'graypaw', stranger: 'the gray cat', pal: 'graypaw', max: 24, str: 5, agi: 5, def: 4, xp: 14, moves: ['scratch', 'tackle', 'pounce'] },
  graypaw2: { name: 'Graypaw', cat: 'graypaw', stranger: 'the gray cat', pal: 'graypaw', max: 34, str: 6, agi: 6, def: 5, xp: 16, moves: ['scratch', 'tackle', 'pounce'] },
  longtail: { name: 'Longtail', cat: 'longtail', stranger: 'the pale tabby', pal: 'longtail', max: 30, str: 6, agi: 5, def: 5, xp: 18, moves: ['scratch', 'tackle', 'taunt'] },
  yellowfang: { name: 'Yellowfang', cat: 'yellowfang', stranger: 'the matted she-cat', pal: 'yellowfang', max: 40, str: 8, agi: 3, def: 6, xp: 26, moves: ['scratch', 'crush', 'hiss'] },
  deadfoot: { name: 'Deadfoot', cat: 'deadfoot', stranger: 'the black tom', pal: 'deadfoot', max: 34, str: 7, agi: 4, def: 6, xp: 20, moves: ['scratch', 'crush', 'hiss'] },
  sc: { name: 'ShadowClan warrior', pal: 'shadow', max: 44, str: 9, agi: 6, def: 6, xp: 30, moves: ['scratch', 'tackle', 'pounce'] },
  rc: { name: 'RiverClan warrior', pal: 'river', max: 46, str: 9, agi: 6, def: 7, xp: 30, moves: ['scratch', 'tackle', 'crush'] },
  rogue: { name: 'Rogue', pal: 'rogue', max: 48, str: 9, agi: 7, def: 6, xp: 30, moves: ['scratch', 'tackle', 'pounce'] },
  tigerclaw: { name: 'Tigerclaw', cat: 'tigerclaw', stranger: 'the dark tabby', pal: 'tigerclaw', max: 80, str: 11, agi: 6, def: 8, xp: 60, moves: ['scratch', 'pounce', 'crush', 'hiss'] },
  bone: { name: 'Bone', cat: 'bone', stranger: 'the huge black-and-white tom', pal: 'bone', max: 64, str: 10, agi: 5, def: 8, xp: 45, moves: ['scratch', 'tackle', 'crush'] },
  scourge: { name: 'Scourge', cat: 'scourge', stranger: 'the small black cat', pal: 'scourge', max: 70, str: 11, agi: 9, def: 6, xp: 70, moves: ['scratch', 'pounce', 'hiss', 'taunt'] },
  clawface: { name: 'Clawface', cat: 'clawface', stranger: 'the scarred tom', pal: 'clawface', max: 62, str: 10, agi: 7, def: 7, xp: 45, moves: ['scratch', 'pounce', 'crush', 'hiss'] },
};
