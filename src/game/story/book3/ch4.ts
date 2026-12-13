// Book 3, Forest of Secrets. Chapter 4: Mothermouth (steps 230–232). You go with Bluestar to Highstones, through the
// dark tunnel of Mothermouth, to the Moonstone, where she shares tongues with StarClan and wakes afraid.
import { choose, gainXP, learnLore, narr, say, setStep } from '../../progress';
import { S } from '../../state';
import { scripted } from '../../world';
import { store } from '../../../ui/store';
import { pose } from '../scenes';
import { at, type StepTable } from '../steps';

export const B3CH4 = (): StepTable => ({
  230: {
    chapter: 'B3 · 4 · Mothermouth',
    goal: 'Talk to Bluestar',
    target: () => at('camp', 15, 6),
    talk: { bluestar: journey },
  },
  231: {
    goal: 'Travel north over the moor to Highstones, and find the Moonstone',
    target: () => at('highstones', 12, 7),
    night: (): number => (S.map === 'highstones' ? 0.3 : 0.15),
    followers: (m) => (m === 'camp' ? [] : [['bluestar', 14]]),
    enter: { highstones: mothermouth },
    places: { moonstone: moonstone },
  },
  232: {
    goal: 'Return to camp',
    target: () => at('camp', 15, 15),
    followers: (m) => (m === 'camp' ? [] : [['bluestar', 14]]),
    enter: { camp: home },
  },
});

async function journey() {
  await say('bluestar', 'I must go to Highstones and share tongues with StarClan at the Moonstone. I need to know if they still walk with me.');
  await say('bluestar', 'You will come with me, Fireheart. Not Tigerclaw. You.');
  const c = await choose(['I’d be honoured.', 'Is something wrong, Bluestar?']);
  if (c === 1) await say('bluestar', 'Perhaps. That is what I hope to learn.');
  learnLore('starclan');
  setStep(231);
}

async function mothermouth() {
  if (S.flags.mothermouth) return;
  S.flags.mothermouth = 1;
  await narr('Mothermouth: a black opening in the hillside. Inside, the dark is so deep you can only follow Bluestar’s scent, and the chill of stone under your paws.');
}

async function moonstone() {
  if (S.step !== 231) return;
  await narr('The tunnel opens into a cave. Moonlight pours through a hole in the roof, and the Moonstone blazes, so bright you have to squint.');
  scripted.set('bluestar', { x: S.x - 4, y: S.y - 22, walking: false, left: false, pose: 'side' }); store.emit();
  await narr('Bluestar lies down and touches her nose to the stone. Her eyes close. You sit and keep watch while the moon crosses the hole above.');
  await narr('Once, in the silence, you smell herbs, and think you hear a soft voice: “Be strong, Fireheart. The fire is needed now.”');
  await narr('At last Bluestar wakes with a gasp, her fur on end.');
  pose('bluestar', 'sit');
  await say('bluestar', 'StarClan showed me a storm of claws, and a tiger in the shadows. Danger in my own camp, Fireheart. Close. Very close.');
  const c = await choose(['Ravenpaw warned us. Tigerclaw...', 'I’ll stay beside you, whatever comes.']);
  if (c === 0) await say('bluestar', '...I heard you before. I did not want to hear. Say no more of it until we are home.');
  else { S.trust++; await say('bluestar', 'I know you will. That is why I brought you.'); }
  pose('bluestar', null); scripted.delete('bluestar'); store.emit();
  await gainXP(15);
  setStep(232);
}

async function home() {
  await narr('You reach camp at dawn, footsore and cold. Tigerclaw is waiting by the Highrock. “Was StarClan kind, Bluestar?” he asks, too smoothly.');
  delete S.flags.mothermouth;
  setStep(240);
}
