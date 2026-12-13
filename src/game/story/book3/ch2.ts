// Book 3, Forest of Secrets. Chapter 2: Graystripe's choice (steps 210–213). He brings the kits to ThunderClan;
// the Clan turns cold; RiverClan claims them; he chooses to go with them. Friendship choices change only flavour.
import { choose, gainXP, narr, say, setStep } from '../../progress';
import { S } from '../../state';
import { pose } from '../scenes';
import { at, type StepTable } from '../steps';

export const B3CH2 = (): StepTable => ({
  210: {
    chapter: 'B3 · 2 · Graystripe’s choice',
    goal: 'Gather beneath the Highrock',
    target: () => at('camp', 15, 6),
    talk: { bluestar: clanMeeting },
  },
  211: {
    goal: 'Find Graystripe',
    target: () => at('camp', 12, 14),
    talk: { graypaw: lonely },
  },
  212: {
    goal: 'RiverClan has come for the kits. Go to Sunningrocks',
    target: () => at('forest', 53, 22),
    tense: true,
    followers: (m) => (m === 'camp' ? [] : [['graypaw', 14]]),
    cats: [{ id: 'crookedstar', map: 'forest', p: [57, 22] }, { id: 'rc', map: 'forest', p: [57, 20] }],
    places: { sunning: theChoice },
  },
  213: {
    goal: 'Return to camp',
    target: () => at('camp', 15, 15),
    enter: { camp: emptyNest },
  },
  220: {
    chapter: 'B3 · 3 · Ravenpaw’s story',
    goal: 'To be continued: chapter 3 is on its way',
  },
});

async function clanMeeting() {
  await narr('The whole Clan stares at the two damp little kits in the nursery. Whispers hiss around the clearing: half-Clan. RiverClan blood.');
  await say('longtail', 'A ThunderClan warrior, with a RiverClan mate? Whose side is he on?');
  await say('bluestar', 'Enough. These kits are motherless, and they are in our camp. They will be fed. Graystripe, you will answer to me, not to gossip.');
  await say('tigerclaw', 'Loyalty is not something you can answer for afterward, Bluestar.');
  setStep(211);
}

async function lonely() {
  await say('graypaw', 'Nobody will share tongues with me. Dustpelt walked right round me at the fresh-kill pile. Like I’m a fox.');
  const c = await choose(['I’m still your friend. Always.', 'Give them time. They’ll come round.']);
  if (c === 0) { S.friend++; await say('graypaw', 'I know. You’re the only one.'); }
  else await say('graypaw', 'Maybe. But will they come round for my kits?');
  await narr('A patrol comes running: RiverClan warriors are waiting at Sunningrocks. Crookedstar is with them, and he wants his kin.');
  setStep(212);
}

async function theChoice() {
  if (S.step !== 212) return;
  await say('crookedstar', 'Those kits are Silverstream’s. They are my kin, and they are RiverClan. Give them back to us.');
  await say('graypaw', 'They’re mine too!');
  await say('crookedstar', 'Then come with them. If you will.');
  pose('graypaw', 'sit');
  await narr('Graystripe looks at the river, and then at you, for a long, long moment.');
  await say('graypaw', 'Fireheart. In ThunderClan, my kits will always be outsiders. And so will I, now. ...I’m going with them.');
  const c = await choose(['Then go. I’ll miss you every day.', 'Please stay! We can make them understand!']);
  if (c === 0) await say('graypaw', 'You’ll see me at Gatherings. Save me a spot. Don’t let Sandstorm take it.');
  else await say('graypaw', 'I wish we could. I really do. But I can’t lose them too.');
  await narr('Graystripe touches his nose to yours, then splashes across the stepping stones after Crookedstar, and does not look back. You stand on the bank until he is gone.');
  pose('graypaw', null);
  await gainXP(10);
  setStep(213);
}

async function emptyNest() {
  await narr('Graystripe’s nest in the warriors’ den is cold. Sandstorm settles beside you without saying a word, and that helps, a little.');
  setStep(220);
}
