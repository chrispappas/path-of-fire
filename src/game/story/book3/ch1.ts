// Book 3, Forest of Secrets. Chapter 1: Silverstream (steps 200–203). Newleaf floods; ThunderClan helps RiverClan;
// Silverstream's kits are born at the stepping stones. Her death is written gently, like Spottedleaf's in book 1.
import { choose, gainXP, learnLore, narr, say, setStep } from '../../progress';
import { S } from '../../state';
import { eng, cam } from '../../engine';
import { scripted } from '../../world';
import { wait } from '../../util';
import { store } from '../../../ui/store';
import { pose } from '../scenes';
import { at, type StepTable } from '../steps';

export async function book3() {
  store.set({ fading: true });
  await wait(480);
  scripted.clear(); eng.playerPose = 'stand';
  S.map = 'camp'; S.x = 15 * 16 + 8; S.y = 9 * 16 + 8;
  setStep(200);
  cam(true);
  store.set({ fading: false, menu: null });
  await wait(400);
  await narr('Book 3: Forest of Secrets. Newleaf rains swell the river until it roars. And Graystripe keeps slipping out of camp, every single night.');
}

export const B3CH1 = (): StepTable => ({
  200: {
    chapter: 'B3 · 1 · Silverstream',
    season: 'newleaf',
    goal: 'Talk to Graystripe',
    target: () => at('camp', 12, 14),
    talk: { graypaw: secret },
  },
  201: {
    goal: 'The river has flooded! Hurry to Sunningrocks',
    target: () => at('forest', 53, 22),
    tense: true,
    followers: (m) => (m === 'camp' ? [] : [['graypaw', 14]]),
    places: { sunning: flood },
  },
  202: {
    goal: 'Report to Bluestar',
    target: () => at('camp', 15, 6),
    talk: { bluestar: report },
  },
  203: {
    goal: 'Graystripe needs you at the stepping stones!',
    target: () => at('forest', 56, 25),
    tense: true,
    away: ['graypaw'],
    cats: [
      { id: 'graypaw', map: 'forest', p: [56, 26] },
      { id: 'silverstream', map: 'forest', p: [57, 26] },
    ],
    places: { sunning: kits },
    talk: { graypaw: kits, silverstream: kits },
  },
  210: {
    chapter: 'B3 · 2 · Graystripe’s choice',
    goal: 'To be continued: chapter 2 is on its way',
  },
});

async function secret() {
  await say('graypaw', 'Fireheart... I have to tell somebody or I’ll burst. Silverstream is expecting kits. My kits.');
  const c = await choose(['Graystripe! That’s... wonderful. And terrifying.', 'What will you do when the Clans find out?']);
  await say('graypaw', c === 0 ? 'Terrifying. Mostly terrifying. But wonderful too.' : 'I don’t know. I just don’t know.');
  await narr('Then Whitestorm bursts into camp, soaked to the skin. The river has broken its banks. RiverClan’s camp is under water.');
  await say('bluestar', 'Fireheart, Graystripe, go and see. RiverClan are our rivals, but no cat should drown.');
  setStep(201);
}

async function flood() {
  if (S.step !== 201) return;
  learnLore('riverclan');
  await narr('The river is a brown, roaring torrent, far over the stepping stones. Branches and whole bushes tumble past.');
  await narr('On a floating tangle of twigs, two tiny RiverClan kits are crying, spinning toward the rapids!');
  const c = await choose(['Wade in and grab the tangle!', 'Run ahead to where it snags on the bank!']);
  await narr(c === 0
    ? 'The cold steals your breath, but your teeth close on the twigs and you haul them in. Graystripe grabs your scruff and drags you all out.'
    : 'The tangle catches on a root, just as you guessed. You and Graystripe scoop a kit each, out of the water and onto the grass.');
  await narr('A RiverClan queen comes splashing along the bank, wailing. When she sees her kits safe she can only stare at you, two ThunderClan cats, soaked and shivering.');
  await say('silverstream', '*from across the water* Thank you! RiverClan won’t forget this. I won’t forget it.');
  await gainXP(20);
  setStep(202);
}

async function report() {
  await say('bluestar', 'You saved RiverClan kits? Then you did a good thing today, whatever any other cat says.');
  await narr('A half-moon passes. The water goes down, and the forest dries out in the newleaf sun.');
  await narr('Then one evening Graystripe skids into camp, wild-eyed. “Fireheart! It’s Silverstream! The kits are coming and something’s wrong. Please!”');
  S.flags.kits = 1;
  setStep(203);
}

async function kits() {
  if (S.step !== 203) return;
  pose('silverstream', 'side');
  await narr('Silverstream lies on the bank by the stepping stones, too weak to cross home. Graystripe curls around her.');
  await narr('Cinderpaw comes running with herbs in her jaws, Yellowfang limping behind. They work quietly, while the moon rises.');
  await narr('Two kits are born: a tiny gray tom and a silvery she-kit, mewling and alive.');
  await say('silverstream', '*softly* They’re beautiful, Graystripe. Look after them. ...I’ll be watching, with StarClan.');
  await narr('Silverstream closes her eyes. Her breathing slows, and grows quiet, and stops. Graystripe presses his nose to her fur and does not move for a long time.');
  pose('silverstream', null);
  scripted.delete('silverstream');
  S.flags.ssGone = 1; store.emit();
  await wait(600);
  const c = await choose(['Sit close beside Graystripe.', 'Gently pick up one of the kits.']);
  if (c === 0) { S.friend++; await narr('You press against your friend’s shoulder. He leans into you, and you sit together until the stars come out.'); }
  else await narr('The little she-kit squirms against your chest, warm and alive. Graystripe watches you with the saddest smile you’ve ever seen.');
  await say('graypaw', 'They’re all I’ve got left of her, Fireheart. I’m taking them home. Our home.');
  await narr('Chapter 1 complete! Chapter 2, Graystripe’s Choice, is on its way.');
  setStep(210);
}
