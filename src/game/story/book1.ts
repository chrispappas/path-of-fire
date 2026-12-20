// Book 1, Into the Wild (steps 0–80). Each entry says what is special about that step; see steps.ts.
// Longer cutscenes live in scenes.ts; lines a cat says at any step live in talk.ts.
import { PLACES, choose, flash, gainXP, learn, learnLore, learnMove, narr, say, setStep } from '../progress';
import { S } from '../state';
import { LORE } from '../data/lore';
import { MARKERS, caches, carrying, syncPrey } from '../world';
import { T, tp } from '../util';
import { store } from '../../ui/store';
import {
  borderMeeting, bury, ch1Catch, chores, campInMourning, ending, enterWoods, joinClan, lionheartFalls, moonstoneVisit, ravenpawAtFourtrees, ravenpawEscapes, spar, tourStop, yellowfangFound,
} from './scenes';
import { at, huntTarget, nearestPrey, type StepTable } from './steps';
import { catTalk } from './talk';

const NIGHT = 0.35;
const MEETABLE = ['graypaw', 'ravenpaw', 'spottedleaf', 'tigerclaw', 'lionheart', 'elders', 'halftail', 'oneeye', 'whitestorm', 'sandpaw', 'dustpaw', 'longtail', 'frostfur'];
/** Saves from before the garden was made smaller may stand where the neighbours' gardens are now: put Rusty back on his lawn. */
const inYard = () => { if (S.map === 'garden' && S.x < 5 * T) [S.x, S.y] = tp(8, 7); };
const dutiesFirst = () => say('bluestar', 'An apprentice’s duties come first: the elders must be fed.');

export const BOOK1 = (): StepTable => ({
  /* ---------- chapter 1: the kittypet ---------- */
  0: {
    chapter: '1 · The kittypet',
    season: 'greenleaf',
    goal: 'Talk to Smudge in the garden',
    target: () => at('garden', 10, 16),
    stay: { garden: 'Not yet. Something waits in these woods first.' },
    resume: inYard,
  },
  1: {
    goal: 'Slip through the gap in the fence',
    target: () => at('garden', 14, 11),
    stay: { garden: 'Not yet. Something waits in these woods first.' },
    resume: inYard,
    places: { woods: enterWoods },
  },
  2: {
    goal: 'Catch a mouse in the woods',
    target: nearestPrey,
    stay: { garden: 'Not yet. Something waits in these woods first.' },
    prey: (m) => (m === 'garden' ? 1 : 0),
    tutorialHunt: true,
    caught: ch1Catch,
  },

  /* ---------- chapter 2: a new name ---------- */
  10: {
    chapter: '2 · A new name',
    goal: 'Clan meeting',
    stay: { camp: 'You should stay in camp for now.' },
    enter: { camp: joinClan },
    resume: () => { S.map = 'camp'; },
  },
  11: {
    goal: () => `Meet your Clanmates (${Object.keys(S.met).length}/5)` + (S.met.spottedleaf ? '' : ', including the medicine cat'),
    target: () => (Object.keys(S.met).length >= 4 && !S.met.spottedleaf ? at('camp', 24, 11) : null),
    stay: { camp: 'You should stay in camp for now.' },
    talk: {
      graypaw: async () => {
        await say('graypaw', 'Welcome to the Clan, Firepaw! You’ll sleep in the apprentices’ den with me, Ravenpaw, Sandpaw and Dustpaw. Fair warning: Dustpaw snores like a badger.');
        learnLore('freshkill');
        await say('graypaw', 'Oh, and the most important rule: elders and queens eat first. Apprentices eat last. I know. It’s tragic.');
      },
      lionheart: () => say('lionheart', 'Greetings, Firepaw. Meet your Clanmates first, then come find me. A cat can’t defend a territory he doesn’t know.'),
      tigerclaw: async () => {
        await say('tigerclaw', 'So. Bluestar’s kittypet. We’ll see how long you last when leaf-bare comes and the prey runs thin.');
        const c = await choose(['I’ll prove myself to the Clan.', 'Is that a threat?']);
        if (c === 0) return say('tigerclaw', 'Words are cheap. Claws aren’t.');
        S.flags.sassTiger = 1;
        return say('tigerclaw', 'A threat? No. A promise that the forest is no place for the soft. Now get out of my way.');
      },
      ravenpaw: () => say('ravenpaw', 'H-hello. I’m Ravenpaw. Tigerclaw’s my mentor. Is he... is he looking this way?'),
      spottedleaf: async () => {
        await say('spottedleaf', 'So you’re the cat everyone is whispering about. I’m Spottedleaf, the Clan’s medicine cat.');
        await say('spottedleaf', 'Not long ago, StarClan showed me a sign in the stars. Fire will save our Clan.');
        learnLore('prophecy'); learnLore('starclan');
        await say('spottedleaf', '...Your pelt is the color of flame, Firepaw. Isn’t that strange? Here. Take this marigold. Chew it onto a wound in battle, and it will heal.');
        S.herbs++;
        flash('Got: marigold (1 herb)');
      },
      elders: async () => {
        learnLore('code');
        await say('elders', 'A kittypet in ThunderClan! Well, we’ll see. Remember the warrior code, young one: feed the Clan before yourself, and respect your elders. Especially that last part.');
      },
      whitestorm: () => say('whitestorm', 'Welcome, Firepaw. Don’t let Longtail bother you. Every Clan cat was new once.'),
    },
    afterTalk: async (id) => {
      if (MEETABLE.includes(id)) S.met[id] = 1;
      if (S.step === 11 && Object.keys(S.met).length >= 5 && !S.met.spottedleaf) await narr('Graypaw said the medicine cat wanted to meet you. Her den is through the ferns on the east side of camp.');
      if (S.step === 11 && Object.keys(S.met).length >= 5 && S.met.spottedleaf) {
        await narr('You’ve met many of your Clanmates. Lionheart is waiting to teach you the territory.');
        setStep(12);
      }
    },
  },
  12: {
    goal: 'Ask Lionheart about the territory',
    target: () => at('camp', 11, 8),
    stay: { camp: 'You should stay in camp for now.' },
    talk: {
      lionheart: async () => {
        await say('lionheart', 'Ready? Good. Graypaw and I will show you our borders. Go out through the gorse tunnel.');
        await say('lionheart', 'Visit Sandy Hollow, where we train. Snakerocks, where the adders bask. Sunningrocks by the river. Tallpines near ShadowClan’s border. And Fourtrees, where all four Clans meet.');
        await say('lionheart', 'Meet me at Sandy Hollow first, south of camp. I’ll teach you a move or two.');
        setStep(20);
      },
    },
  },

  /* ---------- chapter 3: the territory ---------- */
  20: {
    chapter: '3 · The territory',
    goal: () => 'Explore: ' + PLACES.filter((p) => !S.visited[p]).map((p) => LORE[p]![0]).join(', '),
    target: () => {
      const left = MARKERS.forest.filter((m) => PLACES.includes(m.id) && !S.visited[m.id]);
      left.sort((a, b) => Math.hypot(a.x * T - S.x, a.y * T - S.y) - Math.hypot(b.x * T - S.x, b.y * T - S.y));
      return left[0] ? at('forest', left[0].x, left[0].y) : null;
    },
    places: Object.fromEntries(PLACES.map((p) => [p, () => tourStop(p)])),
    // After the first lesson, Graypaw tags along for the rest of the tour.
    followers: (m) => (m === 'forest' && S.flags.trained ? [['graypaw', 16]] : []),
    // Lionheart and Graypaw wait at Sandy Hollow to teach you.
    cats: [{ id: 'lionheart', map: 'forest', p: [29, 33] }, { id: 'graypaw', map: 'forest', p: [31, 33] }],
    talk: {
      graypaw: () => say('graypaw', 'Lionheart’s giving us the full tour! My paws are going to fall off by moonhigh.'),
      lionheart: async () => {
        if (!S.flags.trained) {
          S.flags.trained = 1; learnLore('sandy');
          await say('lionheart', 'Watch Graypaw. Crouch, gather your hind legs under you, and spring. Land with your forepaws on your enemy’s shoulders and hold on.');
          await learnMove('pounce');
          const c = await choose(['Spar with Graypaw to practise', 'Maybe later']);
          if (c === 0) return spar();
          return say('lionheart', 'Then go and explore. Come back if you want to spar.');
        }
        const c = await choose(['Spar with Graypaw', 'Where should I go next?']);
        if (c === 0) return spar();
        return say('lionheart', 'Follow the paths. The golden paw-print at the edge of your vision will guide you.');
      },
    },
  },
  21: {
    goal: 'Return to camp and find Ravenpaw',
    target: () => at('camp', 12, 15),
    talk: {
      ravenpaw: async () => {
        await say('ravenpaw', 'Firepaw... can I tell you something? You’re new. You don’t look at Tigerclaw the way everyone else does.');
        learn('redtail');
        await say('ravenpaw', 'At the battle at Sunningrocks, Oakheart, RiverClan’s deputy, was killed by falling rocks. Nobody touched him.');
        await say('ravenpaw', 'But Tigerclaw told the Clan that Oakheart killed Redtail, and that Tigerclaw killed Oakheart to avenge him.');
        await say('ravenpaw', 'That’s not what happened. I saw it. Tigerclaw attacked Redtail. His own deputy. And then I ran... and Tigerclaw saw me running.');
        const c = await choose(['I’ll tell Bluestar. She has to know.', 'Your secret is safe with me.', 'We should tell Graypaw. He can help us.']);
        if (c === 0) {
          await say('ravenpaw', 'N-no one will believe me... but she might believe you.');
          S.flags.askBlue = 1;
          return narr('Go and find Bluestar near the Highrock.');
        }
        if (c === 1) { S.flags.told = 'none'; await say('ravenpaw', 'Thank you, Firepaw. I knew you were different.'); }
        else { S.flags.told = 'gray'; S.friend++; await say('graypaw', 'Tigerclaw? Killed Redtail? That’s... Ravenpaw doesn’t make things up. We’ll keep our eyes open.'); }
        return chores();
      },
      bluestar: async () => {
        if (!S.flags.askBlue) return catTalk('bluestar');
        S.flags.askBlue = 0; S.flags.told = 'blue'; S.trust++;
        await say('me', 'Bluestar, Ravenpaw told me something about the battle at Sunningrocks. He says Redtail didn’t die the way Tigerclaw said.');
        await say('bluestar', '...These are heavy words, Firepaw. Ravenpaw was badly shaken by that battle. Tigerclaw is the bravest warrior in ThunderClan.');
        await say('bluestar', 'Yet I will not forget that you came to me. Keep your eyes open, and your mouth closed, for now.');
        return chores();
      },
    },
  },

  /* ---------- chapter 4: the prisoner ---------- */
  30: {
    chapter: '4 · The prisoner',
    goal: () => (carrying() >= 3 ? 'Take the fresh-kill to the elders'
      : S.caught < 3 ? `Hunt for the elders (${S.caught}/3)`
      : `Dig up your buried fresh-kill (${carrying()}/3)`),
    target: () => {
      if (carrying() >= 3) return at('camp', 6, 9);
      if (S.caught < 3) return huntTarget(30, 30)();
      // The nearest buried catch, on this map if there is one.
      const c = caches().sort((a, b) => +(b.map === S.map) - +(a.map === S.map) || Math.hypot(a.x - S.x, a.y - S.y) - Math.hypot(b.x - S.x, b.y - S.y))[0];
      return c ? { map: c.map, x: c.x, y: c.y } : at('camp', 6, 9);
    },
    prey: (m) => (m === 'forest' ? Math.max(1, 3 - S.caught) : 0),
    caught: async (name) => {
      if (S.caught >= 3) return narr(`You caught a ${name}! The elders already have enough coming; ${carrying() < 3 ? 'go and dig up what you buried' : 'take them what you’re carrying'}.`);
      S.caught++; learnLore('freshkill'); bury(name);
      await narr(`You catch the ${name} and scrape earth over it, to dig up on your way home. (${S.caught}/3)`);
      if (S.caught >= 3) await narr('That’s enough for the elders. Go back and dig up each catch: you can carry three in your jaws.');
      syncPrey(); store.emit();
    },
    talk: {
      bluestar: dutiesFirst,
      tigerclaw: () => (carrying() >= 3 ? say('tigerclaw', 'The elders are waiting, apprentice. Or did you eat it all yourself?') : catTalk('tigerclaw')),
      elders: async () => {
        if (carrying() < 3) return catTalk('elders');
        delete S.flags.carry;
        await narr('You lay the fresh-kill in front of the elders. Smallear’s whiskers twitch with approval.');
        await say('elders', 'A good catch! In my day apprentices had to be told three times. Maybe kittypets aren’t so useless.');
        await gainXP(10);
        await say('tigerclaw', 'Firepaw. A patrol smelled a stranger near Tallpines. Go and look, unless kittypets are too scared of their own shadows.');
        setStep(31);
      },
    },
  },
  31: {
    goal: 'Check the strange scent at Tallpines',
    target: () => at('forest', 13, 37),
    places: { tallpines: yellowfangFound },
    // Yellowfang hides at Tallpines; the patrol walks in once you've fought her.
    cats: [
      { id: 'yellowfang', map: 'forest', p: [12, 35] },
      ...(['bluestar', 'tigerclaw', 'whitestorm'] as const).map((id, i) => ({ id, map: 'forest' as const, p: ([[15, 33], [14, 34], [17, 34]] as const)[i] as [number, number], when: () => !!S.flags.ypatrol })),
    ],
    talk: { bluestar: dutiesFirst, yellowfang: yellowfangFound }, // tapping her before reaching the spot
  },
  32: {
    goal: () => {
      const f = S.flags;
      return ['Care for Yellowfang:', f.ygHerbs ? '' : 'herbs from Spottedleaf', f.ygPrey ? '' : 'catch her some prey', f.ygHerbs && f.ygPrey ? 'talk to her' : ''].filter(Boolean).join(' ');
    },
    target: () => (!S.flags.ygHerbs ? at('camp', 24, 11) : !S.flags.ygPrey ? huntTarget(30, 30)() : at('camp', 9, 8)),
    prey: (m) => (m === 'forest' && !S.flags.ygPrey ? 1 : 0),
    caught: async (name) => { S.flags.ygPrey = 1; await narr(`A plump ${name}. Yellowfang will grumble, but she’ll eat it.`); },
    talk: {
      spottedleaf: async () => {
        if (S.flags.ygHerbs) return catTalk('spottedleaf');
        S.flags.ygHerbs = 1; S.herbs += 1;
        await say('spottedleaf', 'For Yellowfang? Take marigold for her wounds, and some for you as well. She’s old and stubborn, but so are most good medicine cats.');
        flash('Got: marigold');
      },
      yellowfang: async () => {
        const f = S.flags;
        if (!(f.ygHerbs && f.ygPrey)) return say('yellowfang', 'Well? Where’s my food? And don’t come back without herbs from that pretty medicine cat of yours.');
        await say('yellowfang', 'Hmph. Fresh-kill and some marigold. Better than I expected from a kittypet.');
        const c = await choose(['Why did you leave ShadowClan?', 'You know a lot about herbs. Will you teach me?']);
        if (c === 0) {
          learn('brokenstar');
          await say('yellowfang', 'Leave? I was driven out. Brokenstar is ShadowClan’s leader now. He chased WindClan out of their home. He takes kits from their mothers before they’re ready and trains them to fight.');
          await say('yellowfang', 'When kits died, he blamed me. Me! Their medicine cat. So I ran.');
          S.trust++;
        } else {
          await say('yellowfang', 'Teach you? Ha! Fine. Chervil for bellyache. Cobwebs to stop bleeding. Never eat deathberries, unless you’re tired of breathing.');
          S.herbs += 2; flash('Got: 2 herbs');
        }
        await say('yellowfang', 'And here’s something for a clumsy fighter like you: when a cat leaps at you, roll onto your back and rake its belly with your hind claws.');
        await learnMove('bellyrake');
        await narr('Days pass. Yellowfang grumbles at every meal, but she eats every bite.');
        await lionheartFalls();
        setStep(40);
      },
    },
  },

  /* ---------- chapter 5: secrets ---------- */
  40: {
    chapter: '5 · Secrets',
    season: 'leaf-fall',
    goal: 'Talk to Graypaw',
    target: () => at('camp', 10, 13),
    talk: {
      tigerclaw: () => say('tigerclaw', 'Have you seen Ravenpaw? My apprentice seems to have... wandered off.'),
      graypaw: async () => {
        await say('graypaw', 'Firepaw! Over here. It’s Ravenpaw.');
        await say('graypaw', 'Tigerclaw has been telling everyone that Ravenpaw sneaks off to other Clans. He keeps saying ‘a traitor should be dealt with.’ I don’t like how he says it.');
        await say('me', 'He wants Ravenpaw gone, before Ravenpaw tells anyone what he saw at Sunningrocks.');
        const c = await choose(['Then we get Ravenpaw somewhere Tigerclaw can’t reach.', 'Should we go to Bluestar instead?']);
        if (c === 1) await say('graypaw', S.flags.told === 'blue'
          ? 'You already tried that, remember? She thinks Tigerclaw is the bravest warrior in the forest.'
          : 'With what proof? Tigerclaw’s her favorite warrior. It’s his word against an apprentice who jumps at falling leaves.');
        await say('graypaw', 'I heard of a loner who lives in a Twoleg barn near Highstones, past WindClan’s old moor. A cat called Barley. No Clans. Just mice. Lots of mice.');
        learnLore('highstones');
        await say('graypaw', 'And here’s the best part: Bluestar is going to Highstones tonight to share tongues with StarClan at the Moonstone, and she wants us to meet her there. Barley’s barn is right on the way.');
        learnLore('moonstone');
        await say('graypaw', 'Ravenpaw comes with us, and never comes back. Meet us outside the camp and head for Fourtrees.');
        S.friend++;
        setStep(41);
      },
    },
  },
  // Night falls when you set out with Ravenpaw and lasts through Spottedleaf's death, Yellowfang and the raid.
  41: {
    goal: () => (S.flags.hs ? 'Join Bluestar at the Moonstone, north at Highstones' : S.flags.moor ? 'Lead Ravenpaw across the moor to Barley’s barn' : 'Lead Ravenpaw to Fourtrees'),
    target: () => (S.flags.hs ? at('highstones', 12, 8) : S.flags.moor ? at('moor', 50, 20) : at('forest', 36, 8)),
    night: NIGHT,
    followers: (m) => (m === 'camp' ? [] : S.flags.hs ? [['graypaw', 16]] : [['ravenpaw', 14], ['graypaw', 28]]),
    cats: [
      { id: 'barley', map: 'moor', p: [50, 20], when: () => !!S.flags.barley },
      { id: 'bluestar', map: 'highstones', p: [11, 7], when: () => !!S.flags.hs },
    ],
    places: {
      fourtrees: ravenpawAtFourtrees,
      barn: ravenpawEscapes,
      moonstone: moonstoneVisit,
      campgate: () => narr(S.flags.moor ? 'The moor is north, past Fourtrees. Ravenpaw and Graypaw are following you.' : 'Fourtrees is north of here. Ravenpaw and Graypaw are following you.'),
    },
    talk: { tigerclaw: () => say('tigerclaw', 'Have you seen Ravenpaw? My apprentice seems to have... wandered off.') },
  },
  42: {
    goal: 'Return to camp',
    target: () => at('camp', 15, 15),
    night: NIGHT,
    tense: true,
    cats: [{ id: 'spottedleaf', map: 'camp', p: [24, 12], pose: 'side' }],
    talk: { spottedleaf: () => narr('Spottedleaf lies still in her clearing, as if asleep among her herbs. Her fur is cold.') },
    enter: { camp: campInMourning },
    resume: () => { S.map = 'camp'; },
  },

  /* ---------- chapter 6: fire will save the Clan ---------- */
  50: {
    chapter: '6 · Fire will save the Clan',
    goal: 'Track Yellowfang to the ShadowClan border',
    target: () => at('forest', 20, 42),
    night: NIGHT,
    followers: (m) => (m === 'forest' && !S.flags.gpBeside ? [['graypaw', 16]] : []),
    places: { shadowborder: borderMeeting },
    // Yellowfang waits in the marsh grass; Graypaw steps up beside you; the patrol comes down from the upper right.
    cats: [
      { id: 'yellowfang', map: 'forest', p: [19, 43] },
      { id: 'graypaw', map: 'forest', p: [20, 42], when: () => !!S.flags.gpBeside },
      ...([['bluestar', 21, 39], ['tigerclaw', 23, 38], ['whitestorm', 23, 39], ['longtail', 24, 39]] as const)
        .map(([id, x, y]) => ({ id, map: 'forest' as const, p: [x, y] as [number, number], when: () => !!S.flags.bpatrol })),
    ],
    talk: { yellowfang: borderMeeting }, // tapping her before reaching the spot
  },
  60: {
    goal: '',
    night: NIGHT,
    // The raid restarts from the border.
    resume: () => { S.step = 50; S.map = 'forest'; [S.x, S.y] = tp(20, 40); },
  },

  /* ---------- chapter 7: the ceremony ---------- */
  70: {
    chapter: '7 · The end of the beginning',
    goal: 'Talk to Bluestar',
    target: () => at('camp', 15, 6),
    night: () => (S.flags.vigil ? 0.5 : 0),
    followers: (m) => (m === 'camp' && !S.flags.vigil ? [['graypaw', 16]] : []), // back from the raid together
    talk: { bluestar: ending },
  },
  80: {
    goal: '',
    night: () => (S.flags.vigil ? 0.5 : 0),
  },
});
