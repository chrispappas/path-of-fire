// Book 3, Forest of Secrets. Chapter 5: Tigerclaw's attack (steps 240–244). Rogues storm the camp while you are out;
// Tigerclaw attacks Bluestar in her den and you stop him. He is exiled, and Bluestar names you deputy. Book 3 ends.
import { battle } from '../../battle';
import { choose, gainXP, narr, say, setStep } from '../../progress';
import { S } from '../../state';
import { store } from '../../../ui/store';
import { pose } from '../scenes';
import { at, type StepTable } from '../steps';

const ROGUES = [[12, 12], [18, 14], [10, 16]] as const;

export const B3CH5 = (): StepTable => ({
  240: {
    chapter: 'B3 · 5 · Tigerclaw’s attack',
    season: 'greenleaf',
    goal: 'Go hunting at Sandy Hollow with Sandstorm',
    target: () => at('forest', 30, 34),
    followers: (m) => (m === 'camp' ? [] : [['sandpaw', 14]]),
    places: { sandy: yowls },
  },
  241: {
    goal: 'The camp is under attack! Run home!',
    target: () => at('camp', 15, 15),
    tense: true,
    followers: () => [['sandpaw', 14]],
    cats: ROGUES.map((p) => ({ id: 'rogue', map: 'camp' as const, p: [...p] as [number, number] })),
    enter: { camp: attack },
  },
  242: {
    goal: 'Gather beneath the Highrock',
    target: () => at('camp', 15, 6),
    cats: [{ id: 'tigerclaw', map: 'camp', p: [15, 10] }],
    talk: { bluestar: exile },
  },
  243: {
    goal: 'Bluestar wants to speak with you',
    target: () => at('camp', 15, 6),
    away: ['tigerclaw'],
    talk: { bluestar: deputy },
  },
  244: { goal: '', away: ['tigerclaw'] },
});

async function yowls() {
  if (S.step !== 240) return;
  await narr('Sandy Hollow is warm in the greenleaf sun. Sandstorm crouches beside you, tail twitching at a mouse...');
  await narr('Then, from the direction of camp: yowls. Screeches. The sound of many cats fighting.');
  await say('sandpaw', 'That’s the camp! Fireheart, run!');
  setStep(241);
}

async function attack() {
  if (S.step !== 241) return;
  await narr('The ravine is full of strange cats: thin, scarred rogues, all teeth and claws. Your Clanmates are fighting for their lives.');
  const r = await battle('rogue', { intro: 'A rogue leaps at you from the fern tunnel!', ally: ['sandpaw'] });
  await narr(r === 'win' ? 'The rogue bolts. Above the noise, you hear a terrible yowl from Bluestar’s den.' : 'Sandstorm drives the rogue off you. Then, from Bluestar’s den, a terrible yowl.');
  await narr('You burst into the den. Tigerclaw has Bluestar pinned, his claws at her throat. His amber eyes find yours.');
  await say('tigerclaw', 'You. Always you, kittypet. Go away and I might let you live.');
  pose('tigerclaw', 'arch');
  const r2 = await battle('tigerclaw', { intro: 'You hurl yourself at Tigerclaw!' });
  pose('tigerclaw', null);
  await narr(r2 === 'win'
    ? 'You knock Tigerclaw away from Bluestar and pin him down. For the first time, he can’t get up.'
    : 'Tigerclaw throws you hard against the wall, but Whitestorm and Sandstorm pour into the den and pin him down.');
  await narr('Outside, the rogues see their leader caught, and flee into the forest. The camp is quiet, and torn, and safe.');
  await gainXP(30);
  setStep(242);
}

async function exile() {
  for (const id of ['whitestorm', 'sandpaw', 'dustpaw', 'longtail']) pose(id, 'sit');
  await say('bluestar', '*shakily* Tigerclaw. I trusted you above every cat in this Clan. You killed Redtail. You laid a trap that hurt Cinderpaw. And today you would have killed me.');
  await say('tigerclaw', 'ThunderClan needs a strong leader. Not an old she-cat who takes in kittypets.');
  await say('bluestar', 'You are no longer deputy. You are no longer a warrior. Leave ThunderClan territory, and never come back. If any of my warriors finds you here, they may kill you.');
  await narr('Tigerclaw stalks to the camp entrance. There he turns, and looks straight at you.');
  await say('tigerclaw', 'This isn’t over, Fireheart. Watch your back. Every day, watch your back.');
  await narr('Then he is gone, and the whole Clan lets out its breath.');
  for (const id of ['whitestorm', 'sandpaw', 'dustpaw', 'longtail']) pose(id, null);
  setStep(243);
}

async function deputy() {
  await narr('As the sun sets, Bluestar climbs the Highrock. The Clan gathers below, battered and quiet.');
  await say('bluestar', 'Hear me, StarClan. ThunderClan needs a deputy it can trust with its life. I have chosen.');
  await say('bluestar', 'Fireheart will be the new deputy of ThunderClan.');
  await narr('For a heartbeat there is silence. Then the Clan erupts: “Fireheart! Fireheart!” Even Longtail. Loudly, this time.');
  const c = await choose(['I won’t let you down, Bluestar.', 'I wish Graystripe was here to see this.']);
  if (c === 0) await say('bluestar', 'I know you won’t. You never have.');
  else await narr('Far off, past the river, you imagine a gray warrior with his kits, hearing the news at a Gathering, and grinning from ear to ear.');
  S.flags.deputy = 1;
  setStep(244);
  store.set({ menu: 'end' });
}
