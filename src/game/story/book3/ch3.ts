// Book 3, Forest of Secrets. Chapter 3: Ravenpaw's story (steps 220–222). You visit Ravenpaw at Barley's farm,
// past the Thunderpath, and hear the whole truth about Redtail's death. Bluestar won't quite believe it.
import { choose, gainXP, learn, narr, say, setStep } from '../../progress';
import { S } from '../../state';
import { at, type StepTable } from '../steps';

export const B3CH3 = (): StepTable => ({
  220: {
    chapter: 'B3 · 3 · Ravenpaw’s story',
    goal: 'Talk to Bluestar',
    target: () => at('camp', 15, 6),
    talk: { bluestar: leave },
  },
  221: {
    goal: 'Cross the moor and go through the tunnel to Barley’s farm',
    target: () => at('moor', 45.5, 19),
    followers: (m) => (m === 'camp' ? [] : [['sandpaw', 14]]),
    cats: [{ id: 'ravenpaw', map: 'moor', p: [46, 18] }, { id: 'barley', map: 'moor', p: [45, 17] }],
    places: { barn: theTruth },
    talk: { ravenpaw: theTruth },
  },
  222: {
    goal: 'Tell Bluestar what Ravenpaw saw',
    target: () => at('camp', 15, 6),
    talk: { bluestar: disbelief },
  },
  230: {
    chapter: 'B3 · 4 · Mothermouth',
    goal: 'To be continued: chapter 4 is on its way',
  },
});

async function leave() {
  await say('bluestar', 'Tigerclaw has been bringing strange cats to the border. Former ShadowClan cats, rogues. He says they wish to join us.');
  await narr('Something about it makes your fur prickle. There is one cat who knows Tigerclaw’s secrets better than any other: Ravenpaw.');
  await say('bluestar', 'Take Sandstorm and go where you need to go, Fireheart. Be back by dark.');
  setStep(221);
}

async function theTruth() {
  if (S.step !== 221) return;
  learn('barley');
  await say('ravenpaw', 'Fireheart! You came! Barley, it’s my friend from the forest!');
  await say('barley', 'Welcome. Mice are plenty in the barn. Eat first, talk after.');
  await narr('Over a full belly of barn mice, Ravenpaw grows quiet. Then he tells you everything, all of it, as he never could in camp.');
  await say('ravenpaw', 'At Sunningrocks, Redtail had beaten the RiverClan deputy. The battle was over. Then Tigerclaw came up behind Redtail, and... he struck him down. His own deputy.');
  await say('ravenpaw', 'He wanted to be deputy. And when Lionheart died, he got it. If he wants more than that now, there’s only one place left to go: leader.');
  const c = await choose(['You were so brave to tell me.', 'Then Bluestar is in danger.']);
  if (c === 0) await say('ravenpaw', 'Brave? I ran away. But... thank you. I feel lighter now.');
  else await say('ravenpaw', 'Yes. Please, Fireheart. Watch over her.');
  await say('sandpaw', '*quietly* I never liked Tigerclaw’s new friends. Now I know why.');
  await gainXP(15);
  setStep(222);
}

async function disbelief() {
  await narr('In Bluestar’s den, you tell her everything Ravenpaw said. She is silent for a long time.');
  await say('bluestar', 'Tigerclaw is my deputy, Fireheart. He has fought for this Clan for many seasons. Ravenpaw was a frightened apprentice.');
  await say('bluestar', 'I will not believe this of him. Not without more than a story told in a barn.');
  await narr('She turns away. But for a moment, before she does, you see fear in her eyes.');
  S.flags.toldRavenpaw = 1;
  setStep(230);
}
