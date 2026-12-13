// Book 2, Fire and Ice. Chapter 1: new apprentices (steps 100–110). See steps.ts for what a step entry can say.
import { cam, eng } from '../../engine';
import { choose, learn, learnLore, narr, say, setStep } from '../../progress';
import { S } from '../../state';
import { wait } from '../../util';
import { npcList, scripted } from '../../world';
import { store } from '../../../ui/store';
import { pose } from '../scenes';
import { at, huntTarget, type StepTable } from '../steps';

const cinderFollows = (): [string, number][] => [['cinderpaw', 16]];

export const B2CH1 = (): StepTable => ({
  100: {
    chapter: 'B2 · 1 · New apprentices',
    goal: 'Clan meeting: talk to Bluestar',
    target: () => at('camp', 15, 6),
    // The two kits wait below the Highrock, sitting very straight.
    sit: { cinderpaw: [14, 7], brackenpaw: [16, 7] },
    talk: {
      bluestar: apprenticeCeremony,
      cinderpaw: () => say('cinderpaw', 'Bluestar’s about to say something important. I can tell. Her whiskers are doing the serious thing.'),
    },
  },
  101: {
    goal: 'Take Cinderpaw to Sandy Hollow',
    target: () => at('forest', 30, 34),
    followers: cinderFollows,
    places: { sandy: cinderTraining },
    talk: {
      bluestar: () => say('bluestar', 'Your apprentice is waiting, Fireheart.'),
      cinderpaw: () => say('cinderpaw', 'Sandy Hollow is this way, right? Or that way? Lead on, Fireheart!'),
    },
  },
  102: {
    goal: 'Show Cinderpaw how to hunt',
    target: huntTarget(30, 34),
    followers: cinderFollows,
    prey: (m) => (m === 'forest' ? 1 : 0),
    caught: cinderCatch,
    talk: {
      bluestar: () => say('bluestar', 'Your apprentice is waiting, Fireheart.'),
      cinderpaw: () => say('cinderpaw', 'I smell something! Is it a mouse? Is it a fox? It’s probably a mouse.'),
    },
  },
  103: {
    goal: 'Report to Bluestar',
    target: () => at('camp', 15, 6),
    talk: { bluestar: windclanMission },
  },
  110: {
    chapter: 'B2 · 2 · Bringing WindClan home',
    goal: 'To be continued: chapter 2 is on its way',
  },
});

/** From the book 1 end screen: dawn after the vigil. */
export async function book2() {
  store.set({ fading: true });
  await wait(480);
  delete S.flags.vigil; delete S.flags.ghost; scripted.clear(); eng.playerPose = 'stand';
  S.map = 'camp'; S.x = 15 * 16 + 8; S.y = 9 * 16 + 8;
  setStep(100);
  cam(true);
  store.set({ fading: false, menu: null });
  await wait(400);
  await narr('Book 2: Fire and Ice. Moons pass. Leaf-fall turns the forest gold, and Sandpaw and Dustpaw earn their warrior names: Sandstorm and Dustpelt.');
  await narr('Then one cold morning, Bluestar calls the Clan together. Two of Frostfur’s kits are old enough to begin their training.');
}

/** Cinderpaw trots over and stands nose to nose with you. */
async function noseTouch() {
  const c = npcList().find((n) => n.id === 'cinderpaw');
  if (!c) return;
  S.dir = c.x > S.x ? 1 : -1;
  const side = S.dir, to = { x: S.x + side * 13, y: S.y };
  const steps = 20;
  for (let i = 1; i <= steps; i++) {
    const k = i / steps;
    scripted.set('cinderpaw', { x: c.x + (to.x - c.x) * k, y: c.y + (to.y - c.y) * k, walking: i < steps, left: side > 0, pose: 'stand' });
    store.emit();
    await wait(40);
  }
}

async function apprenticeCeremony() {
  for (const n of npcList()) pose(n.id, 'sit');
  await say('bluestar', 'Cinderkit, Brackenkit, step forward. From this day until you earn your warrior names, you will be Cinderpaw and Brackenpaw.');
  await say('bluestar', 'Fireheart, you are ready for your first apprentice. You will mentor Cinderpaw. Teach her your courage and your quick wits.');
  learn('cinderpaw');
  await noseTouch();
  await narr('A small dark gray she-cat bounds over and touches her nose to yours, her blue eyes blazing with excitement.');
  await say('bluestar', 'Graystripe, you will mentor Brackenpaw.');
  learn('brackenpaw');
  pose('tigerclaw', 'arch');
  await narr('Tigerclaw’s tail lashes. He had wanted Brackenpaw for himself. He says nothing, but his amber eyes follow you.');
  pose('tigerclaw', null);
  await say('cinderpaw', 'Fireheart! Can we go out right now? Can I see the whole territory? Can I fight a fox?');
  const c = await choose(['Slow down! We’ll start at Sandy Hollow.', 'A fox? Let’s start with a mouse.']);
  await say('cinderpaw', c === 0 ? 'Sandy Hollow! That’s where the apprentices train, right? Race you!' : 'A mouse is a start. A big mouse, though.');
  scripted.clear();
  setStep(101);
}
async function cinderTraining() {
  await narr('The sandy hollow is soft and warm underpaw. Cinderpaw skids to a stop beside you, already crouching.');
  await say('cinderpaw', 'Show me a battle move! The best one!');
  const c = await choose(['First, the hunter’s crouch. Keep your tail still.', 'Let’s spar. Claws sheathed.']);
  if (c === 0) {
    await narr('You show her how to crouch low, weight on the haunches, tail tucked. She wobbles, then gets it.');
    await say('cinderpaw', 'My tail keeps twitching on its own! ...There. Like a stone. Am I a stone?');
  } else {
    await narr('She launches herself at you with a squeak and bowls into your legs. You roll, and she lands on your chest, triumphant.');
    await say('cinderpaw', 'I won! ...Did you let me win? You let me win.');
    S.friend++;
  }
  await say('me', 'Good. Now let’s see you hunt. Find a scent and follow it.');
  setStep(102);
}

async function cinderCatch(name: string) {
  await narr(`You crouch and creep, and Cinderpaw copies every paw-step. With one pounce, the ${name} is yours.`);
  await say('cinderpaw', 'You hardly made a sound! Next time I’ll catch one. Maybe two. Maybe a whole squirrel!');
  await narr('You let her carry the fresh-kill home. She holds her head high the whole way.');
  setStep(103);
}

async function windclanMission() {
  await say('bluestar', 'Fireheart. Cinderpaw tells me you’ve taught her well already. Good. I have a harder task for you.');
  await say('bluestar', 'Since Brokenstar drove WindClan from the moor, the forest has been out of balance. Without them, the prey runs wild and the other Clans grow bold.');
  learnLore('windclan');
  await say('bluestar', 'You and Graystripe will find WindClan and bring them home.');
  const c = await choose(['We’ll find them. Where do we start?', 'Why us?']);
  await say('bluestar', c === 0 ? 'Past the moor, toward Highstones. Follow your nose.' : 'Because you both have travelled further than any warrior here. And because I trust you.');
  if (c === 1) S.trust++;
  await narr('Chapter 1 complete! Chapter 2, Bringing WindClan home, is on its way.');
  setStep(110);
}
