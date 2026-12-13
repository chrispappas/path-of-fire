// Book 2, Fire and Ice. Chapter 4: leaf-bare (steps 130–134). Hunger in camp, then your first Gathering as a warrior,
// where RiverClan smells ThunderClan on its land and Tigerclaw whispers with ShadowClan. See steps.ts for the step fields.
import { choose, gainXP, learn, learnLore, narr, say, setStep } from '../../progress';
import { S } from '../../state';
import { syncPrey } from '../../world';
import { store } from '../../../ui/store';
import { pose } from '../scenes';
import { at, huntTarget, type StepTable } from '../steps';

const caught = () => Number(S.flags.lbPrey ?? 0);
/** The Gathering at Fourtrees: who stands where around the great rock. */
const GATHERING = [
  { id: 'bluestar', p: [34, 5] }, { id: 'tallstar', p: [38, 5] }, { id: 'crookedstar', p: [33, 7] },
  { id: 'silverstream', p: [33, 9] }, { id: 'onewhisker', p: [39, 7] }, { id: 'tigerclaw', p: [39, 9] }, { id: 'sc', p: [40, 9] },
] as const;

export const B2CH4 = (): StepTable => ({
  130: {
    chapter: 'B2 · 4 · Leaf-bare',
    goal: () => `The Clan is hungry. Hunt in the snow (${caught()}/3)`,
    target: huntTarget(30, 30),
    prey: (m) => (m === 'forest' ? Math.max(0, 3 - caught()) : 0),
    caught: async (name) => {
      S.flags.lbPrey = caught() + 1;
      await narr(caught() < 3 ? `A thin ${name}, but it’s food. (${caught()}/3)` : `A ${name}. Three pieces. It will have to do. Take them to the nursery first.`);
      if (caught() >= 3) setStep(131);
      syncPrey(); store.emit();
    },
    talk: { cinderpaw: () => say('cinderpaw', 'My belly is growling so loud the prey can hear it coming. That’s my excuse, anyway.') },
  },
  131: {
    goal: 'Take the fresh-kill to the nursery',
    target: () => at('camp', 20, 17),
    talk: { frostfur: feedNursery },
  },
  132: {
    goal: 'Talk to Bluestar about the Gathering',
    target: () => at('camp', 15, 6),
    talk: { bluestar: gatheringChosen },
  },
  133: {
    goal: 'Go to the Gathering at Fourtrees',
    target: () => at('forest', 36, 9),
    night: 0.3,
    followers: (m) => (m === 'camp' || m === 'forest' ? [['graypaw', 14], ['cinderpaw', 28]] : []),
    cats: GATHERING.map(({ id, p }) => ({ id, map: 'forest' as const, p: [...p] as [number, number] })),
    places: { fourtrees: gathering },
  },
  134: {
    goal: 'Return to camp',
    target: () => at('camp', 15, 15),
    night: 0.3,
    enter: { camp: afterGathering },
  },
  140: {
    chapter: 'B2 · 5 · The attack on WindClan',
    goal: 'To be continued: chapter 5 is on its way',
  },
});

async function feedNursery() {
  await narr('You lay the fresh-kill in front of the nursery. Frostfur noses it toward her kits before she takes a single bite herself.');
  await say('frostfur', 'Thank you, Fireheart. The kits have been crying since dawn. Leaf-bare is hardest on the little ones.');
  await gainXP(10);
  await say('cinderpaw', 'Fireheart! Is it true there’s a Gathering tonight? Can I come? I’ll be so quiet. Quieter than a mouse. Quieter than a dead mouse.');
  await narr('Bluestar is watching from the Highrock. She beckons you over.');
  setStep(132);
}

async function gatheringChosen() {
  learnLore('gathering');
  await say('bluestar', 'Tonight is the full moon. You will come to the Gathering, Fireheart, with Graystripe. And bring your apprentice. It is time she saw the other Clans.');
  await say('bluestar', 'Watch and listen. In leaf-bare, hungry Clans say things they would not say in greenleaf.');
  await say('cinderpaw', 'Really? Really really? I’m going to see RiverClan! And WindClan! And... is ShadowClan scary? They’re probably scary.');
  setStep(133);
}

async function gathering() {
  if (S.step !== 133) return;
  await narr('Moonlight floods the hollow at Fourtrees. Cats from all four Clans mill between the great oaks, fur fluffed against the cold. Under the full moon, there is a truce.');
  learn('crookedstar');
  pose('crookedstar', 'arch');
  await say('crookedstar', 'RiverClan has smelled ThunderClan on our side of the river. More than once. Bluestar, does ThunderClan think it owns the river now?');
  pose('crookedstar', null);
  await say('bluestar', 'ThunderClan keeps to its borders, Crookedstar. If you have proof, bring it.');
  await narr('Beside you, Graystripe has gone very still. Across the hollow, a silver tabby is looking anywhere but at him.');
  const c = await choose(['Nudge Graystripe to stay calm.', 'Keep your eyes on Crookedstar.']);
  if (c === 0) { S.friend++; await say('graypaw', '*whispering* I know, I know. Thanks.'); }
  else await narr('Crookedstar’s eyes sweep the ThunderClan cats, and pass over Graystripe without stopping. This time.');
  await say('tallstar', 'Let me speak. WindClan was starving and homeless, and ThunderClan brought us home. Whatever else is said tonight, WindClan will not forget that.');
  await say('onewhisker', '*whispering* Told you we’d remember. Hi, Fireheart!');
  await narr('As the cats break up, you glimpse Tigerclaw at the edge of the hollow, head close to a ShadowClan warrior. They fall silent when they see you.');
  const d = await choose(['Ask Tigerclaw what that was about.', 'Pretend you saw nothing.']);
  if (d === 0) await say('tigerclaw', 'Gathering news, warrior. That’s what Gatherings are for. Go home.');
  else { S.flags.sawTiger = 1; await narr('You turn away, but you remember the ShadowClan cat’s face.'); }
  await say('cinderpaw', 'That was AMAZING. Did you see Tallstar’s tail? It’s SO long. When I’m a warrior I’m going to speak at Gatherings too.');
  setStep(134);
}

async function afterGathering() {
  await narr('Back in camp, Cinderpaw tells the whole nursery about the Gathering, twice, with actions. Graystripe slips off to his nest without a word.');
  await narr('Over the next half-moon, the snow deepens. WindClan’s scent fades from Fourtrees. Then, one grey morning, a WindClan cat comes running down from the moor.');
  learnLore('windclan');
  setStep(140);
}
