// Book 2, Fire and Ice. Chapter 5: the attack on WindClan (steps 140–143). ShadowClan and RiverClan raid WindClan's camp;
// ThunderClan runs to help. Graystripe will not strike a RiverClan cat, and Tigerclaw notices. See steps.ts for the step fields.
import { battle } from '../../battle';
import { choose, gainXP, learnLore, narr, say, setStep } from '../../progress';
import { S } from '../../state';
import { pose } from '../scenes';
import { at, type StepTable } from '../steps';

const PATROL = (): [string, number][] => [['graypaw', 14], ['tigerclaw', 28], ['whitestorm', 42]];
/** The raid in WindClan's camp: raiders and defenders. */
const RAID = [
  { id: 'tallstar', p: [16, 12] }, { id: 'onewhisker', p: [18, 14] }, { id: 'deadfoot', p: [14, 15] },
  { id: 'sc', p: [19, 11] }, { id: 'rc', p: [13, 12] },
] as const;

export const B2CH5 = (): StepTable => ({
  140: {
    chapter: 'B2 · 5 · The attack on WindClan',
    goal: 'A WindClan messenger! Talk to Onewhisker',
    target: () => at('camp', 17, 13),
    cats: [{ id: 'onewhisker', map: 'camp', p: [17, 13] }],
    talk: { onewhisker: messenger, bluestar: messenger },
  },
  141: {
    goal: 'Run to WindClan’s camp on the moor',
    target: () => at('moor', 16, 14),
    followers: PATROL,
    cats: RAID.map(({ id, p }) => ({ id, map: 'moor' as const, p: [...p] as [number, number] })),
    places: { windcamp: theRaid },
  },
  142: {
    goal: 'Return to camp and report to Bluestar',
    target: () => at('camp', 15, 6),
    talk: { bluestar: report },
  },
  143: {
    season: 'newleaf',
    goal: 'Talk to Graystripe',
    target: () => at('camp', 12, 14),
    talk: { graypaw: confession },
  },
  150: {
    chapter: 'B2 · 6 · Fire and ice',
    goal: 'To be continued: chapter 6 is on its way',
  },
});

async function messenger() {
  await say('onewhisker', '*panting* Fireheart! ShadowClan and RiverClan, together. They’re in our camp. Tallstar sent me. Please!');
  await say('bluestar', 'WindClan is our ally now. Tigerclaw, Whitestorm, Graystripe, Fireheart: go. Run.');
  await say('tigerclaw', 'Running to save rabbit-chasers. As you wish, Bluestar.');
  setStep(141);
}

async function theRaid() {
  if (S.step !== 141) return;
  learnLore('windclan');
  await narr('WindClan’s hollow is full of yowling. Dark ShadowClan pelts and sleek RiverClan ones swarm over the gorse.');
  pose('sc', 'arch');
  const r1 = await battle('sc', { intro: 'A ShadowClan warrior wheels to face you!', ally: ['graypaw'] });
  pose('sc', null);
  await narr(r1 === 'win' ? 'The ShadowClan warrior flees into the heather.' : 'You’re knocked down, but Whitestorm drives the ShadowClan cat off you.');
  await narr('Across the hollow, a RiverClan warrior has Onewhisker pinned. Graystripe is closest, and he doesn’t move.');
  const c = await choose(['Leap in yourself!', 'Yowl at Graystripe to help!']);
  if (c === 1) await say('graypaw', 'I... I can’t, Fireheart. Not them.');
  pose('rc', 'arch');
  const r2 = await battle('rc', { intro: 'You knock the RiverClan warrior off Onewhisker!' });
  pose('rc', null);
  await narr(r2 === 'win' ? 'The RiverClan warrior breaks away and races for the river.' : 'The RiverClan warrior shakes you off, but the raiders are already turning tail.');
  await narr('A screech from Tallstar, and the raiders scatter off the moor. WindClan’s camp is theirs again.');
  await say('tallstar', 'Twice now ThunderClan has saved us. WindClan owes you a debt it will not forget.');
  await say('tigerclaw', '*low* Interesting, Graystripe, how your claws stayed sheathed when RiverClan was close. Very interesting.');
  await gainXP(20);
  setStep(142);
}

async function report() {
  await say('bluestar', 'WindClan is safe, and the forest knows ThunderClan keeps its word. Well done, all of you.');
  await narr('Tigerclaw leans close to Bluestar and murmurs something. Her eyes flick to Graystripe, then to you.');
  await say('bluestar', 'Fireheart. Your friend has something weighing on him. Find out what it is.');
  await narr('Over the next days the snow melts from the ravine. Green shoots push up through the mud. Newleaf is coming.');
  setStep(143);
}

async function confession() {
  await say('graypaw', 'You know, don’t you. About Silverstream. I couldn’t fight her Clan, Fireheart. I just couldn’t.');
  const c = await choose(['I’ll keep your secret. But be careful.', 'This is dangerous. You have to stop.']);
  if (c === 0) { S.friend++; await say('graypaw', 'Thank you. You’re the best friend a cat could have.'); }
  else await say('graypaw', 'I know it is. I know. But I can’t, Fireheart. I love her.');
  await narr('Chapter 5 complete! Chapter 6, Fire and Ice, is on its way.');
  setStep(150);
}
