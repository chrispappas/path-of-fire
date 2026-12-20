// What each cat usually says. Step-only lines and scenes live in the step tables (book1.ts, book2/…), see steps.ts.
import { catName, choose, narr, questions, say, setStep } from '../progress';
import { S } from '../state';
import { pick } from '../util';
import { here } from './steps';

type Flags = typeof S.flags;

/** Talk to a cat: the current step's line for it if there is one, otherwise its usual line. */
export async function talk(id: string) {
  const st = here();
  const fn = st.talk?.[id];
  if (fn) await fn();
  else await catTalk(id);
  await st.afterTalk?.(id);
}

/** A cat's usual line, ignoring the current step's special ones. */
export async function catTalk(id: string) {
  const fn = TALK[id];
  if (fn) await fn(S.step, S.flags);
  else await narr(`${catName(id)} flicks an ear at you.`);
}

const TALK: Record<string, (s: number, f: Flags) => Promise<unknown>> = {
  smudge: async (s) => {
    if (s > 0) return say('smudge', 'Off to those woods again? Bring me back a story. Not a mouse. Definitely not a mouse.');
    await say('smudge', 'Rusty! You’re staring at those woods again. Your whiskers are twitching like you’ve smelled a mouse.');
    await questions([
      ['What do you know about the woods?', () => say('smudge', 'Only that wild cats live there. Big ones, with claws like thorns and nobody to feed them. Why would anyone want that?')],
      ['Have you ever been past the fence?', async () => {
        await say('smudge', 'Once. I got as far as the first bush, a bird shrieked at me, and I was back on my cushion before it finished shrieking.');
        await say('smudge', 'I am not ashamed. My cushion is very nice.');
      }],
      ['Have you ever seen one of the wild cats?', () => say('smudge', 'I’ve smelled them, at the fence at night. Rank and sharp, like leaves and blood. One looked at me from the dark once. I didn’t sleep for two days.')],
      ['Don’t you ever get bored here?', () => say('smudge', 'Bored? I have breakfast, then a nap, then a sunny spot, then dinner. That’s a full day, Rusty. Some of us don’t need adventures.')],
    ], 'I think I’ve made up my mind.');
    const c = await choose(['The forest is calling me. I have to see what’s out there.', 'I’m only going for a short walk.']);
    if (c === 0) { S.flags.brave = 1; await say('smudge', 'Calling you? The only thing calling me is my food bowl. Those woods are full of wild cats who eat house cats like us for breakfast!'); }
    else await say('smudge', 'A short walk, he says. The tabby from three gardens over went for a ‘short walk’ once. He came back with a nose full of thorns.');
    await say('me', 'Sometimes I dream about hunting under those trees. It feels more real than my dish of dry pellets.');
    await say('smudge', 'Suit yourself. Just don’t come crying to me when you lose your whiskers.');
    setStep(1);
  },

  graypaw: async (s) => {
    if (s < 10) return say('graypaw', 'Go on, Bluestar’s waiting for your answer!');
    if (s >= 70) return say('graypaw', 'Graystripe! Can you believe it? I keep turning around when someone says ‘Graypaw’. Fireheart, we did it!');
    return say('graypaw', pick([
      'Want to share a vole later? I’ve been saving a spot by the nettle patch.',
      'If you need me, I’ll be wherever the fresh-kill is.',
      'Don’t let Longtail get to you. He’s all hiss and no claws.',
      'Sandpaw said you’re a natural at hunting. Well, she said you’re ‘not completely useless’. Same thing!',
    ]));
  },

  bluestar: async (s) => {
    if (s < 10) return say('bluestar', 'The choice is yours, young one.');
    if (s >= 12 && s < 20) return say('bluestar', 'Learn the territory well, Firepaw. A warrior who doesn’t know his borders can’t defend them.');
    if (s > 70) return say('bluestar', 'Rest, Fireheart. StarClan has more for you yet.');
    return say('bluestar', pick(['StarClan is watching over you, Firepaw.', 'You have surprised a few cats in this Clan. Keep surprising them.', 'Leaf-bare is coming. Every warrior will matter.']));
  },

  lionheart: async () => {
    return say('lionheart', pick(['Keep your claws sheathed in training. Save them for real enemies.', 'Graypaw would hunt better if he talked less.', 'You have a good head on your shoulders, Firepaw.']));
  },

  tigerclaw: async (s) => {
    if (s >= 70) return say('tigerclaw', 'Fireheart. A fine name. Let us hope you live up to it.');
    if (S.flags.told === 'blue') return say('tigerclaw', 'Bluestar has been watching me strangely. I wonder who has been whispering in her ear...');
    return say('tigerclaw', pick(['Out of my way, kittypet.', 'A true warrior is never afraid. Remember that.', 'Where is Ravenpaw? That apprentice is always disappearing.']));
  },

  ravenpaw: async () => {
    return say('ravenpaw', pick(['I keep dreaming about Sunningrocks.', 'Thanks for listening to me, Firepaw.', 'Tigerclaw says I’m a disgrace. Maybe he’s right.']));
  },

  spottedleaf: async () => {
    return say('spottedleaf', pick(['The stars have been bright this moon.', 'Come to me if you’re hurt. Don’t be a hero about it.', 'I dreamed of fire again last night.']));
  },

  yellowfang: async (s) => {
    if (s >= 70) return say('yellowfang', 'Stop gawking, Fireheart. Some of us have a medicine den to sort out.');
    return say('yellowfang', 'What do you want? Go and catch something.');
  },

  elders: async () => {
    return say('elders', pick(['My ears aren’t what they were. What did you say?', 'Did I ever tell you about the time I chased a fox off the Thunderpath?', 'Fresh moss for our bedding wouldn’t go amiss, young one.']));
  },
  halftail: () => say('halftail', 'I lost half my tail to a badger, you know. The badger lost more.'),
  oneeye: () => say('oneeye', 'One eye sees enough. I can see you’re a good youngster.'),
  longtail: (s) => say('longtail', s >= 70 ? 'Fireheart, is it? ...Fine. Don’t expect me to like it.' : 'Still smell like a Twoleg nest, kittypet.'),
  whitestorm: (s) => say('whitestorm', s >= 70 ? 'Well done, Fireheart. You earned it.' : 'Keep your hunting crouch low. A good hunter is invisible.'),
  sandpaw: (s) => say('sandpaw', s >= 70 ? 'Fine. You’re a warrior. But I’ll still out-hunt you.' : 'Don’t get in my way, kittypet. Some of us were born in this forest.'),
  dustpaw: (s) => say('dustpaw', s >= 70 ? 'Hmph. Congratulations, I suppose.' : 'Shouldn’t you be licking your fur or something? That’s what kittypets do.'),
  frostfur: (s) => say('frostfur', s >= 70 ? 'My kits are home because of you, Fireheart. I will never forget it.' : 'Shh. My kits are sleeping. Aren’t they beautiful?'),

  cinderpaw: async () => {
    return say('cinderpaw', pick(['Can we train again tomorrow? At dawn? Before dawn?', 'Brackenpaw says Graystripe lets him eat first. Is that true?', 'Yellowfang let me sort her herbs! Well, she didn’t stop me.']));
  },
  tallstar: () => say('tallstar', pick(['The wind smells of home again. I had almost forgotten it.', 'WindClan does not forget a debt, Fireheart.'])),
  deadfoot: () => say('deadfoot', pick(['My foot may be twisted, but my claws are straight.', 'Keep to your side of Fourtrees, ThunderClan. ...Thank you.'])),
  onewhisker: () => say('onewhisker', pick(['Race you to that rock! ...No? Fair. Forest cats are slow on the open moor.', 'I can smell rabbit already. Real moor rabbit!'])),
  morningflower: () => say('morningflower', 'Hush, little one. We’re home now.'),
  silverstream: () => say('silverstream', 'You’re on the wrong side of the river for this conversation, ThunderClan.'),
  cloudkit: () => say('cloudkit', S.step >= 310 ? 'Hunting is boring. Why can’t prey just come to me?' : 'Is it true you were a kittypet too? You don’t LOOK soft.'),
  princess: () => say('princess', 'Look after him, won’t you? He’s my firstborn.'),
  crookedstar: () => say('crookedstar', 'RiverClan has long memories, ThunderClan. Remember that.'),
  brackenpaw: async () => say('brackenpaw', pick(['Graystripe showed me a stalking trick. Then he fell in a puddle. Don’t tell him I told you.', 'My sister never stops talking. Never.', 'I’m going to be the best hunter in ThunderClan. After you. Maybe.'])),
};
