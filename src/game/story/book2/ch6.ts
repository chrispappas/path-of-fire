// Book 2, Fire and Ice. Chapter 6: Tigerclaw's plot (steps 150–154). A trap on the Thunderpath meant for Bluestar
// catches Cinderpaw instead. She is hurt (written gently) and becomes Yellowfang's apprentice. Book 2 ends.
import { choose, gainXP, narr, say, setStep } from '../../progress';
import { S } from '../../state';
import { store } from '../../../ui/store';
import { pose } from '../scenes';
import { at, type StepTable } from '../steps';

export const B2CH6 = (): StepTable => ({
  150: {
    chapter: 'B2 · 6 · Tigerclaw’s plot',
    goal: 'Talk to Bluestar',
    target: () => at('camp', 15, 6),
    talk: { bluestar: errand },
  },
  151: {
    goal: 'Cinderpaw is gone! Hurry to the Thunderpath',
    target: () => at('forest', 20, 42),
    tense: true,
    cats: [{ id: 'cinderpaw', map: 'forest', p: [21, 42] }],
    places: { shadowborder: onTheThunderpath },
    talk: { cinderpaw: onTheThunderpath },
  },
  152: {
    goal: 'Visit Cinderpaw in the medicine den',
    target: () => at('camp', 23, 12),
    cats: [{ id: 'cinderpaw', map: 'camp', p: [23, 12] }],
    talk: { cinderpaw: healing, yellowfang: healing },
  },
  153: {
    goal: 'Gather beneath the Highrock',
    target: () => at('camp', 15, 6),
    cats: [{ id: 'cinderpaw', map: 'camp', p: [16, 9] }],
    talk: { bluestar: medicineCat },
  },
  154: { goal: '' },
});

async function errand() {
  await say('bluestar', 'Tigerclaw says a ShadowClan cat wants to speak with me in secret, by the Thunderpath at Snakerocks. I will go at sunhigh.');
  await say('tigerclaw', 'Alone is best, Bluestar. ShadowClan is skittish.');
  await say('cinderpaw', '*whispering* Fireheart! Can I go too? I could check the way is safe for Bluestar! I’m fast!');
  const c = await choose(['No. Stay in camp, Cinderpaw.', 'Not this time. Practice your hunting crouch.']);
  await say('cinderpaw', c === 0 ? 'Fine. FINE.' : 'Hmph. My crouch is perfect.');
  await narr('When sunhigh comes, Bluestar is called away by a sick elder. And Cinderpaw’s nest is empty.');
  setStep(151);
}

async function onTheThunderpath() {
  if (S.step !== 151) return;
  pose('cinderpaw', 'side');
  await narr('You smell the Thunderpath before you see it: burnt stone and fumes. At its edge, a small gray shape lies very still.');
  await say('cinderpaw', '*faintly* Fireheart... I wanted to help Bluestar. There was a monster... my leg...');
  await narr('Something was left here for Bluestar to find: a trap. Cinderpaw walked into it in her place.');
  await say('cinderpaw', 'Am I... going to be a warrior still?');
  await narr('You crouch beside her, warming her with your fur, and carry her home as gently as you can.');
  pose('cinderpaw', null);
  setStep(152);
}

async function healing() {
  pose('cinderpaw', 'side');
  await say('yellowfang', 'She’ll live. Her leg will heal, but crooked. She’ll never run like a warrior again.');
  await say('cinderpaw', 'Yellowfang’s been teaching me while she works. Marigold for infection. Poppy seeds for sleep. I know them all already.');
  await say('yellowfang', 'Hmph. Sharpest apprentice I ever didn’t ask for.');
  const c = await choose(['You’d make a great medicine cat, Cinderpaw.', 'I’m so sorry. I should have kept you safe.']);
  if (c === 0) { S.friend++; await say('cinderpaw', 'You think so? ...I think so too.'); }
  else await say('cinderpaw', 'It wasn’t your fault, Fireheart. It wasn’t meant for me. You know that, right?');
  pose('cinderpaw', null);
  await narr('You do know. The trap was meant for Bluestar, and only one cat knew she would be there.');
  await gainXP(15);
  setStep(153);
}

async function medicineCat() {
  await say('bluestar', 'Cinderpaw can no longer train as a warrior. But StarClan has not left her without a path.');
  await say('yellowfang', 'I am old, Bluestar. I need an apprentice. I would like it to be her.');
  pose('cinderpaw', 'sit');
  await say('bluestar', 'Then from this day, Cinderpaw will train as a medicine cat, with Yellowfang as her mentor.');
  await narr('The Clan yowls her name. Cinderpaw’s eyes shine as she limps to Yellowfang’s side.');
  await say('cinderpaw', 'Thank you for being my mentor, Fireheart. You’ll always be my first one.');
  await narr('Across the clearing, Tigerclaw yowls with the rest. His eyes never leave Bluestar. You will not stop watching him now.');
  pose('cinderpaw', null);
  setStep(154);
  store.set({ menu: 'end' });
}
