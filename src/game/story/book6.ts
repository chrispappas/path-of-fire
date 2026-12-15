// Book 6, The Darkest Hour (steps 500–542). Fireheart receives his nine lives and becomes Firestar; Graystripe comes
// home; Tigerstar joins ShadowClan and RiverClan into TigerClan and brings BloodClan into the forest; Scourge turns on
// him; and the four Clans fight BloodClan together. Tigerstar's death is told gently, out of sight.
import { cam, eng } from '../engine';
import { battle } from '../battle';
import { choose, gainXP, learn, narr, say, setStep } from '../progress';
import { S } from '../state';
import { wait } from '../util';
import { scripted } from '../world';
import { store } from '../../ui/store';
import { pose } from './scenes';
import { at, type StepTable } from './steps';

export async function book6() {
  store.set({ fading: true });
  await wait(480);
  scripted.clear(); eng.playerPose = 'stand';
  S.map = 'camp'; S.x = 15 * 16 + 8; S.y = 9 * 16 + 8;
  setStep(500);
  cam(true);
  store.set({ fading: false, menu: null });
  await wait(400);
  await narr('Book 6: The Darkest Hour. Leaf-bare is coming. ThunderClan has lost its leader, and every cat is watching you.');
}

const council = [
  { id: 'tigerclaw', map: 'forest' as const, p: [36, 4] as [number, number] },
  { id: 'tallstar', map: 'forest' as const, p: [35, 3] as [number, number] },
  { id: 'mistyfoot', map: 'forest' as const, p: [37, 3] as [number, number] },
];

export const BOOK6 = (): StepTable => ({
  // ---------- Chapter 1 · Nine lives ----------
  500: {
    chapter: 'B6 · 1 · Nine lives',
    season: 'leaf-fall',
    goal: 'Talk to Cinderpelt',
    target: () => at('camp', 24, 11),
    talk: { cinderpaw: setOut },
  },
  501: {
    goal: 'Travel to the Moonstone at Highstones',
    target: () => at('highstones', 12, 7),
    followers: (m) => (m === 'camp' ? [] : [['cinderpaw', 14]]),
    places: { moonstone: nineLives },
  },
  502: {
    goal: 'Go home and name your deputy',
    target: () => at('camp', 15, 15),
    followers: (m) => (m === 'camp' ? [] : [['cinderpaw', 14]]),
    enter: { camp: deputy },
  },
  // ---------- Chapter 2 · Graystripe ----------
  510: {
    chapter: 'B6 · 2 · Graystripe',
    goal: 'A patrol smelled RiverClan at Sunningrocks. Go and see',
    target: () => at('forest', 53, 22),
    cats: [{ id: 'graypaw', map: 'forest', p: [53, 22] }],
    places: { sunning: graystripe },
    talk: { graypaw: graystripe },
  },
  511: {
    goal: 'Bring Graystripe home',
    target: () => at('camp', 15, 15),
    followers: (m) => (m === 'camp' ? [] : [['graypaw', 14]]),
    enter: { camp: welcome },
  },
  // ---------- Chapter 3 · TigerClan ----------
  520: {
    chapter: 'B6 · 3 · TigerClan',
    goal: 'Go to the Gathering at Fourtrees',
    target: () => at('forest', 36, 7),
    followers: (m) => (m === 'forest' ? [['graypaw', 14], ['whitestorm', 28]] : []),
    night: 0.45,
    cats: council,
    places: { fourtrees: gathering },
  },
  521: {
    goal: 'Return to camp',
    target: () => at('camp', 15, 15),
    tense: true,
    enter: { camp: afterGathering },
  },
  // ---------- Chapter 4 · Scourge ----------
  530: {
    chapter: 'B6 · 4 · Scourge',
    goal: 'Meet Tigerstar at Fourtrees, as he asked',
    target: () => at('forest', 36, 7),
    tense: true,
    followers: (m) => (m === 'forest' ? [['graypaw', 14], ['sandpaw', 28]] : []),
    cats: [...council, { id: 'scourge', map: 'forest', p: [34, 5] }],
    places: { fourtrees: scourge },
  },
  531: {
    goal: 'Hurry home and warn the Clan',
    target: () => at('camp', 15, 15),
    tense: true,
    enter: { camp: plan },
  },
  // ---------- Chapter 5 · The darkest hour ----------
  540: {
    chapter: 'B6 · 5 · The darkest hour',
    goal: 'Lead the four Clans to Fourtrees',
    target: () => at('forest', 36, 7),
    tense: true,
    night: 0.2,
    followers: (m) => (m === 'camp' || m === 'forest' ? [['graypaw', 14], ['whitestorm', 28], ['sandpaw', 42]] : []),
    cats: [{ id: 'tallstar', map: 'forest', p: [35, 3] }, { id: 'mistyfoot', map: 'forest', p: [37, 3] }, { id: 'scourge', map: 'forest', p: [36, 4] }],
    places: { fourtrees: finalBattle },
  },
  541: {
    goal: 'Go home to your Clan',
    target: () => at('camp', 15, 15),
    enter: { camp: bookEnd },
  },
  542: { goal: '' },
});

async function setOut() {
  await say('cinderpaw', 'It’s time, Fireheart. You can’t lead the Clan until StarClan has given you your nine lives. Tonight we go to the Moonstone.');
  await say('cinderpaw', 'Don’t look like that. StarClan chose you. They won’t bite. ...Probably.');
  setStep(501);
}

async function nineLives() {
  if (S.step !== 501) return;
  await narr('You lie down and touch your nose to the cold stone. The cave goes white, then black, and then you are standing in a field of stars.');
  await narr('Cat after cat steps out of the starlight. Each touches noses with you, and gives you a life and a gift.');
  await say('spottedleaf', 'With this life I give you love, for every cat in your care. Be gentle with them, and with yourself.');
  await say('lionheart', 'With this life I give you courage. You had plenty when you were a scrawny kittypet. Keep it.');
  await say('yellowfang', 'With this life I give you patience, young fool. Gods know you need it.');
  await say('bluestar', 'And with this last life, I give you nobility, and faith. I was wrong to lose mine. Don’t lose yours. Welcome, Firestar.');
  await narr('Then Bluestar’s eyes darken. “Four will become two,” she whispers. “Lion and tiger will meet in battle, and blood will rule the forest.”');
  const c = await choose(['What does it mean?', 'I’ll be ready.']);
  if (c === 0) await narr('The starry cats fade without an answer. Only the cold of the stone is left.');
  else await narr('Bluestar dips her head, and the starlight fades into the cold dark of the cave.');
  S.name = 'Firestar';
  await gainXP(30);
  setStep(502);
}

async function deputy() {
  if (S.step !== 502) return;
  await narr('The Clan gathers below the Highrock, waiting. You climb up and look down at them all. Your Clan.');
  await narr('Before moonhigh, the new leader must name a deputy. You know the cat: wise, strong, and loyal to the last hair.');
  await say('me', 'Whitestorm will be the new deputy of ThunderClan.');
  await say('whitestorm', 'I am honored, Firestar. I will serve you as I served Bluestar.');
  await say('longtail', '*grudgingly* ...Firestar. It suits you. Don’t let it go to your head.');
  setStep(510);
}

async function graystripe() {
  if (S.step !== 510) return;
  await narr('On the warm stones sits a big gray warrior, thinner than you remember. He stands up when he sees you, and his tail twitches.');
  await say('graypaw', 'Hi, Fire... Firestar. They told me. ...RiverClan has chosen Tigerstar’s side. I won’t follow him. My kits are grown, and my heart was always in ThunderClan.');
  const c = await choose(['Welcome home, Graystripe.', 'Some cats won’t trust you at first.']);
  if (c === 0) { S.friend++; await say('graypaw', 'I knew you’d say that. I didn’t dare believe it.'); }
  else await say('graypaw', 'I know. I’ll earn it back. One mouse at a time.');
  setStep(511);
}

async function welcome() {
  if (S.step !== 511) return;
  await narr('There are hisses when Graystripe pads in. Then Sandstorm walks up and touches her nose to his ear, and the hissing stops.');
  await say('sandpaw', 'If Firestar trusts him, that’s good enough. Welcome back, you great lump.');
  await gainXP(10);
  setStep(520);
}

async function gathering() {
  if (S.step !== 520) return;
  learn('tigerclaw');
  await narr('Under the full moon, the four leaders climb the Great Rock. Except tonight there are only three, and one of them is Tigerstar.');
  pose('tigerclaw', 'arch');
  await say('tigerclaw', 'RiverClan and ShadowClan are one Clan now. TigerClan. Four Clans are too many for this forest. ThunderClan and WindClan may join us, or be swept away.');
  await say('tallstar', 'WindClan will never join you.');
  const c = await choose(['ThunderClan stands with WindClan.', 'Mistyfoot, is this what RiverClan wants?']);
  if (c === 0) await say('tallstar', 'Then we stand together, Firestar.');
  else await say('mistyfoot', '*quietly, not meeting your eyes* ...We were not asked.');
  await say('tigerclaw', 'You have until the next full moon. Think carefully, kittypet.');
  pose('tigerclaw', null);
  await narr('Four will become two. Bluestar’s words go round and round in your head all the way home.');
  setStep(521);
}

async function afterGathering() {
  if (S.step !== 521) return;
  await narr('A message arrives on the wind a few days later: Tigerstar wants to meet the leaders at Fourtrees. He has new allies to show you.');
  setStep(530);
}

async function scourge() {
  if (S.step !== 530) return;
  learn('scourge');
  await narr('The hollow is full of strangers: thin, hard-eyed cats with collars studded with teeth. BloodClan, from Twolegplace. In front of them sits a small black cat with one white paw.');
  await say('tigerclaw', 'These are my friends. With them, I will rule the whole forest. Join TigerClan, or face them.');
  await say('scourge', 'Your friends? We came for the forest, Tigerstar. Not for you.');
  await narr('Tigerstar turns, startled, and steps toward him. It is over very quickly. When the dust settles, the great tabby lies still, and every one of his nine lives is gone.');
  await narr('Whatever Tigerstar was, no cat deserved to end like that. You can’t look away from the small black cat.');
  await say('scourge', 'The forest is ours now. You have three days to leave it. After that, we kill every cat we find.');
  await gainXP(20);
  setStep(531);
}

async function plan() {
  if (S.step !== 531) return;
  await narr('Lion and tiger will meet in battle, and blood will rule the forest. You understand it now. Blood: BloodClan.');
  await say('whitestorm', 'We cannot beat them alone, Firestar.');
  const c = await choose(['Then we won’t be alone. All four Clans will fight.', 'We’ll fight like LionClan. Every cat together.']);
  await narr(c === 0 ? 'You send messengers to every Clan. One by one they answer: WindClan, then RiverClan, then even ShadowClan.' : 'LionClan, you call your new alliance, the four Clans as one. Every leader agrees.');
  await say('me', 'At dawn, we meet BloodClan at Fourtrees. Together.');
  S.trust++;
  setStep(540);
}

async function finalBattle() {
  if (S.step !== 540) return;
  learn('bone');
  await narr('The four Clans pour down into the hollow as one. BloodClan meets them screeching, and the clearing becomes a storm of fur and claws.');
  const r1 = await battle('bone', { intro: 'Bone, the huge BloodClan deputy, comes for you!', ally: ['graypaw'] });
  await narr(r1 === 'win' ? 'Bone staggers back, and a swarm of apprentices drives him off.' : 'Graystripe barrels into Bone, and the apprentices pile on until he flees.');
  pose('scourge', 'arch');
  await say('scourge', 'So. The leader of the fire cats. Let’s see how many lives you have.');
  const r2 = await battle('scourge', { intro: 'Scourge is smaller than you, and faster than anything you have fought.' });
  pose('scourge', null);
  if (r2 === 'win') await narr('With one last leap you knock Scourge flat. He doesn’t get up. His collar of teeth lies in the dust.');
  else await narr('Scourge’s claws find you, and the world goes dark. Then light again: you have lost a life, and woken with another. You rise, and Scourge stares at you in fear. This time, he doesn’t get up.');
  await narr('Without their leader, BloodClan breaks and runs, back to the Twolegplace, and the hollow falls silent.');
  await gainXP(50);
  setStep(541);
}

async function bookEnd() {
  if (S.step !== 541) return;
  await narr('The four Clans part at Fourtrees, as four again. Back home, the Clan crowds around you, battered and tired and alive.');
  await say('graypaw', 'We did it. You did it. ...Firestar.');
  await say('whitestorm', 'The forest is safe. Bluestar was right about you.');
  setStep(542);
  store.set({ menu: 'end' });
}
