// Book 2, Fire and Ice. Chapter 3: the river (steps 120–130). Graystripe falls through the ice, Silverstream saves him,
// and he starts slipping away to see her. See steps.ts for what a step entry can say.
import { choose, gainXP, learn, learnLore, narr, say, setStep } from '../../progress';
import { S } from '../../state';
import { tp, wait } from '../../util';
import { scripted, syncPrey } from '../../world';
import { store } from '../../../ui/store';
import { moveTo, pose } from '../scenes';
import { at, huntTarget, type StepTable } from '../steps';

const graystripe = (): [string, number][] => [['graypaw', 16]];
const cover = () => Number(S.flags.gsPrey ?? 0);

export const B2CH3 = (): StepTable => ({
  120: {
    chapter: 'B2 · 3 · The river',
    season: 'leaf-bare', // ice on the river
    goal: 'Patrol Sunningrocks with Graystripe',
    target: () => at('forest', 53, 22),
    // Graystripe follows you until the scene at the river, where he becomes a cat on the map.
    followers: () => (S.flags.gsRiver ? [] : graystripe()),
    cats: [
      { id: 'graypaw', map: 'forest', p: [55, 22], when: () => !!S.flags.gsRiver },
      { id: 'silverstream', map: 'forest', p: [62, 24], when: () => !!S.flags.ssRiver, far: true },
    ],
    places: { sunning: throughTheIce },
    talk: { graypaw: () => say('graypaw', 'Sunningrocks in leaf-bare. Frozen rocks, frozen river, frozen paws. Lucky us.') },
  },
  121: {
    goal: 'Take Graystripe back to camp',
    target: () => at('camp', 15, 15),
    followers: graystripe,
    enter: { camp: backInCamp },
  },
  122: {
    goal: 'Graystripe is missing. Search near Sunningrocks',
    target: () => at('forest', 55, 25),
    night: 0.2,
    cats: [
      { id: 'graypaw', map: 'forest', p: [56, 25] },
      { id: 'silverstream', map: 'forest', p: [57, 25], when: () => !S.flags.ssGone },
    ],
    places: { sunning: caughtTogether },
    talk: { graypaw: caughtTogether, silverstream: caughtTogether },
  },
  123: {
    goal: () => (cover() < 2 ? `Hunt for two, to cover for Graystripe (${cover()}/2)` : 'Take the fresh-kill to camp, and face Tigerclaw'),
    target: () => (cover() >= 2 ? at('camp', 12, 12) : huntTarget(40, 30)()),
    prey: (m) => (m === 'forest' ? Math.max(0, 2 - cover()) : 0),
    caught: async (name) => {
      S.flags.gsPrey = cover() + 1;
      await narr(cover() < 2 ? `A ${name}. One more, and nobody will notice Graystripe caught nothing.` : `A ${name}. That’s enough for both of you. Head back to camp.`);
      syncPrey(); store.emit();
    },
    talk: { tigerclaw: tigerclawAsks },
  },
  124: {
    goal: 'Talk to Graystripe',
    target: () => at('camp', 10, 13),
    talk: { graypaw: heartToHeart },
  },
  130: {
    chapter: 'B2 · 4 · Leaf-bare',
    goal: 'To be continued: chapter 4 is on its way',
  },
});

async function throughTheIce() {
  if (S.step !== 120) return;
  learnLore('riverclan');
  await narr('Leaf-bare has frozen the edges of the river. The rocks are slick with frost, and your breath smokes in the cold.');
  S.flags.gsRiver = 1; store.emit();
  await say('graypaw', 'A vole! On the ice! Watch this, Fireheart. Dinner is served!');
  // He bounds out onto the ice... and it gives way.
  await moveTo('graypaw', ...tp(58, 23), 700);
  await narr('There is a crack like a snapping branch. The ice tips, and Graystripe vanishes into the black water!');
  const [wx, wy] = tp(59, 24);
  scripted.set('graypaw', { x: wx, y: wy, walking: false, left: false, pose: 'side' });
  store.emit();
  const c = await choose(['Leap in after him!', 'Run along the bank, yowling for help!']);
  await narr(c === 0
    ? 'You crouch to leap, but the current is already dragging him away, too fast to follow.'
    : 'You race along the bank, yowling, but the current carries him faster than you can run.');
  // A silver cat dives in from the far bank and drags him to shore.
  S.flags.ssRiver = 1; store.emit();
  learn('silverstream');
  await narr('Then a silver shape cuts through the water from the far bank: a RiverClan she-cat, swimming hard. She seizes Graystripe’s scruff and hauls him back toward the rocks.');
  await moveTo('silverstream', ...tp(57, 24), 1200);
  // She drops him on the bank beside her.
  scripted.set('graypaw', { x: tp(54, 24)[0] + 4, y: tp(55, 24)[1], walking: false, left: false, pose: 'side' });
  store.emit();
  await say('silverstream', 'Hold still, you great lump! Do ThunderClan cats really not know how to swim?');
  await say('graypaw', '*cough* ...Who... who are you?');
  await say('silverstream', 'Silverstream. And you’re welcome.');
  await narr('Before you can thank her, she slips back into the water and is gone. Graystripe stares after her, dripping and shivering.');
  pose('silverstream', null); delete S.flags.ssRiver;
  await moveTo('graypaw', ...tp(55, 23), 500, 'sit');
  await say('graypaw', 'Did you see her eyes, Fireheart? ...Did you see how she swam?');
  pose('graypaw', null); delete S.flags.gsRiver;
  await gainXP(5);
  setStep(121);
}

async function backInCamp() {
  await narr('Back in camp, Yellowfang packs Graystripe in moss and grumbles at him to stay out of rivers. He hardly hears her.');
  await say('cinderpaw', 'Graystripe fell in the river? Was it cold? Did he see a fish? Can I see the river?');
  await say('me', 'Not today, Cinderpaw. Not today.');
  await narr('Days pass. Graystripe keeps slipping away from camp at dusk, and coming back smelling of river.');
  setStep(122);
}

async function caughtTogether() {
  if (S.step !== 122) return;
  await narr('You follow Graystripe’s scent to the riverbank. In the dusk you see two cats sitting close, sharing tongues: one gray, one silver.');
  await say('graypaw', 'Fireheart! I can explain. ...Actually, I can’t.');
  await say('silverstream', 'I should go.');
  await narr('Silverstream slips back across the river on the stepping stones, quick as a fish.');
  await moveTo('silverstream', ...tp(62, 25), 800);
  S.flags.ssGone = 1; scripted.delete('silverstream'); store.emit();
  await say('graypaw', 'I know what the warrior code says. I know. But I can’t stop thinking about her.');
  const c = await choose(['I’ll keep your secret. But be careful.', 'This is wrong. You have to stop seeing her.']);
  if (c === 0) { S.flags.gsSecret = 'kept'; S.friend++; await say('graypaw', 'Thank you. You’re the best friend a cat could have.'); }
  else { S.flags.gsSecret = 'warned'; await say('graypaw', '...Maybe you’re right. But I can’t. I’m sorry, Fireheart.'); }
  await say('graypaw', 'I’ve missed the evening hunt. Tigerclaw will want to know where I was.');
  await say('me', 'Then we’ll catch enough for two. Go home by the long way.');
  setStep(123);
}

async function tigerclawAsks() {
  if (cover() < 2) return say('tigerclaw', 'Out hunting alone, warrior? Where is that gray friend of yours?');
  await narr('You drop your catch on the fresh-kill pile. Tigerclaw is waiting beside it.');
  await say('tigerclaw', 'Two pieces of prey, and no Graystripe. Where is he?');
  const c = await choose(['He was hunting with me. He’s coming the long way.', 'I don’t know where he is.']);
  if (c === 0) await say('tigerclaw', 'Is that so? Then he smells very strongly of river for a cat hunting in the woods.');
  else { S.trust--; await say('tigerclaw', 'Hmph. A warrior who doesn’t know where his friend goes at night. Find out.'); }
  await narr('Tigerclaw’s amber eyes stay on you long after he turns away.');
  setStep(124);
}

async function heartToHeart() {
  await say('graypaw', 'Thanks for tonight, Fireheart. I know it isn’t fair on you.');
  await say('me', 'Brackenpaw asked me where you were. He needs his mentor, Graystripe.');
  await say('graypaw', 'I know. I’ll do better. I will. It’s just... when I’m with her, the whole forest goes quiet.');
  await wait(200);
  await narr('Outside, snow begins to fall. Leaf-bare is tightening its grip on the forest, and the fresh-kill pile is shrinking.');
  await narr('Chapter 3 complete! Chapter 4, Leaf-bare, is on its way.');
  setStep(130);
}
