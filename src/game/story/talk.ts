// What each cat says when you talk to them, by story step (S.step). Cutscenes live in scenes.ts.
import { catName, choose, flash, gainXP, learn, learnLore, learnMove, narr, say, setStep } from '../progress';
import { S } from '../state';
import { pick } from '../util';
import { apprenticeCeremony, borderMeeting, chores, ending, spar, windclanMission, yellowfangFound } from './scenes';

type Flags = typeof S.flags;
const MEETABLE = ['graypaw', 'ravenpaw', 'spottedleaf', 'tigerclaw', 'lionheart', 'elders', 'halftail', 'oneeye', 'whitestorm', 'sandpaw', 'dustpaw', 'longtail', 'frostfur'];

export async function talk(id: string) {
  const s = S.step;
  if (s === 11 && MEETABLE.includes(id)) S.met[id] = 1;
  const fn = TALK[id];
  if (fn) await fn(s, S.flags);
  else await narr(`${catName(id)} flicks an ear at you.`);
  if (s === 11 && S.step === 11 && Object.keys(S.met).length >= 5) {
    await narr('You’ve met many of your Clanmates. Lionheart is waiting to teach you the territory.');
    setStep(12);
  }
}

const TALK: Record<string, (s: number, f: Flags) => Promise<unknown>> = {
  smudge: async (s) => {
    if (s > 0) return say('smudge', 'Off to those woods again? Bring me back a story. Not a mouse. Definitely not a mouse.');
    await say('smudge', 'Rusty! You’re staring at those woods again. Your whiskers are twitching like you’ve smelled a mouse.');
    const c = await choose(['The forest is calling me. I have to see what’s out there.', 'I’m only going for a short walk.', 'What do you know about the woods?']);
    if (c === 0) { S.flags.brave = 1; await say('smudge', 'Calling you? The only thing calling me is my food bowl. Those woods are full of wild cats who eat kittypets for breakfast!'); }
    else if (c === 1) await say('smudge', 'A short walk, he says. The tabby from three gardens over went for a ‘short walk’ once. He came back with a nose full of thorns.');
    else await say('smudge', 'Only that wild cats live there. Big ones, with claws like thorns and no Twolegs to feed them. Why would anyone want that?');
    learnLore('kittypet'); learnLore('twoleg');
    await say('me', 'Sometimes I dream about hunting under those trees. It feels more real than my dish of dry pellets.');
    await say('smudge', 'Suit yourself. Just don’t come crying to me when you lose your whiskers.');
    setStep(1);
  },

  graypaw: async (s) => {
    if (s < 10) return say('graypaw', 'Go on, Bluestar’s waiting for your answer!');
    if (s === 11) {
      await say('graypaw', 'Welcome to the Clan, Firepaw! You’ll sleep in the apprentices’ den with me, Ravenpaw, Sandpaw and Dustpaw. Fair warning: Dustpaw snores like a badger.');
      learnLore('freshkill');
      return say('graypaw', 'Oh, and the most important rule: elders and queens eat first. Apprentices eat last. I know. It’s tragic.');
    }
    if (s === 20) return say('graypaw', 'Lionheart’s giving us the full tour! My paws are going to fall off by moonhigh.');
    if (s === 40) {
      await say('graypaw', 'Firepaw! Over here. It’s Ravenpaw.');
      await say('graypaw', 'Tigerclaw has been telling everyone that Ravenpaw sneaks off to other Clans. He keeps saying ‘a traitor should be dealt with.’ I don’t like how he says it.');
      await say('me', 'He wants Ravenpaw gone, before Ravenpaw tells anyone what he saw at Sunningrocks.');
      const c = await choose(['Then we get Ravenpaw somewhere Tigerclaw can’t reach.', 'Should we go to Bluestar instead?']);
      if (c === 1) await say('graypaw', S.flags.told === 'blue'
        ? 'You already tried that, remember? She thinks Tigerclaw is the bravest warrior in the forest.'
        : 'With what proof? Tigerclaw’s her favorite warrior. It’s his word against an apprentice who jumps at falling leaves.');
      await say('graypaw', 'I heard of a loner who lives in a Twoleg barn near Highstones, past WindClan’s old moor. A cat called Barley. No Clans. Just mice. Lots of mice.');
      learnLore('highstones');
      await say('graypaw', 'Ravenpaw would be safe there. We’ll take him tonight. Meet us outside the camp and head for Fourtrees.');
      S.friend++;
      return setStep(41);
    }
    if (s >= 70) return say('graypaw', 'Graystripe! Can you believe it? I keep turning around when someone says ‘Graypaw’. Fireheart, we did it!');
    return say('graypaw', pick([
      'Want to share a vole later? I’ve been saving a spot by the nettle patch.',
      'If you need me, I’ll be wherever the fresh-kill is.',
      'Don’t let Longtail get to you. He’s all hiss and no claws.',
      'Sandpaw said you’re a natural at hunting. Well, she said you’re ‘not completely useless’. Same thing!',
    ]));
  },

  bluestar: async (s) => {
    if (s < 10) return say('bluestar', 'The choice is yours, young one.');
    if (s === 21 && S.flags.askBlue) {
      S.flags.askBlue = 0; S.flags.told = 'blue'; S.trust++;
      await say('me', 'Bluestar, Ravenpaw told me something about the battle at Sunningrocks. He says Redtail didn’t die the way Tigerclaw said.');
      await say('bluestar', '...These are heavy words, Firepaw. Ravenpaw was badly shaken by that battle. Tigerclaw is the bravest warrior in ThunderClan.');
      await say('bluestar', 'Yet I will not forget that you came to me. Keep your eyes open, and your mouth closed, for now.');
      return chores();
    }
    if (s === 70) return ending();
    if (s === 100) return apprenticeCeremony();
    if (s === 103) return windclanMission();
    if (s === 101 || s === 102) return say('bluestar', 'Your apprentice is waiting, Fireheart.');
    if (s >= 12 && s < 20) return say('bluestar', 'Learn the territory well, Firepaw. A warrior who doesn’t know his borders can’t defend them.');
    if (s === 30 || s === 31) return say('bluestar', 'An apprentice’s duties come first: the elders must be fed.');
    if (s > 70) return say('bluestar', 'Rest, Fireheart. StarClan has more for you yet.');
    return say('bluestar', pick(['StarClan is watching over you, Firepaw.', 'You have surprised a few cats in this Clan. Keep surprising them.', 'Leaf-bare is coming. Every warrior will matter.']));
  },

  lionheart: async (s) => {
    if (s === 11) return say('lionheart', 'Greetings, Firepaw. Meet your Clanmates first, then come find me. A cat can’t defend a territory he doesn’t know.');
    if (s === 12) {
      await say('lionheart', 'Ready? Good. Graypaw and I will show you our borders. Go out through the gorse tunnel.');
      await say('lionheart', 'Visit Sandy Hollow, where we train. Snakerocks, where the adders bask. Sunningrocks by the river. Tallpines near ShadowClan’s border. And Fourtrees, where all four Clans meet.');
      await say('lionheart', 'Meet me at Sandy Hollow first, south of camp. I’ll teach you a move or two.');
      return setStep(20);
    }
    if (s === 20) {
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
    }
    return say('lionheart', pick(['Keep your claws sheathed in training. Save them for real enemies.', 'Graypaw would hunt better if he talked less.', 'You have a good head on your shoulders, Firepaw.']));
  },

  tigerclaw: async (s) => {
    if (s === 11) {
      await say('tigerclaw', 'So. Bluestar’s kittypet. We’ll see how long you last when leaf-bare comes and the prey runs thin.');
      const c = await choose(['I’ll prove myself to the Clan.', 'Is that a threat?']);
      if (c === 0) return say('tigerclaw', 'Words are cheap. Claws aren’t.');
      S.flags.sassTiger = 1;
      return say('tigerclaw', 'A threat? No. A promise that the forest is no place for the soft. Now get out of my way.');
    }
    if (s === 30 && S.caught >= 3) return say('tigerclaw', 'The elders are waiting, apprentice. Or did you eat it all yourself?');
    if (s === 40 || s === 41) return say('tigerclaw', 'Have you seen Ravenpaw? My apprentice seems to have... wandered off.');
    if (s >= 70) return say('tigerclaw', 'Fireheart. A fine name. Let us hope you live up to it.');
    if (S.flags.told === 'blue') return say('tigerclaw', 'Bluestar has been watching me strangely. I wonder who has been whispering in her ear...');
    return say('tigerclaw', pick(['Out of my way, kittypet.', 'A true warrior is never afraid. Remember that.', 'Where is Ravenpaw? That apprentice is always disappearing.']));
  },

  ravenpaw: async (s) => {
    if (s === 11) return say('ravenpaw', 'H-hello. I’m Ravenpaw. Tigerclaw’s my mentor. Is he... is he looking this way?');
    if (s === 21) {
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
    }
    return say('ravenpaw', pick(['I keep dreaming about Sunningrocks.', 'Thanks for listening to me, Firepaw.', 'Tigerclaw says I’m a disgrace. Maybe he’s right.']));
  },

  spottedleaf: async (s, f) => {
    if (s === 11) {
      await say('spottedleaf', 'So you’re the cat everyone is whispering about. I’m Spottedleaf, the Clan’s medicine cat.');
      await say('spottedleaf', 'Not long ago, StarClan showed me a sign in the stars. Fire will save our Clan.');
      learnLore('prophecy'); learnLore('starclan');
      await say('spottedleaf', '...Your pelt is the color of flame, Firepaw. Isn’t that strange? Here. Take this marigold. Chew it onto a wound in battle, and it will heal.');
      S.herbs++;
      return flash('Got: marigold (1 herb)');
    }
    if (s === 32 && !f.ygHerbs) {
      f.ygHerbs = 1; S.herbs += 1;
      await say('spottedleaf', 'For Yellowfang? Take marigold for her wounds, and some for you as well. She’s old and stubborn, but so are most good medicine cats.');
      return flash('Got: marigold');
    }
    return say('spottedleaf', pick(['The stars have been bright this moon.', 'Come to me if you’re hurt. Don’t be a hero about it.', 'I dreamed of fire again last night.']));
  },

  yellowfang: async (s, f) => {
    if (s === 31) return yellowfangFound(); // tapped her at Tallpines before reaching the spot
    if (s === 50) return borderMeeting(); // likewise at the ShadowClan border
    if (s === 32) {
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
      return setStep(40);
    }
    if (s >= 70) return say('yellowfang', 'Stop gawking, Fireheart. Some of us have a medicine den to sort out.');
    return say('yellowfang', 'What do you want? Go and catch something.');
  },

  elders: async (s) => {
    if (s === 30 && S.caught >= 3) {
      await narr('You lay the fresh-kill in front of the elders. Smallear’s whiskers twitch with approval.');
      await say('elders', 'A good catch! In my day apprentices had to be told three times. Maybe kittypets aren’t so useless.');
      await gainXP(10);
      await say('tigerclaw', 'Firepaw. A patrol smelled a stranger near Tallpines. Go and look, unless kittypets are too scared of their own shadows.');
      return setStep(31);
    }
    if (s === 11) {
      learnLore('code');
      return say('elders', 'A kittypet in ThunderClan! Well, we’ll see. Remember the warrior code, young one: feed the Clan before yourself, and respect your elders. Especially that last part.');
    }
    return say('elders', pick(['My ears aren’t what they were. What did you say?', 'Did I ever tell you about the time I chased a fox off the Thunderpath?', 'Fresh moss for our bedding wouldn’t go amiss, young one.']));
  },
  halftail: () => say('halftail', 'I lost half my tail to a badger, you know. The badger lost more.'),
  oneeye: () => say('oneeye', 'One eye sees enough. I can see you’re a good youngster.'),
  longtail: (s) => say('longtail', s >= 70 ? 'Fireheart, is it? ...Fine. Don’t expect me to like it.' : 'Still smell like a Twoleg nest, kittypet.'),
  whitestorm: (s) => say('whitestorm', s === 11 ? 'Welcome, Firepaw. Don’t let Longtail bother you. Every Clan cat was new once.'
    : s >= 70 ? 'Well done, Fireheart. You earned it.' : 'Keep your hunting crouch low. A good hunter is invisible.'),
  sandpaw: (s) => say('sandpaw', s >= 70 ? 'Fine. You’re a warrior. But I’ll still out-hunt you.' : 'Don’t get in my way, kittypet. Some of us were born in this forest.'),
  dustpaw: (s) => say('dustpaw', s >= 70 ? 'Hmph. Congratulations, I suppose.' : 'Shouldn’t you be licking your fur or something? That’s what kittypets do.'),
  frostfur: (s) => say('frostfur', s >= 70 ? 'My kits are home because of you, Fireheart. I will never forget it.' : 'Shh. My kits are sleeping. Aren’t they beautiful?'),

  cinderpaw: async (s) => {
    if (s === 100) return say('cinderpaw', 'Bluestar’s about to say something important. I can tell. Her whiskers are doing the serious thing.');
    if (s === 101) return say('cinderpaw', 'Sandy Hollow is this way, right? Or that way? Lead on, Fireheart!');
    if (s === 102) return say('cinderpaw', 'I smell something! Is it a mouse? Is it a fox? It’s probably a mouse.');
    return say('cinderpaw', pick(['Can we train again tomorrow? At dawn? Before dawn?', 'Brackenpaw says Graystripe lets him eat first. Is that true?', 'Yellowfang let me sort her herbs! Well, she didn’t stop me.']));
  },
  brackenpaw: async () => say('brackenpaw', pick(['Graystripe showed me a stalking trick. Then he fell in a puddle. Don’t tell him I told you.', 'My sister never stops talking. Never.', 'I’m going to be the best hunter in ThunderClan. After you. Maybe.'])),
};
