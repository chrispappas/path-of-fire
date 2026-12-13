// Book 2, Fire and Ice. Chapter 2: bringing WindClan home (steps 110–120). See steps.ts for what a step entry can say.
import { battle } from '../../battle';
import { choose, gainXP, learn, learnLore, narr, say, setStep } from '../../progress';
import { S } from '../../state';
import { pose } from '../scenes';
import { at, huntTarget, type StepTable } from '../steps';

const WINDCLAN = ['tallstar', 'deadfoot', 'onewhisker', 'morningflower'] as const;
/** Where WindClan waits by the tunnel, and where they settle back into their camp. */
const AT_TUNNEL: [number, number][] = [[39, 23], [40, 25], [38, 25], [39, 21]];
const AT_HOME: [number, number][] = [[16, 12], [18, 14], [14, 15], [17, 16]];
const windclanAt = (spots: [number, number][]) => WINDCLAN.map((id, i) => ({ id, map: 'moor' as const, p: spots[i]! }));
const graystripe = (): [string, number][] => [['graypaw', 16]];

export const B2CH2 = (): StepTable => ({
  110: {
    chapter: 'B2 · 2 · Bringing WindClan home',
    goal: 'Head north past Fourtrees, up onto the moor',
    target: () => at('moor', 16, 14),
    followers: graystripe,
    enter: { moor: onTheMoor },
    talk: { graypaw: () => say('graypaw', 'WindClan’s moor is past Fourtrees, straight north. I’ve never been. I hope they have mice up there. Big ones.') },
  },
  111: {
    goal: 'Search WindClan’s old camp',
    target: () => at('moor', 16, 14),
    followers: graystripe,
    places: { windcamp: emptyCamp },
  },
  112: {
    goal: 'Follow the scent to the Thunderpath',
    target: () => at('moor', 41, 24),
    followers: graystripe,
    cats: windclanAt(AT_TUNNEL),
    places: { tunnel: foundWindClan },
    talk: Object.fromEntries(WINDCLAN.map((id) => [id, foundWindClan])), // tapping them first works too
  },
  113: {
    goal: 'Catch prey for WindClan’s kits',
    target: huntTarget(30, 18),
    followers: graystripe,
    cats: windclanAt(AT_TUNNEL),
    prey: (m) => (m === 'moor' ? 1 : 0),
    caught: fedWindClan,
    talk: { tallstar: () => say('tallstar', 'The kits first. Then we will talk of journeys.') },
  },
  114: {
    goal: 'Lead WindClan home to their camp',
    target: () => at('moor', 16, 14),
    followers: (m) => (m === 'moor' ? [['graypaw', 14], ...WINDCLAN.map((id, i): [string, number] => [id, 28 + i * 12])] : graystripe()),
    places: { windcamp: homecoming },
  },
  115: {
    goal: 'Return to camp and report to Bluestar',
    target: () => at('camp', 15, 6),
    cats: windclanAt(AT_HOME),
    talk: { bluestar: report },
  },
  120: {
    chapter: 'B2 · 3 · The river',
    goal: 'To be continued: chapter 3 is on its way',
  },
});

async function onTheMoor() {
  learnLore('windclan');
  await narr('The trees fall away behind you. The moor rolls on under a huge pale sky, all heather and wind. You feel very small, and very easy to see.');
  await say('graypaw', 'No trees. No cover. How do WindClan cats sleep at night? I’d feel like a mouse on a rock.');
  setStep(111);
}

async function emptyCamp() {
  await narr('The old camp is a hollow ringed with gorse. The nests are flat and cold, and the scents are moons old. Nothing has lived here since Brokenstar drove WindClan out.');
  await say('graypaw', 'Look, this trail’s fresher. Thin, tired cats, heading east. Toward the Thunderpath.');
  learnLore('thunderpath');
  await say('me', 'They’d only go near the Thunderpath if they had nowhere else to go. Come on.');
  setStep(112);
}

async function foundWindClan() {
  if (S.step !== 112) return;
  await narr('The scent pools around a dark tunnel under the Thunderpath. Monsters roar overhead. Then eyes shine in the dark: thin, ragged cats, pressed together.');
  learn('deadfoot');
  pose('deadfoot', 'arch');
  await say('deadfoot', 'ShadowClan! You’ve hunted us to the edge of the world. You won’t take one more kit from us!');
  const c = await choose(['We’re ThunderClan! We came to help you.', 'Then stand and fight, if you won’t listen.']);
  if (c === 0) {
    S.trust++;
    await say('deadfoot', 'ThunderClan? ...A trick. It must be.');
  } else {
    const r = await battle('deadfoot', { intro: 'The black tom hurls himself at you, twisted paw and all!' });
    await say('deadfoot', r === 'win' ? 'You... you could have finished me. Why didn’t you?' : 'Go back and tell Brokenstar WindClan still has claws.');
  }
  pose('deadfoot', null);
  learn('tallstar');
  await say('tallstar', 'Enough, Deadfoot. Smell them. That is forest scent, not pine. Why has ThunderClan come so far for us?');
  await say('me', 'Bluestar sent us. Brokenstar is gone, driven out by his own Clan. Your moor is empty. The forest needs four Clans.');
  learn('onewhisker');
  await say('onewhisker', 'Home? We can go home?');
  await say('tallstar', 'Not yet. We are too weak to walk so far. Our kits have not eaten in two days, and we are too slow to catch moor rabbits like this.');
  learn('morningflower');
  await narr('A tortoiseshell queen curls tighter around a tiny kit that barely lifts its head.');
  await say('me', 'Then we hunt for you first. Graystripe, stay with them.');
  await say('graypaw', 'I’ll guard them with my life. Or at least with my fur.');
  setStep(113);
}

async function fedWindClan(name: string) {
  await narr(`You carry the ${name} back to the tunnel and lay it in front of the queen. She tears off a soft piece for her kit, who eats, and eats.`);
  await say('morningflower', 'Thank you. I don’t know your name, forest cat, but my kit will hear it every night.');
  await say('tallstar', 'ThunderClan has more honour than I ever believed. Lead us home, Fireheart. We will follow.');
  await gainXP(10);
  setStep(114);
}

async function homecoming() {
  await narr('One by one, WindClan steps into the hollow. They sniff their old nests, the gorse, the sky. The wind ruffles their fur as if it had been waiting.');
  await say('tallstar', 'WindClan is home. Fireheart, Graystripe: WindClan will not forget what ThunderClan did tonight.');
  await say('onewhisker', 'If you ever need a friend on the moor, Fireheart, you’ve got one.');
  const c = await choose(['And you’ve got one in the forest.', 'Just stay out of our territory, and we’ll get along fine.']);
  if (c === 0) S.flags.onewhisker = 1;
  await say('onewhisker', c === 0 ? 'Deal! Now go home before you get blown off the moor.' : 'Ha! Fair enough, ThunderClan.');
  setStep(115);
}

async function report() {
  await say('me', 'Bluestar, WindClan is back on the moor. Tallstar gave his thanks.');
  await say('bluestar', 'You have done more than return a Clan, Fireheart. You have made a friend of one. That may matter more than you know.');
  await say('tigerclaw', 'A friend? WindClan will steal our prey as soon as they have the strength. Mark my words.');
  await narr('Graystripe stands at the camp entrance, staring toward the river. He doesn’t seem to hear you when you call his name.');
  await narr('Chapter 2 complete! Chapter 3, The river, is on its way.');
  setStep(120);
}
