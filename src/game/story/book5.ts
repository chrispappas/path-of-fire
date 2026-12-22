// Book 5, A Dangerous Path (steps 400–435). Cloudpaw comes home; Brindleface is killed by the dog pack Tigerstar is
// luring to ThunderClan; Bluestar almost starts a war; and at the gorge, Bluestar gives her last life to save her Clan.
// The deaths are written gently, like Spottedleaf's in book 1.
import { cam, eng } from '../engine';
import { choose, gainXP, learn, narr, say, setStep } from '../progress';
import { S } from '../state';
import { wait } from '../util';
import { scripted, world, type Dog } from '../world';
import { store } from '../../ui/store';
import { pose } from './scenes';
import { at, type StepTable } from './steps';

export async function book5() {
  store.set({ fading: true });
  await wait(480);
  scripted.clear(); eng.playerPose = 'stand';
  S.map = 'camp'; S.x = 15 * 16 + 8; S.y = 9 * 16 + 8;
  setStep(400);
  cam(true);
  store.set({ fading: false, menu: null });
  await wait(400);
  await narr('Book 5: A Dangerous Path. Newleaf comes again. Tigerstar rules ShadowClan, Bluestar hardly leaves her den, and you still think about a fluffy white apprentice.');
}

const tp = (x: number, y: number): [number, number] => [x * 16 + 8, y * 16 + 8];
const sandstorm = (m: string): [string, number][] => (m === 'camp' ? [] : [['sandpaw', 14]]);

export const BOOK5 = (): StepTable => ({
  // ---------- Chapter 1 · Cloudpaw comes home ----------
  400: {
    chapter: 'B5 · 1 · Cloudpaw comes home',
    season: 'newleaf',
    goal: 'Talk to Sandstorm',
    target: () => at('camp', 16, 15),
    talk: { sandpaw: search },
  },
  401: {
    goal: 'Search the Twoleg gardens for Cloudpaw',
    target: () => at('garden', 24, 11),
    followers: sandstorm,
    cats: [{ id: 'cloudkit', map: 'garden', p: [25, 10] }],
    talk: { cloudkit: found },
  },
  402: {
    goal: 'Bring Cloudpaw home',
    target: () => at('camp', 15, 15),
    followers: (m) => (m === 'camp' ? [] : [['sandpaw', 14], ['cloudkit', 28]]),
    enter: { camp: home },
  },
  // ---------- Chapter 2 · Brindleface ----------
  410: {
    chapter: 'B5 · 2 · Brindleface',
    goal: 'Brindleface went hunting alone and hasn’t come back. Search near Snakerocks',
    target: () => at('forest', 14, 9),
    tense: true,
    cats: [{ id: 'brindleface', map: 'forest', p: [14, 11] }],
    places: { snake: brindleface },
    talk: { brindleface },
  },
  411: {
    goal: 'Follow the trail of rabbits',
    target: () => at('forest', 24, 16),
    followers: (m) => (m === 'forest' ? [['sandpaw', 14]] : []),
    tense: true,
  },
  412: {
    goal: 'Tell Bluestar about the pack',
    target: () => at('camp', 15, 6),
    talk: { bluestar: packWarning },
  },
  // ---------- Chapter 3 · Bluestar's war ----------
  420: {
    chapter: 'B5 · 3 · Bluestar’s war',
    goal: 'Bluestar is leading the Clan to attack WindClan! Follow her to Fourtrees',
    target: () => at('forest', 36, 9),
    tense: true,
    followers: (m) => (m === 'camp' || m === 'forest' ? [['bluestar', 14], ['whitestorm', 28], ['sandpaw', 42]] : []),
    cats: [{ id: 'tallstar', map: 'forest', p: [36, 4] }, { id: 'onewhisker', map: 'forest', p: [35, 3] }, { id: 'deadfoot', map: 'forest', p: [37, 3] }],
    places: { fourtrees: standoff },
  },
  421: {
    goal: 'Return to camp',
    target: () => at('camp', 15, 15),
    enter: { camp: afterStandoff },
  },
  // ---------- Chapter 4 · The pack ----------
  430: {
    chapter: 'B5 · 4 · The pack',
    goal: 'Talk to Bluestar about the plan',
    target: () => at('camp', 15, 6),
    talk: { bluestar: plan },
  },
  431: {
    goal: 'Go to Snakerocks and lure the pack away',
    target: () => at('forest', 14, 9),
    tense: true,
    places: { snake: theChase },
  },
  432: {
    goal: 'Run! Lead the dogs to the gorge!',
    target: () => at('forest', 55, 6),
    tense: true,
    cats: [{ id: 'bluestar', map: 'forest', p: [52, 3], when: () => !!S.flags.bsLeap }], // only once she leaps out
  },
  433: {
    goal: 'Go to Bluestar',
    target: () => at('forest', 54, 8),
    cats: [
      { id: 'bluestar', map: 'forest', p: [54, 8] },
      { id: 'mistyfoot', map: 'forest', p: [53, 7] },
      { id: 'stonefur', map: 'forest', p: [53, 9] },
    ],
    talk: { bluestar: farewell, mistyfoot: farewell, stonefur: farewell },
  },
  434: {
    goal: 'Go home to your Clan',
    target: () => at('camp', 15, 15),
    enter: { camp: bookEnd },
  },
  435: { goal: '' },
});

async function search() {
  await say('sandpaw', 'You’re thinking about Cloudpaw again. Don’t deny it, your tail does that thing.');
  await say('sandpaw', 'So let’s go and look. Properly. I’ll come with you. I’ve never smelled a Twoleg garden up close.');
  setStep(401);
}

async function found() {
  learn('cloudkit');
  await narr('In a garden beyond your old one, a fat white cat is sunning himself on a fence. Then he sees you, and almost falls off.');
  await say('cloudkit', 'FIREHEART! You came! The Twolegs were nice, and the food was nice, but it was SO boring. And they wouldn’t let me out!');
  const c = await choose(['Do you want to come home?', 'Have you learned your lesson about Twoleg food?']);
  if (c === 1) await say('cloudkit', 'Yes! Yes. Mostly. ...Can we go now?');
  else await say('cloudkit', 'More than anything. I’m a ThunderClan cat. I know that now.');
  setStep(402);
}

async function home() {
  if (S.step !== 402) return;
  await narr('Cloudpaw trots into camp as if he never left. Brindleface, who nursed him as a kit, purrs so hard she shakes.');
  await say('longtail', 'The kittypet’s kittypet is back. Wonderful.');
  await say('cloudkit', 'Missed you too, Longtail!');
  await gainXP(10);
  setStep(410);
}

async function brindleface() {
  if (S.step !== 410) return;
  pose('brindleface', 'side');
  await narr('You find her in a clearing near Snakerocks, lying very still. Something with big teeth found her before you did.');
  await narr('She is gone. You touch your nose to her cold fur and close your eyes. Sandstorm comes up beside you, her fur bristling.');
  await say('sandpaw', 'Fireheart, look. A dead rabbit. And another, further on. Someone laid them in a line, from Snakerocks... toward our camp.');
  await narr('Pack, pack. Kill, kill. The words come into your head from nowhere, and your blood runs cold.');
  pose('brindleface', null);
  setStep(411);
  await followTrail();
}

async function followTrail() {
  await narr('You follow the rabbits. They stop not far from the ravine. Whoever laid them wanted the dogs to come here: to ThunderClan.');
  await say('sandpaw', 'Only one cat hates us enough to do this.');
  setStep(412);
}

async function packWarning() {
  await say('bluestar', 'Dogs? Rabbits laid in a line? ...No. It is WindClan. WindClan has been stealing our prey. I know it.');
  const c = await choose(['It’s Tigerstar, Bluestar, not WindClan!', 'Please, let’s guard the camp first.']);
  if (c === 0) await say('bluestar', 'Tigerstar is gone. I will not hear his name in my den!');
  else await say('bluestar', 'Guard it? We will do better than guard it. We will make WindClan pay.');
  await narr('Before you can stop her, Bluestar is calling the Clan to battle.');
  setStep(420);
}

async function standoff() {
  if (S.step !== 420) return;
  await narr('At Fourtrees, WindClan is waiting. Tallstar stands on the Great Rock, his warriors behind him, claws out.');
  await say('bluestar', 'Prey-stealers! You have hunted in our forest for the last time!');
  const c = await choose(['Step between the two Clans.', 'Yowl for both leaders to stop!']);
  await narr(c === 0 ? 'You walk out into the open, between the two lines of warriors, and sit down. Every cat stares at you.' : 'Your yowl rings through the hollow. Every cat freezes.');
  await say('tallstar', 'Fireheart. The cat who brought us home. If you say WindClan has not stolen from you, I will believe you.');
  await narr('You tell them both about the dogs, and the rabbits. Slowly, slowly, Bluestar’s fur lies flat.');
  await say('bluestar', '*quietly* ...Go home, Tallstar. There will be no battle today.');
  S.trust++;
  setStep(421);
}

async function afterStandoff() {
  await narr('That night, the dogs come close enough to hear. Howling, out past Snakerocks. Waiting for something. Waiting for you.');
  setStep(430);
}

async function plan() {
  await say('bluestar', 'You were right, Fireheart. About WindClan, about Tigerstar. About everything.');
  await narr('Your plan: the Clan hides in the trees. A line of the fastest warriors waits along the path. And you lure the pack away, toward the gorge where the river runs fast and deep.');
  await say('bluestar', 'It is the bravest thing a cat could do. ...StarClan go with you.');
  setStep(431);
}

/** Sprint along these tiles at a steady speed, with the pack following your exact path a few steps behind. */
async function sprint(pts: [number, number][], speed = 150) {
  const hist: [number, number][] = [];
  const LAG = [22, 36, 48];
  eng.scriptWalk = true;
  for (const [tx, ty] of pts) {
    const [x1, y1] = tp(tx, ty), x0 = S.x, y0 = S.y, ms = (Math.hypot(x1 - x0, y1 - y0) / speed) * 1000;
    if (x1 !== x0) S.dir = x1 > x0 ? 1 : -1;
    for (let t = 0; t <= ms; t += 16) {
      const k = ms ? Math.min(1, t / ms) : 1;
      S.x = x0 + (x1 - x0) * k; S.y = y0 + (y1 - y0) * k; eng.anim += 0.016;
      hist.push([S.x, S.y]);
      world.dogs.forEach((d, i) => {
        const at = hist[Math.max(0, hist.length - LAG[i]!)]!;
        d.left = at[0] < d.x; d.x = at[0]; d.y = at[1]; d.running = true;
      });
      store.emit();
      await wait(16);
    }
  }
  eng.scriptWalk = false;
  for (const d of world.dogs) d.running = false;
}

/** Slide a dog to a point (pixels). */
async function dogTo(d: Dog, x: number, y: number, ms: number) {
  const x0 = d.x, y0 = d.y;
  d.left = x < x0; d.running = true;
  for (let t = 0; t <= ms; t += 16) { const k = Math.min(1, t / ms); d.x = x0 + (x - x0) * k; d.y = y0 + (y - y0) * k; store.emit(); await wait(16); }
  d.running = false;
}

async function theChase() {
  if (S.step !== 431) return;
  // The pack, lurking among the rocks.
  const [sx, sy] = [S.x, S.y];
  world.dogs.splice(0, world.dogs.length,
    { x: sx - 34, y: sy + 30, left: false, running: false, lead: true }, { x: sx + 4, y: sy + 46, left: true, running: false }, { x: sx - 58, y: sy + 12, left: false, running: false });
  store.emit();
  await narr('You creep out among the rocks. The stench is everywhere. Then huge shapes rise out of the shadows, teeth bared. The pack, and its leader at the front.');
  await narr('You turn and RUN.');
  setStep(432);
  await sprint([[15, 8], [18, 11], [24, 16], [27, 24], [32, 25]]);
  await narr('Howling behind you, close, closer. Past the camp, along the path: at every bend a Clanmate leaps out and takes the chase for a few heartbeats while you catch your breath.');
  await sprint([[40, 24], [48, 22], [54, 22], [53, 16], [54, 10], [55, 6]]);
  await narr('The gorge. White water roars far below. The pack leader is right behind you, and you are at the edge, with nowhere left to run.');
  // Bluestar bursts out of the bracken and hurls herself at the dog; both go over the edge.
  const lead = world.dogs[0]!;
  S.flags.bsLeap = 1;
  const [bx, by] = tp(52, 3);
  // Slowed down, so you can see what happens: she crouches, springs, and hits the dog.
  scripted.set('bluestar', { x: bx, y: by, walking: false, left: false, pose: 'arch' }); store.emit(); await wait(600);
  for (let t = 0; t <= 1100; t += 16) {
    const k = 1 - (1 - t / 1100) ** 2;
    scripted.set('bluestar', { x: bx + (lead.x - 6 - bx) * k, y: by + (lead.y - by) * k, walking: true, left: false });
    store.emit(); await wait(16);
  }
  await narr('A blue-gray shape bursts from the bracken and slams into the dog. Bluestar!');
  const [gx, gy] = tp(59, lead.y / 16 - 0.5);
  await wait(400);
  const fall = dogTo(lead, gx, gy, 1500);
  for (let t = 0; t <= 1500; t += 16) {
    const k = t / 1500;
    scripted.set('bluestar', { x: lead.x - 8, y: lead.y + 2, walking: false, left: false, pose: 'arch' });
    store.emit(); await wait(16); if (k >= 1) break;
  }
  await fall;
  world.dogs.splice(0, 1); scripted.delete('bluestar'); delete S.flags.bsLeap; store.emit();
  await narr('The dog topples over the edge, and Bluestar, locked to it, goes over too, down into the white water.');
  // The rest of the pack, leaderless, turns tail.
  await Promise.all(world.dogs.map((d, i) => dogTo(d, d.x - 220, d.y + 40 * (i ? 1 : -1), 900)));
  world.dogs.splice(0, world.dogs.length); store.emit();
  await narr('Without their leader, the rest of the pack flees. Downstream, two RiverClan cats leap into the river: Mistyfoot and Stonefur. Together they drag Bluestar out onto the rocks.');
  learn('mistyfoot'); learn('stonefur');
  setStep(433);
}

async function farewell() {
  if (S.step !== 433) return;
  pose('bluestar', 'side');
  await say('bluestar', '*weakly* Mistyfoot. Stonefur. My kits. I gave you away to save you, so long ago. I am so proud of you both.');
  await say('mistyfoot', 'We know, Bluestar. We forgive you. Rest now.');
  await say('bluestar', 'Fireheart. The prophecy... fire will save the Clan. It was you, all along. You will be a great leader.');
  await narr('Bluestar closes her eyes, and her last breath leaves her softly, like a leaf settling on still water. Far above, a new star shines.');
  const c = await choose(['I’ll lead them well, Bluestar. I promise.', 'Touch your nose to hers, one last time.']);
  if (c === 1) await narr('Her fur is cold and wet with river water, and still smells of home.');
  else await narr('You don’t know if she hears you. But you will keep that promise.');
  pose('bluestar', null);
  await gainXP(40);
  setStep(434);
}

async function bookEnd() {
  if (S.step !== 434) return;
  await narr('ThunderClan sits vigil for Bluestar through the night. In the morning, every cat looks to you.');
  await say('whitestorm', 'You are leader now, Fireheart. Or you will be, once you have been to the Moonstone. We will follow you.');
  setStep(435);
  store.set({ menu: 'end' });
}
