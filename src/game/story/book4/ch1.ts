// Book 4, Rising Storm. Chapter 1: the new deputy (steps 300–303). You organise your first patrols, then visit
// your sister Princess at the garden fence, and she gives you her firstborn kit to raise as a Clan cat.
import { cam, eng } from '../../engine';
import { choose, gainXP, learn, narr, say, setStep } from '../../progress';
import { S } from '../../state';
import { wait } from '../../util';
import { scripted } from '../../world';
import { store } from '../../../ui/store';
import { at, type StepTable } from '../steps';

export async function book4() {
  store.set({ fading: true });
  await wait(480);
  scripted.clear(); eng.playerPose = 'stand';
  S.map = 'camp'; S.x = 15 * 16 + 8; S.y = 9 * 16 + 8;
  setStep(300);
  cam(true);
  store.set({ fading: false, menu: null });
  await wait(400);
  await narr('Book 4: Rising Storm. Greenleaf, and the sun beats down on the forest. Your first morning as deputy, and every cat in camp is looking at you.');
}

const PATROLS = ['whitestorm', 'sandpaw', 'dustpaw'] as const;
const done = () => PATROLS.filter((id) => S.flags[`pat_${id}`]).length;
const LINES: Record<string, [string, string]> = {
  whitestorm: ['Whitestorm, will you lead the dawn patrol?', 'Gladly, Fireheart. Bluestar chose well.'],
  sandpaw: ['Sandstorm, take a hunting patrol to Tallpines?', 'Ordering me around already? ...Fine. But only because you asked nicely.'],
  dustpaw: ['Dustpelt, check the ShadowClan border.', 'Hmph. Yes, deputy. Since you’re in charge now.'],
};
async function assign(id: string) {
  if (S.flags[`pat_${id}`]) return say(id, 'I’m on it already!');
  const [ask, reply] = LINES[id]!;
  await narr(ask);
  await say(id, reply);
  S.flags[`pat_${id}`] = 1;
  if (done() === PATROLS.length) {
    await narr('The patrols set out. Your first morning as deputy, and nothing has gone wrong. Yet.');
    await narr('You find yourself thinking of your sister Princess, who you haven’t seen in moons. Perhaps it’s time to visit the garden.');
    for (const p of PATROLS) delete S.flags[`pat_${p}`];
    setStep(301);
  }
}

export const B4CH1 = (): StepTable => ({
  300: {
    chapter: 'B4 · 1 · The new deputy',
    season: 'greenleaf',
    goal: () => `Send out the patrols: talk to Whitestorm, Sandstorm and Dustpelt (${done()}/3)`,
    target: () => at('camp', 20, 12),
    talk: Object.fromEntries(PATROLS.map((id) => [id, () => assign(id)])),
  },
  301: {
    goal: 'Visit Princess at the garden fence',
    target: () => at('garden', 12, 11),
    cats: [{ id: 'princess', map: 'garden', p: [11, 10] }, { id: 'cloudkit', map: 'garden', p: [10, 12] }],
    places: { fence: princess },
    talk: { princess },
  },
  302: {
    goal: 'Bring Cloudkit home to camp',
    target: () => at('camp', 20, 17),
    followers: () => [['cloudkit', 14]],
    enter: { camp: arrival },
  },
  303: {
    goal: 'Talk to Bluestar about Cloudkit',
    target: () => at('camp', 15, 6),
    talk: { bluestar: accepted },
  },
  310: {
    chapter: 'B4 · 2 · Cloudpaw',
    goal: 'To be continued: chapter 2 is on its way',
  },
});

async function princess() {
  if (S.step !== 301) return;
  learn('princess');
  await say('princess', 'Rusty! I mean... Fireheart. Oh, look at you! So strong. And you smell of trees.');
  await say('princess', 'I have kits now. This is my firstborn. I tell him stories about his brave uncle in the forest every night.');
  learn('cloudkit');
  await say('cloudkit', 'Are you REALLY a warrior? Do you fight foxes? Can I fight a fox?');
  await say('princess', 'Fireheart... would you take him? To be a Clan cat, like you. I think it’s what he was born for.');
  const c = await choose(['I’ll take him, and teach him everything.', 'Are you sure, Princess? It’s a hard life.']);
  if (c === 1) await say('princess', 'I’m sure. He’s too wild for a garden. He belongs with you.');
  await narr('Princess licks Cloudkit’s ears one last time. Then he squeezes through the fence after you, tail high.');
  setStep(302);
}

async function arrival() {
  if (S.step !== 302) return;
  await say('longtail', 'Another kittypet? Is ThunderClan a Twoleg nest now?');
  await say('cloudkit', 'I’m not a kittypet! ...What’s a kittypet?');
  await narr('Frostfur sniffs the little white tom, then sighs and makes room in the nursery. “He’ll need feeding. Kittypet or not.”');
  setStep(303);
}

async function accepted() {
  await say('bluestar', 'Kin of yours is welcome here, Fireheart. Every cat who chooses the Clan is a Clan cat. You of all cats know that.');
  await say('bluestar', 'When he is six moons old, he will be your apprentice. Teach him well.');
  await gainXP(10);
  await narr('Moons pass. Cloudkit grows: fluffy, fast, and full of opinions. Then his apprentice ceremony comes.');
  setStep(310);
}
