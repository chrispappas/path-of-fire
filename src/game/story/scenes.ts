// Cutscenes and story events: what happens when you catch prey, enter camp, or reach a place.
import { battle } from '../battle';
import { cam, eng, fadeTo } from '../engine';
import { hunt } from '../hunt';
import { blocked } from '../movement';
import { PLACES, choose, gainXP, learn, learnLore, learnMove, narr, say, setStep } from '../progress';
import { S, save } from '../state';
import { VW, tp, wait } from '../util';
import { DENS, PREY, npcHome, npcList, scripted, syncPrey, world, type Prey } from '../world';
import { store } from '../../ui/store';

/* ---------- hunting ---------- */
export async function stalk(p: Prey) {
  const name = PREY[p.kind].n;
  if (!(await hunt(p.kind, S.step === 2))) {
    await narr(`The ${name} bolts into the undergrowth! You’ll have to find it again.`);
    p.x += (Math.random() - 0.5) * 60; p.y += (Math.random() - 0.5) * 40;
    if (blocked(p.x, p.y)) { p.x = S.x + 20; p.y = S.y; }
    return;
  }
  world.prey.splice(world.prey.indexOf(p), 1);
  await gainXP(5);
  if (S.step === 2) return ch1Catch();
  if (S.step === 30) {
    S.caught++; learnLore('freshkill');
    await narr(`You catch the ${name} and bury it to collect later. (${S.caught}/3)`);
    if (S.caught >= 3) await narr('That’s enough for the elders. Carry it back to camp.');
    syncPrey(); store.emit();
    return;
  }
  if (S.step === 102) return cinderCatch(name);
  if (S.step === 32) { S.flags.ygPrey = 1; return narr(`A plump ${name}. Yellowfang will grumble, but she’ll eat it.`); }
  return narr(`You caught a ${name}!`);
}

export async function spar() {
  await say('graypaw', 'Don’t hold back, Firepaw! I won’t!');
  const r = await battle('graypaw2', { intro: 'A friendly spar. Claws sheathed!' });
  await say('lionheart', r === 'win' ? 'Well fought. You’re a quick learner.' : 'Not bad. Next time, use your weight. Graypaw’s heavier but you’re faster.');
}

export async function chores() {
  await say('bluestar', 'Firepaw! The elders have had nothing to eat since dawn. Go out and hunt for them. Three pieces of prey should do.');
  setStep(30);
}

/* ---------- chapter 1 ---------- */
async function ch1Catch() {
  await say('me', 'I caught it! My very first catch. It tastes like... the forest.');
  S.flags.gpMet = 1;
  pose('graypaw', 'arch');
  await narr('Before you can take a second bite, something heavy slams into you from the bracken!');
  const r = await battle('graypaw', { intro: 'A gray blur with teeth and claws! Fight back!' });
  pose('graypaw', null);
  await say('graypaw', r === 'win' ? 'Okay, okay! Ow. You fight pretty well for a kittypet. Really well, actually.'
    : 'Ha! Got you! Don’t look so worried, my claws were sheathed. You’re not bad for a kittypet.');
  await say('graypaw', 'I’m Graypaw. I’m training to be a warrior of ThunderClan. You’re lucky it was me who found you, not a real warrior.');
  const c = await choose(['What’s ThunderClan?', 'You fight well too.', 'I didn’t know these woods belonged to anyone.']);
  if (c === 0) await say('graypaw', 'Only the best Clan in the forest! There are four Clans: ThunderClan, RiverClan, WindClan and ShadowClan. We each have our own territory, and we defend it.');
  else if (c === 1) { S.friend++; await say('graypaw', 'Really? Thanks! Don’t tell my mentor I said this, but you nearly had me.'); }
  else await say('graypaw', 'Everything from here to the river is ThunderClan territory. You’re standing on it. And you just caught one of our mice.');
  S.flags.bsMet = 1;
  await narr('Two more cats step silently out of the shadows. One is a huge golden tom with a mane like a lion’s. The other is a blue-gray she-cat with a silver muzzle.');
  await say('lionheart', 'Graypaw! What are you doing chatting with an intruder?');
  await say('graypaw', 'He’s no threat, Lionheart. He’s a kittypet from the Twoleg houses. He fights pretty well though.');
  await say('bluestar', 'I know. I’ve been watching.');
  await say('bluestar', 'I am Bluestar, leader of ThunderClan. I have seen you before, staring into the woods from your fence. You have courage, and you hunt well for a cat who has never needed to.');
  await say('bluestar', 'ThunderClan needs more warriors. Would you like to train with us, and become a warrior of ThunderClan?');
  await say('lionheart', 'Bluestar! A kittypet?');
  await say('bluestar', 'Clan life is hard. Some cats will never welcome you. You would leave your Twolegs and your soft bed for ever. But you would live by the warrior code, under the stars.');
  const d = await choose(['Yes! I want to join ThunderClan.', 'Can I think about it first?']);
  if (d === 1) {
    learnLore('sunhigh');
    await say('bluestar', 'A wise question. Lionheart will wait here tomorrow at sunhigh. If you come, you come for good.');
    await narr('That night you lie awake in your Twoleg nest. Your collar feels tight. Smudge’s warnings echo in your ears, but the forest’s voice is louder.');
    await narr('At sunhigh the next day, you slip through the fence one last time.');
    await say('lionheart', 'So. You came. Follow me.');
  } else await say('bluestar', 'Then come with us now. Don’t look back.');
  await say('graypaw', 'This is going to be great! Wait till you see the camp!');
  S.step = 10;
  await fadeTo('camp', ...tp(15, 14));
  await onEnter();
}

/* ---------- entering camp ---------- */
export async function onEnter() {
  if (S.map !== 'camp') return;
  if (S.step === 10) {
    await narr('The ThunderClan camp lies in a rocky hollow, hidden behind a wall of bracken and bramble. Cats are everywhere: dozing in the sun, sharing tongues, carrying prey to a pile in the clearing.');
    await say('bluestar', 'Let all cats old enough to catch their own prey gather beneath the Highrock for a Clan meeting!');
    await narr('Eyes turn toward you. Some are curious. Some are cold.');
    await say('bluestar', 'I have brought a newcomer. This young cat wishes to train as a ThunderClan apprentice.');
    pose('longtail', 'arch');
    await say('longtail', 'A kittypet? Look at his collar! He stinks of Twolegs. ThunderClan doesn’t need soft-bellied house cats.');
    const c = await choose(['I’m not soft. Want to find out?', 'Say nothing and look away.']);
    if (c === 0) await say('longtail', 'Brave words, kittypet!');
    else await narr('You try to ignore him, but Longtail leaps from the crowd, claws gleaming!');
    const r = await battle('longtail', { intro: 'Longtail lunges! The whole Clan is watching.' });
    pose('longtail', null);
    await narr('In the scuffle, Longtail’s claws hook your collar. With a snap it tears free and drops into the dust.');
    await say('longtail', r === 'win' ? '...Lucky blow. Don’t think this changes anything.' : 'See? Soft as a mouse’s belly.');
    await say('bluestar', 'Enough. Look, the newcomer has lost his Twoleg collar. Let StarClan see that he has left his old life behind him.');
    learnLore('starclan');
    await say('bluestar', 'From this moment, this apprentice will be known as Firepaw, for his pelt shines like fire in the sun.');
    S.name = 'Firepaw';
    await narr('The Clan murmurs your new name. Graypaw yowls it loudest of all: “Firepaw! Firepaw!”');
    await say('bluestar', 'I will mentor Firepaw myself.');
    await narr('A ripple of surprise runs through the Clan. The leader has not taken an apprentice in many moons.');
    await say('bluestar', 'You fought with heart, Firepaw. Next time, puff up your fur and hiss first. An enemy who hesitates is half beaten.');
    await learnMove('hiss');
    await narr('Explore the camp and meet your new Clanmates. Tap a cat to talk, or tap a den to look at it.');
    setStep(11);
  } else if (S.step === 42) {
    await narr('As you push through the gorse tunnel, the camp is silent. Too silent. Cats huddle in the clearing with their fur on end.');
    await say('whitestorm', 'Firepaw. It’s Spottedleaf. She’s dead. Killed in her own den.');
    await narr('From the nursery comes a terrible wail. Frostfur’s kits are gone. Stolen.');
    learn('frostfur');
    await say('tigerclaw', 'And the prisoner has vanished! The ShadowClan cat did this. I said we should have killed her when we had the chance!');
    const c = await choose(['Yellowfang wouldn’t do this. I know her.', 'I... don’t know what to believe.']);
    if (c === 0) { S.trust++; await say('tigerclaw', 'You know her? A kittypet’s soft heart, fooled by a rogue.'); }
    await say('bluestar', 'Firepaw, you know Yellowfang better than any of us. Find her. Graypaw, go with him. If she is guilty, bring her back to face the Clan.');
    await narr('Before you leave, you crouch beside Spottedleaf. She still smells of herbs and sunshine. Whoever did this will answer for it.');
    await narr('Yellowfang’s scent leads out of camp, toward the ShadowClan border in the south-west.');
    setStep(50);
  }
}

/* ---------- arriving at places ---------- */
const TOUR: Record<string, () => Promise<unknown>> = {
  sandy: async () => { if (!S.flags.trained) await narr('Lionheart and Graypaw are waiting here. Talk to Lionheart.'); },
  snake: async () => {
    await narr('Warm grey stones, piled high. Something long and dark slides into a crack as you approach.');
    await say('graypaw', 'Adders. One bite and you’re joining StarClan. Lionheart says never put your paw where you can’t see.');
  },
  sunning: async () => {
    learn('redtail');
    await narr('Wide, flat rocks, warm from the sun, beside a rushing river. Across the water, you smell fish and wet fur. RiverClan.');
    await say('graypaw', 'Our deputy, Redtail, died here a moon ago, fighting RiverClan. Ravenpaw was there. He hasn’t been the same since.');
  },
  tallpines: async () => {
    await narr('Tall pines stand in neat rows. The ground is soft with needles, and a sour smell drifts from the south.');
    await say('graypaw', 'That stink is ShadowClan. Their border is just past here. They’re the meanest Clan in the forest.');
  },
  fourtrees: async () => {
    learnLore('gathering');
    await narr('Four enormous oaks rise from a deep hollow, with a great rock between them. The borders of all four Clans meet here.');
    await say('graypaw', 'Every full moon, the Clans come here for a Gathering. There’s a truce, so nobody fights. Mostly.');
  },
};

export async function onMarker(id: string) {
  const s = S.step;
  if (id === 'woods' && s === 1) {
    await narr('The scent of the forest washes over you: leaf-mould, damp earth... and something small and warm. Mouse.');
    await narr('Tip: tap the mouse, or walk up to it and press Space, to start stalking.');
    return setStep(2);
  }
  if (s === 20 && PLACES.includes(id) && !S.visited[id]) {
    S.visited[id] = 1; learnLore(id);
    await TOUR[id]!();
    if (PLACES.every((p) => S.visited[p])) {
      await narr('You’ve seen the whole territory. Your paws ache, but your heart is full. Head back to camp.');
      await narr('Ravenpaw looked like he wanted to tell you something. Find him in camp.');
      setStep(21);
    }
    store.emit();
    return;
  }
  if (id === 'tallpines' && s === 31) return yellowfangFound();
  if (id === 'fourtrees' && s === 41) return ravenpawEscapes();
  if (id === 'shadowborder' && s === 50) return borderMeeting();
  if (id === 'sandy' && s === 101) return cinderTraining();
  if (id === 'campgate' && s === 41) return narr('Fourtrees is north of here. Ravenpaw and Graypaw are following you.');
}

/** Hold a cat in a pose where it stands right now (null lets it go back to normal). */
function pose(id: string, p: 'arch' | 'side' | 'sit' | null) {
  if (!p) { scripted.delete(id); store.emit(); return; }
  const n = npcList().find((c) => c.id === id);
  if (!n) return;
  scripted.set(id, { x: n.x, y: n.y, walking: false, left: S.x < n.x, pose: p });
  store.emit();
}

/** Cats walk in together from just past one edge (or the top-right corner) of the screen to their spots. */
async function walkIn(ids: string[], from: 'left' | 'right' | 'upright' = 'right', ms = 1800) {
  const leftward = from !== 'left';
  const legs = ids.flatMap((id, i) => {
    const home = npcHome(id);
    if (!home) return [];
    const x = leftward ? Math.max(home[0], eng.camX + VW) + 16 + i * 12 : Math.min(home[0], eng.camX) - 16 - i * 12;
    const y = from === 'upright' ? Math.min(home[1], eng.camY) - 12 - i * 8 : home[1];
    const start: [number, number] = [x, y];
    scripted.set(id, { x, y, walking: true, left: leftward });
    return [{ id, from: start, to: home }];
  });
  store.emit();
  for (let t = 0; t <= ms; t += 16) {
    const k = Math.min(1, t / ms);
    for (const l of legs) scripted.set(l.id, { x: l.from[0] + (l.to[0] - l.from[0]) * k, y: l.from[1] + (l.to[1] - l.from[1]) * k, walking: k < 1, left: leftward });
    await wait(16);
  }
  for (const l of legs) scripted.delete(l.id);
}

export async function yellowfangFound() {
  await narr('A rank smell hangs between the pines. Fresh blood, and a cat who is not ThunderClan.');
  await narr('A matted dark gray she-cat crouches over a half-eaten rabbit. Her flat face swings toward you, orange eyes blazing.');
  pose('yellowfang', 'arch');
  await say('yellowfang', 'Hah! A ThunderClan kittypet. Go on, then. Fight me, if your whiskers can stand it.');
  const r = await battle('yellowfang', { intro: 'The old she-cat is thin, but her claws are long and her eyes are fierce.' });
  await say('yellowfang', r === 'win' ? 'Hmph. I’m old and half-starved, that’s all. Not bad, kittypet. Not bad.' : 'Too slow, youngster... but I’m too weak to finish this.');
  const yf = npcHome('yellowfang');
  if (yf) { scripted.set('yellowfang', { x: yf[0], y: yf[1], walking: false, left: S.x < yf[0], pose: 'side' }); store.emit(); }
  await narr('She sinks to the ground. Under the matted fur you see a deep, infected wound.');
  const c = await choose(['Who are you?', 'You’re hurt. Let me help you.']);
  if (c === 1) { S.trust++; await say('yellowfang', 'Help? From a ThunderClan cat? StarClan must be laughing.'); }
  await say('yellowfang', 'I’m Yellowfang. Once of ShadowClan. Now... of nowhere.');
  S.flags.ypatrol = 1;
  const arriving = walkIn(['bluestar', 'tigerclaw', 'whitestorm']);
  // Yellowfang scrambles up as the patrol bursts in.
  void wait(500).then(() => { scripted.delete('yellowfang'); store.emit(); });
  await narr('Paws thunder through the pines. A ThunderClan patrol bursts into view: Bluestar, Tigerclaw and Whitestorm.');
  await arriving;
  await say('tigerclaw', 'A ShadowClan cat, on our land, eating our prey! Kill her!');
  const d = await choose(['She’s starving and hurt. Let’s take her to camp.', 'Bluestar should decide.']);
  if (d === 0) S.trust++;
  await say('bluestar', 'We will take her back to camp as a prisoner. She may know why ShadowClan has grown so bold.');
  await say('bluestar', 'Firepaw, you found her, so she is your responsibility. Bring her fresh-kill, and fetch whatever herbs Spottedleaf says she needs.');
  delete S.flags.ypatrol; scripted.delete('yellowfang');
  S.step = 32;
  await fadeTo('camp', ...tp(22, 13));
  setStep(32);
}

async function ravenpawEscapes() {
  await narr('You reach the great oaks of Fourtrees. Ravenpaw’s eyes are wide in the moonlight.');
  await narr('You run on through the night, across the empty moor where WindClan once lived. Your paws are sore, and the stars wheel overhead. At last Highstones looms against the sky.');
  learn('barley');
  await narr('A Twoleg barn stands in the moonlight. The smell of mice is so strong you can almost taste it. A black-and-white cat pads out to meet you.');
  await say('barley', 'Visitors? I’m Barley. If you’re looking for a quiet place with plenty of mice, you’ve found it. Nobody here cares about Clans.');
  await say('ravenpaw', 'I could... I could stay here? Really?');
  const c = await choose(['You’ll be safe here, Ravenpaw.', 'One day I’ll tell the Clan the truth. I promise.']);
  if (c === 1) { S.flags.promise = 1; await say('ravenpaw', 'Be careful, Firepaw. Tigerclaw is dangerous. Don’t let him know what you know.'); }
  else await say('ravenpaw', 'Thank you, both of you. I’ll never forget this.');
  await say('graypaw', 'We’ll tell Tigerclaw that you were killed by... um... a very large rabbit.');
  await say('ravenpaw', '...Maybe a dog would be better.');
  S.step = 42;
  await fadeTo('forest', ...tp(36, 10));
  setStep(42);
  await narr('It’s nearly dawn. Hurry back to camp.');
}

export async function borderMeeting() {
  // Graypaw catches up and stands beside you, on whichever side is open.
  S.flags.gpBeside = 1;
  const side = blocked(S.x - 16, S.y) ? 16 : -16;
  scripted.set('graypaw', { x: S.x + side, y: S.y, walking: false, left: side > 0 });
  store.emit();
  await narr('Yellowfang’s trail leads straight to the ShadowClan border. You find her crouched in the marsh grass, her muzzle grim.');
  await say('yellowfang', 'So they sent you, kittypet. Let me guess. They think I killed your medicine cat.');
  const c = await choose(['Did you?', 'I never believed it.']);
  await say('yellowfang', c === 0 ? 'No! Spottedleaf was kind to me. Kinder than anyone in my own Clan.' : 'Hmph. Then you’re the only one.');
  learn('clawface');
  await say('yellowfang', 'I smelled the killer in her den: Clawface, one of Brokenstar’s warriors. He took your kits. Brokenstar wants more young ones to make into fighters.');
  await say('graypaw', 'Then let’s go and get them back!');
  await say('yellowfang', 'Three cats against all of ShadowClan? Fox-brained! ...But I know a way in.');
  S.flags.bpatrol = 1;
  const arriving = walkIn(['bluestar', 'tigerclaw', 'lionheart', 'whitestorm', 'longtail'], 'upright');
  await narr('The marsh grass rustles behind you. Bluestar has followed with a patrol: Tigerclaw, Lionheart, Whitestorm and Longtail.');
  await arriving;
  await say('bluestar', 'Yellowfang. If you speak the truth, lead us. ThunderClan will bring its kits home tonight.');
  await raid();
}

async function raid() {
  delete S.flags.bpatrol; delete S.flags.gpBeside; scripted.delete('graypaw');
  S.step = 60; save(); store.emit();
  await narr('Under cover of darkness you creep toward ShadowClan’s camp, a hollow ringed with thorns. Then the yowling begins.');
  await battle('sc', { night: true, marsh: true, ally: ['graypaw'], intro: 'A ShadowClan warrior springs at you out of the dark!' });
  await narr('Across the clearing, a scarred brown tom stands guard over a cramped den. Inside, tiny voices are mewling.');
  await say('clawface', 'The kittypet! I’ll shred you just like I shredded that soft-hearted medicine cat.');
  const r = await battle('clawface', { night: true, marsh: true, ally: ['graypaw', 'yellowfang'], intro: 'Clawface! Spottedleaf’s killer. For Spottedleaf!' });
  await narr(r === 'win' ? 'Clawface staggers back, then turns and flees into the dark.' : 'Clawface pins you down... but Yellowfang crashes into him, and he flees into the dark.');
  await narr('Then something remarkable happens. All around the clearing, ShadowClan warriors stop fighting. One by one, they turn to face their own leader.');
  await say('sc', 'Enough, Brokenstar. Too many of our kits have died for your ambition. Leave ShadowClan, and never come back.');
  await say('brokenstar', 'You’ll regret this. All of you.');
  await narr('Brokenstar and a handful of his followers vanish into the night.');
  await narr('You find Frostfur’s kits huddled in a thorny den, cold and frightened but alive. Graypaw picks one up by the scruff, very gently.');
  await say('bluestar', 'Yellowfang, you have proved your loyalty to ThunderClan. Will you come back with us, as one of us?');
  await say('yellowfang', 'Hmph. Someone has to stop you lot from eating deathberries.');
  S.step = 70;
  await fadeTo('camp', ...tp(15, 8));
  setStep(70);
  await narr('Back in camp, Frostfur covers her kits in licks. Bluestar is waiting by the Highrock.');
}

/** Where each cat sleeps during the vigil (DENS index). */
const SLEEPS: Record<string, number> = {
  tigerclaw: 0, lionheart: 0, whitestorm: 0, longtail: 0,
  elders: 1, halftail: 1, oneeye: 1,
  frostfur: 2,
  dustpaw: 3, sandpaw: 3, ravenpaw: 3,
  yellowfang: 4, spottedleaf: 4,
};

/** Night falls on the camp: the Clan asleep in its dens, the new warriors sitting vigil below the Highrock. */
async function vigil() {
  store.set({ fading: true });
  await wait(480);
  S.flags.vigil = 1;
  S.x = 15 * 16 + 8; S.y = 8 * 16 + 8; S.dir = 1; eng.playerPose = 'sit';
  const seen: Record<number, number> = {};
  for (const n of npcList()) {
    if (n.id === 'graypaw') { scripted.set(n.id, { x: S.x - 16, y: S.y, walking: false, left: false, pose: 'sit' }); continue; }
    if (n.id === 'bluestar') { scripted.set(n.id, { x: 18 * 16, y: 4 * 16 + 4, walking: false, left: true, pose: 'side' }); continue; }
    const d = DENS[SLEEPS[n.id] ?? 0]!, i = (seen[SLEEPS[n.id] ?? 0] = (seen[SLEEPS[n.id] ?? 0] ?? -1) + 1);
    // Spread each den's sleepers out in a little row in front of it.
    const x = d.x * 16 + ((i % 3) - 1) * 14, y = d.y * 16 + 20 + Math.floor(i / 3) * 10;
    // Tigerclaw doesn't sleep: he sits at the warriors' den, watching.
    scripted.set(n.id, { x, y, walking: false, left: x > S.x, pose: n.id === 'tigerclaw' ? 'sit' : 'side' });
  }
  cam(true);
  store.set({ fading: false });
  await wait(600);
}

export async function ending() {
  // The whole Clan sits for the ceremony, Bluestar on the Highrock.
  for (const n of npcList()) pose(n.id, 'sit');
  await say('bluestar', 'Let all cats old enough to catch their own prey gather beneath the Highrock!');
  await say('bluestar', 'Warriors of StarClan, look down on these two apprentices. They have trained hard, and tonight they risked everything to bring our kits home.');
  await say('bluestar', 'Graypaw, from this moment you will be known as Graystripe.');
  S.flags.graystripe = 1;
  await say('bluestar', 'Firepaw, from this moment you will be known as Fireheart. StarClan honors your courage and your loyalty.');
  S.name = 'Fireheart';
  await narr('The Clan yowls your new names to the sky: “Fireheart! Graystripe!” Even Longtail joins in. Quietly.');
  if (S.flags.told === 'blue') await say('bluestar', 'Fireheart... I have not forgotten what you told me about Sunningrocks. Keep watching.');
  if (S.flags.promise) await narr('You think of Ravenpaw, safe in his barn. One day, you promised. One day.');
  await vigil();
  await narr('That night you sit your silent vigil, as all new warriors must. Above you, Silverpelt glitters. A sweet scent of herbs drifts past.');
  eng.playerPose = 'stand'; // the scent brings you to your paws
  // Spottedleaf, come from StarClan, just beside you.
  S.flags.ghost = 1;
  scripted.set('spottedleaf', { x: S.x + 22, y: S.y - 4, walking: false, left: true, pose: 'sit', ghost: true });
  store.emit();
  await say('spottedleaf', 'Fireheart. Remember: fire will save our Clan. Be strong.');
  delete S.flags.ghost; scripted.delete('spottedleaf'); store.emit();
  await narr('When you turn, there is only starlight. Across the clearing, Tigerclaw is watching you, his amber eyes unreadable.');
  setStep(80);
  store.set({ menu: 'end' });
}

/* ---------- book 2, chapter 1: new apprentices ---------- */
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

export async function apprenticeCeremony() {
  for (const n of npcList()) pose(n.id, 'sit');
  await say('bluestar', 'Cinderkit, Brackenkit, step forward. From this day until you earn your warrior names, you will be Cinderpaw and Brackenpaw.');
  await say('bluestar', 'Fireheart, you are ready for your first apprentice. You will mentor Cinderpaw. Teach her your courage and your quick wits.');
  learn('cinderpaw');
  await narr('A small dark gray she-cat bounds over and touches her nose to yours, her blue eyes blazing with excitement.');
  await say('bluestar', 'Graystripe, you will mentor Brackenpaw.');
  learn('brackenpaw');
  pose('tigerclaw', 'arch');
  await narr('Tigerclaw’s tail lashes. He had wanted Brackenpaw for himself. He says nothing, but his amber eyes follow you.');
  pose('tigerclaw', null);
  for (const n of npcList()) pose(n.id, null);
  await say('cinderpaw', 'Fireheart! Can we go out right now? Can I see the whole territory? Can I fight a fox?');
  const c = await choose(['Slow down! We’ll start at Sandy Hollow.', 'A fox? Let’s start with a mouse.']);
  await say('cinderpaw', c === 0 ? 'Sandy Hollow! That’s where the apprentices train, right? Race you!' : 'A mouse is a start. A big mouse, though.');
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

export async function windclanMission() {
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
