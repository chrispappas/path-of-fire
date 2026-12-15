// Book 4, Rising Storm. Chapters 2–5 (steps 310–342): Cloudpaw's training and his disappearance; Bluestar's fear and
// the dog-scent at Snakerocks; the fire (Yellowfang's death, written gently); the Gathering where Tigerstar is revealed.
import { choose, gainXP, learnLore, narr, say, setStep } from '../../progress';
import { S } from '../../state';
import { scripted, syncPrey } from '../../world';
import { store } from '../../../ui/store';
import { pose } from '../scenes';
import { at, huntTarget, type StepTable } from '../steps';

const cloud = (): [string, number][] => [['cloudkit', 14]];

// ---------- Chapter 2 · Cloudpaw ----------
export const B4CH2 = (): StepTable => ({
  310: {
    chapter: 'B4 · 2 · Cloudpaw',
    goal: 'Gather beneath the Highrock for Cloudkit’s ceremony',
    target: () => at('camp', 15, 6),
    talk: { bluestar: cloudCeremony },
  },
  311: {
    goal: 'Take Cloudpaw hunting',
    target: huntTarget(30, 30),
    followers: (m) => (m === 'camp' ? [] : cloud()),
    prey: (m) => (m === 'forest' ? 1 : 0),
    caught: cloudHunt,
    talk: { cloudkit: () => say('cloudkit', 'Why crouch? Can’t I just run at it really fast?') },
  },
  312: {
    goal: 'Cloudpaw is missing! Follow his scent to the Twoleg gardens',
    target: () => at('garden', 12, 11),
    tense: true,
    places: { fence: cloudGone },
  },
  313: {
    goal: 'Tell Bluestar what happened',
    target: () => at('camp', 15, 6),
    talk: { bluestar: cloudReport },
  },
});

async function cloudCeremony() {
  await say('bluestar', 'Cloudkit, from this day you will be known as Cloudpaw. Fireheart, you will be his mentor. Pass on all you know.');
  await say('cloudkit', 'Cloudpaw! Did you hear, Fireheart? I’m CLOUDPAW!');
  await say('cinderpaw', 'Good luck. You’ll need it. Both of you.');
  setStep(311);
}

async function cloudHunt(name: string) {
  await narr(`Cloudpaw watches you stalk the ${name}... then yawns loudly. It bolts. You catch it anyway, no thanks to him.`);
  await say('cloudkit', 'You know, Twolegs just GIVE you food. In a bowl. You don’t have to chase it.');
  const c = await choose(['A warrior feeds his Clan, not himself.', 'You’re a Clan cat now. Act like one.']);
  await say('cloudkit', c === 0 ? 'Yeah, yeah. The warrior code.' : 'Fine! Mouse-brain.');
  await narr('Over the next days, Cloudpaw is often missing at dawn, and comes back smelling of Twoleg food. Then one evening he doesn’t come back at all.');
  syncPrey(); store.emit();
  setStep(312);
}

async function cloudGone() {
  if (S.step !== 312) return;
  await narr('His scent leads to a Twoleg nest beyond your old garden. It stops at a patch of hard stone, where a monster stood.');
  await narr('A cat on a fence calls down to you: “The white one? The Twolegs put him in a box and drove away. He didn’t look scared. Just surprised.”');
  await narr('You stare down the empty Twoleg path. Cloudpaw is gone.');
  setStep(313);
}

async function cloudReport() {
  await say('bluestar', 'Gone with Twolegs? Perhaps the forest was never his home after all, Fireheart.');
  const c = await choose(['He’s ThunderClan. I believe that.', 'Maybe you’re right.']);
  if (c === 0) await say('bluestar', 'Then hold on to that. Sometimes lost cats find their way back.');
  else await narr('But even as you say it, you don’t believe it. Somewhere out there is a fluffy white cat who just needs to find his way home.');
  await gainXP(10);
  setStep(320);
}

// ---------- Chapter 3 · Bluestar's fear ----------
export const B4CH3 = (): StepTable => ({
  320: {
    chapter: 'B4 · 3 · Bluestar’s fear',
    goal: 'Bluestar hasn’t left her den in days. Talk to her',
    target: () => at('camp', 15, 6),
    talk: { bluestar: fearful },
  },
  321: {
    goal: 'Patrol Snakerocks',
    target: () => at('forest', 14, 9),
    followers: (m) => (m === 'camp' ? [] : [['sandpaw', 14]]),
    places: { snake: dogScent },
  },
  322: {
    goal: 'Warn Bluestar',
    target: () => at('camp', 15, 6),
    talk: { bluestar: dismissed },
  },
});

async function fearful() {
  await say('bluestar', 'Tigerclaw was my deputy for so long. I trusted him with my life. Who else is lying to me, Fireheart? Whitestorm? You?');
  const c = await choose(['Never. You can trust me, Bluestar.', 'The Clan is loyal. Let them show you.']);
  if (c === 0) { S.trust++; await say('bluestar', '...You. Perhaps only you.'); }
  else await say('bluestar', 'Loyal. Tigerclaw was loyal, too, they said.');
  await narr('Leaving her den, you decide to keep the Clan safe yourself. Sandstorm offers to come with you on patrol.');
  setStep(321);
}

async function dogScent() {
  if (S.step !== 321) return;
  await narr('Near Snakerocks, Sandstorm stops dead, wrinkling her nose. A sharp, rank smell, everywhere.');
  await say('sandpaw', 'Dog. More than one. And... look. Rabbit bones, scattered all the way up from the Twoleg path.');
  await narr('You don’t like it. Dogs don’t usually stay in the forest. Something is keeping them here.');
  learnLore('snake');
  setStep(322);
}

async function dismissed() {
  await say('bluestar', 'A dog? Dogs come and go. Twolegs walk them through the forest every greenleaf. It is nothing.');
  await narr('But she won’t look at you. And the sun keeps beating down, and the streams keep shrinking, and there is no rain.');
  setStep(330);
}

// ---------- Chapter 4 · Fire ----------
const FLEEING: [string, number][] = [['sandpaw', 14], ['whitestorm', 26], ['frostfur', 38], ['cinderpaw', 50]];
export const B4CH4 = (): StepTable => ({
  330: {
    chapter: 'B4 · 4 · Fire',
    goal: 'The forest is parched. Go to the river at Sunningrocks for water',
    target: () => at('forest', 53, 22),
    places: { sunning: smoke },
  },
  331: {
    goal: 'FIRE! Run back to camp!',
    target: () => at('camp', 15, 15),
    tense: true,
    fire: { forest: 'blaze', camp: 'smoke' },
    enter: { camp: evacuate },
  },
  332: {
    goal: 'Lead the Clan to the river at Sunningrocks',
    target: () => at('forest', 53, 22),
    tense: true,
    followers: (m) => (m === 'camp' || m === 'forest' ? FLEEING : []),
    fire: { forest: 'blaze', camp: 'blaze' },
    places: { sunning: atTheRiver },
  },
  333: {
    goal: 'Yellowfang is missing! Go back into the camp',
    target: () => at('camp', 24, 11),
    tense: true,
    fire: { forest: 'blaze', camp: 'ashes' },
    cats: [{ id: 'yellowfang', map: 'camp', p: [24, 11], when: () => !S.flags.yfGone }],
    enter: { camp: yellowfangLast },
    talk: { yellowfang: yellowfangLast },
  },
  334: {
    goal: 'Return to the Clan',
    target: () => at('forest', 53, 22),
    fire: { forest: 'smoke', camp: 'ashes' },
    places: { sunning: afterFire },
  },
});

async function smoke() {
  if (S.step !== 330) return;
  await narr('The river is low, its stones cracked and dry. As you drink, you notice a strange haze over the trees. Then you smell it.');
  await narr('Smoke. Thick, choking smoke, rolling toward the ravine, toward the camp. The forest is on fire!');
  setStep(331);
}

async function evacuate() {
  if (S.step !== 331) return;
  await narr('The camp is full of smoke. Kits are wailing in the nursery. Ash drifts down like snow.');
  await say('bluestar', '*dazed* StarClan has abandoned us. It is the end of ThunderClan...');
  await say('whitestorm', 'Fireheart! You’re deputy. Tell us what to do!');
  const c = await choose(['Everyone, to the river! Carry the kits!', 'Follow me! Stay together, and keep low!']);
  await narr(c === 0 ? 'The queens snatch up their kits. Warriors grab the elders by the scruff. You lead them out of the ravine.' : 'Cats fall in behind you, coughing, eyes streaming, and you lead them out of the ravine.');
  setStep(332);
}

async function atTheRiver() {
  if (S.step !== 332) return;
  await narr('You splash into the shallows. Behind you the forest roars orange. The Clan huddles in the water, coughing, counting.');
  await say('cinderpaw', 'Where’s Yellowfang? Fireheart, she went back for the elders. She hasn’t come out!');
  setStep(333);
}

async function yellowfangLast() {
  if (S.step !== 333 || S.flags.yfGone) return;
  pose('yellowfang', 'side');
  await narr('The flames have passed over the camp, leaving it black and smoking. In the scorched remains of the medicine den lies Yellowfang, her breathing slow and rough.');
  await say('yellowfang', 'Hmph. Took your time, didn’t you? ...The elders got out. That’s what matters.');
  await say('yellowfang', 'Tell Cinderpelt... she’s the best apprentice I ever had. And you, Fireheart. You were always... worth the trouble.');
  await narr('Her eyes close. Her breath stills. And Yellowfang, who came to ThunderClan a prisoner and stayed as its medicine cat, goes quietly to StarClan.');
  pose('yellowfang', null);
  scripted.delete('yellowfang');
  S.flags.yfGone = 1; store.emit();
  setStep(334);
}

async function afterFire() {
  if (S.step !== 334) return;
  delete S.flags.yfGone;
  await narr('You tell Cinderpelt. She doesn’t cry. She only presses her face into your shoulder for a long moment, then lifts her head.');
  await say('cinderpaw', 'Then I’m ThunderClan’s medicine cat now. I’ll be ready. She made sure of that.');
  await narr('Over the next moons, green shoots push up through the ash. The forest begins to heal. And it is time for a Gathering.');
  await gainXP(25);
  setStep(340);
}

// ---------- Chapter 5 · Tigerstar ----------
const GATHERING = [
  { id: 'tallstar', p: [35, 5] }, { id: 'crookedstar', p: [37, 5] }, { id: 'tigerclaw', p: [36, 4] }, { id: 'sc', p: [37, 7] },
] as const;
export const B4CH5 = (): StepTable => ({
  340: {
    chapter: 'B4 · 5 · Tigerstar',
    goal: 'Go to the Gathering at Fourtrees',
    target: () => at('forest', 36, 9),
    night: 0.3,
    followers: (m) => (m === 'camp' || m === 'forest' ? [['bluestar', 14], ['sandpaw', 28]] : []),
    cats: GATHERING.map(({ id, p }) => ({ id, map: 'forest' as const, p: [...p] as [number, number] })),
    places: { fourtrees: tigerstar },
  },
  341: {
    goal: 'Return to camp',
    target: () => at('camp', 15, 15),
    night: 0.3,
    enter: { camp: bookEnd },
  },
  342: { goal: '' },
});

async function tigerstar() {
  if (S.step !== 340) return;
  await narr('The Gathering hollow is crowded. But on the Great Rock, where ShadowClan’s leader should stand, there is a cat you know too well.');
  pose('tigerclaw', 'arch');
  await say('tigerclaw', 'ShadowClan was sick and leaderless. StarClan has given me nine lives, and a new name. I am Tigerstar, leader of ShadowClan.');
  pose('tigerclaw', null);
  await say('bluestar', '*whispering* No. No...');
  const c = await choose(['Step closer to Bluestar.', 'Meet Tigerstar’s eyes.']);
  if (c === 0) { S.trust++; await narr('You press against Bluestar’s shoulder. She is shaking.'); }
  else await narr('Tigerstar’s amber eyes find yours across the hollow. He doesn’t blink. Neither do you.');
  await say('tigerclaw', 'ShadowClan offers friendship to every Clan. Especially ThunderClan. We have so much... history.');
  setStep(341);
}

async function bookEnd() {
  await narr('Back in camp, Bluestar goes straight to her den without a word. You sit alone beneath the Highrock as the moon sets.');
  await narr('Tigerstar has a Clan now. Warriors who will follow him anywhere. And somewhere near Snakerocks, the dogs are still waiting.');
  setStep(342);
  store.set({ menu: 'end' });
}
