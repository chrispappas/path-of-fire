// Cutscenes and story events: what happens when you catch prey, enter camp, or reach a place.
import { battle } from '../battle';
import { cam, eng, fadeTo } from '../engine';
import { hunt } from '../hunt';
import { blocked } from '../movement';
import { PLACES, choose, questions, gainXP, learn, learnLore, learnMove, learnSkill, narr, say, setStep } from '../progress';
import { S, save } from '../state';
import { VW, tp, wait } from '../util';
import { here } from './steps';
import { CARRY_MAX, DENS, PREY, caches, carrying, npcHome, npcList, scripted, setCaches, world, type Cache, type Herb, type Npc, type Prey } from '../world';
import { store } from '../../ui/store';

/* ---------- hunting ---------- */
export async function stalk(p: Prey) {
  const name = PREY[p.kind].n;
  await learnSkill();
  if (!(await hunt(p.kind, !!here().tutorialHunt))) {
    const how = p.kind === 'squirrel' ? 'races off through the branches' : p.kind === 'thrush' || p.kind === 'blackbird' ? 'flaps away through the trees' : 'bolts into the undergrowth';
    await narr(`The ${name} ${how}! You’ll have to find it again.`);
    p.x += (Math.random() - 0.5) * 60; p.y += (Math.random() - 0.5) * 40;
    if (blocked(p.x, p.y)) { p.x = S.x + 20; p.y = S.y; }
    return;
  }
  world.prey.splice(world.prey.indexOf(p), 1);
  await gainXP(5);
  const caught = here().caught;
  return caught ? caught(name) : keepCatch(name);
}

/** Any other catch: carry it if your jaws have room, otherwise bury it to fetch later. */
async function keepCatch(name: string) {
  if (S.step < 10) return narr(`You caught a ${name}!`);
  if (carrying() < CARRY_MAX) {
    S.flags.carry = carrying() + 1;
    return narr(`You caught a ${name}! You carry it in your jaws (${carrying()}/${CARRY_MAX}). Take it to the fresh-kill pile in camp.`);
  }
  bury(name);
  return narr(`You caught a ${name}, but your jaws are full. You scrape earth over it to fetch later.`);
}

/** Bury fresh-kill where you stand. */
export function bury(name: string) {
  setCaches([...caches(), { map: S.map, x: S.x, y: S.y + 4, name }]);
  store.emit();
}

/** Dig up buried fresh-kill, if you can carry it. */
export async function digUp(c: Cache) {
  if (carrying() >= CARRY_MAX) return narr(`Your jaws are full (${CARRY_MAX}/${CARRY_MAX}). Drop off what you’re carrying first.`);
  setCaches(caches().filter((x) => !(x.map === c.map && x.x === c.x && x.y === c.y)));
  S.flags.carry = carrying() + 1;
  store.emit();
  return narr(`You dig up the ${c.name} and pick it up (${carrying()}/${CARRY_MAX}).`);
}

/** Pick a wild herb. */
export async function pickHerb(h: Herb) {
  world.herbs.splice(world.herbs.indexOf(h), 1);
  S.herbs++;
  store.emit();
  return narr(`You find some ${h.name} and carefully nip off a few leaves. (Herbs: ${S.herbs})`);
}

/** The fresh-kill pile: drop off whatever you're carrying (step tables may want it for something else first). */
export async function freshKillPile() {
  const n = carrying();
  if (!n) return false;
  delete S.flags.carry;
  await narr(n === 1 ? 'You drop your catch on the fresh-kill pile.' : `You drop ${n} pieces of fresh-kill on the pile. The Clan will eat well.`);
  await gainXP(2 * n);
  return true;
}

export async function spar() {
  await say('graypaw', 'Don’t hold back, Firepaw! I won’t!');
  const r = await battle('graypaw2', { spar: true, intro: 'A friendly spar: claws sheathed, paws soft. Knock him over, don’t hurt him!' });
  await say('lionheart', r === 'win' ? 'Well fought. You’re a quick learner.' : 'Not bad. Next time, use your weight. Graypaw’s heavier but you’re faster.');
}

export async function chores() {
  await say('bluestar', 'Firepaw! The elders have had nothing to eat since dawn. Go out and hunt for them. Three pieces of prey should do.');
  setStep(30);
}

/* ---------- chapter 1 ---------- */
export async function ch1Catch() {
  await say('me', 'I caught it! My very first catch. It tastes like... the forest.');
  S.flags.gpMet = 1;
  pose('graypaw', 'arch');
  await narr('Before you can take a second bite, something heavy slams into you from the bracken!');
  const r = await battle('graypaw', { intro: 'A gray blur with teeth and claws! Fight back!' });
  pose('graypaw', null);
  await say('graypaw', r === 'win' ? 'Okay, okay! Ow. You fight pretty well for a kittypet. Really well, actually.'
    : 'Ha! Got you! Don’t look so worried, my claws were sheathed. You’re not bad for a kittypet.');
  await say('graypaw', 'I’m Graypaw. I’m training to be a warrior of ThunderClan. You’re lucky it was me who found you, not a real warrior.');
  await questions([
    ['What’s a kittypet?', async () => {
      learnLore('kittypet');
      await say('graypaw', 'You! A kittypet is a cat who lives with Twolegs and eats their mushy food. Clan cats hunt for themselves.');
    }],
    ['What’s ThunderClan?', () => say('graypaw', 'Only the best Clan in the forest! There are four Clans: ThunderClan, RiverClan, WindClan and ShadowClan. We each have our own territory, and we defend it.')],
    ['I didn’t know these woods belonged to anyone.', () => say('graypaw', 'Everything from here to the river is ThunderClan territory. You’re standing on it. And you just caught one of our mice.')],
    ['What’s a warrior apprentice?', () => say('graypaw', 'A cat in training. You get a mentor, who teaches you to hunt and fight. When you’re ready, the leader gives you your warrior name. Mine’s going to be something heroic.')],
    ['You fight well too.', async () => { S.friend++; await say('graypaw', 'Really? Thanks! Don’t tell my mentor I said this, but you nearly had me.'); }],
  ], 'Nice to meet you, Graypaw.');
  S.flags.bsMet = 1;
  await narr('Two more cats step silently out of the shadows. One is a huge golden tom with a mane like a lion’s. The other is a blue-gray she-cat with a silver muzzle.');
  await say('lionheart', 'Graypaw! What are you doing chatting with an intruder?');
  await say('graypaw', 'He’s no threat, Lionheart. He’s a kittypet from the Twoleg houses. He fights pretty well though.');
  await say('bluestar', 'I know. I’ve been watching.');
  await say('bluestar', 'I am Bluestar, leader of ThunderClan. I have seen you before, staring into the woods from your fence. You have courage, and you hunt well for a cat who has never needed to.');
  await say('bluestar', 'ThunderClan needs more warriors. Would you like to train with us, and become a warrior of ThunderClan?');
  await say('lionheart', 'Bluestar! A kittypet?');
  await say('bluestar', 'Clan life is hard. Some cats will never welcome you. You would leave your Twolegs and your soft bed for ever. But you would live by the warrior code, under the stars.');
  await questions([
    ['Twolegs?', async () => {
      learnLore('twoleg');
      await say('bluestar', 'The ones you live with. They walk on two legs, build their nests of stone and drive roaring monsters along the Thunderpath. Clan cats keep well away from them.');
    }],
    ['What is the warrior code?', () => say('bluestar', 'The rules every Clan cat lives by. Defend your Clan, even with your life. Feed the Clan before yourself. Respect your elders, and the borders of others.')],
    ['Under the stars?', async () => {
      learnLore('starclan');
      await say('bluestar', 'Our warrior ancestors watch over us from Silverpelt, the band of stars across the night sky. We call them StarClan.');
    }],
    ['Why me?', () => say('bluestar', 'Because you looked at the forest the way a hungry cat looks at prey. And because sometimes StarClan sends a sign, and a leader must be wise enough to listen.')],
  ], 'I understand.');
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
  await joinClan();
}

/* ---------- entering camp ---------- */
/** Arriving on a map: whatever the current step does there. */
export async function onEnter() {
  await here().enter?.[S.map]?.();
}

/** Chapter 2: the Clan meeting where you get your apprentice name. */
export async function joinClan() {
  await narr('The ThunderClan camp lies in a rocky hollow, hidden behind a wall of bracken and bramble. Cats are everywhere: dozing in the sun, sharing tongues, carrying prey to a pile in the clearing.');
  await say('bluestar', 'Let all cats old enough to catch their own prey gather beneath the Highrock for a Clan meeting!');
  await narr('Eyes turn toward you. Some are curious. Some are cold.');
  await say('bluestar', 'I have brought a newcomer. This young cat wishes to train as a ThunderClan apprentice.');
  pose('longtail', 'arch');
  await say('longtail', 'A kittypet? Look at his collar! He stinks of Twolegs. ThunderClan doesn’t need soft-bellied house cats.', 'Pale tabby');
  const c = await choose(['I’m not soft. Want to find out?', 'Say nothing and look away.']);
  if (c === 0) await say('longtail', 'Brave words, kittypet!', 'Pale tabby');
  else await narr('You try to ignore him, but the pale tabby leaps from the crowd, claws gleaming!');
  const r = await battle('longtail', { intro: 'Longtail lunges! The whole Clan is watching.' });
  pose('longtail', null);
  await narr('In the scuffle, the tabby’s claws hook your collar. With a snap it tears free and drops into the dust.');
  await say('longtail', r === 'win' ? '...Lucky blow. Don’t think this changes anything.' : 'See? Soft as a mouse’s belly.', 'Pale tabby');
  S.known.longtail = 1; learn('longtail');
  await say('bluestar', 'Enough, Longtail. Look, the newcomer has lost his Twoleg collar. Let StarClan see that he has left his old life behind him.');
  learnLore('starclan');
  await store.play('ember');
  await say('bluestar', 'From this moment, this apprentice will be known as Firepaw, for his pelt shines like fire in the sun.');
  S.name = 'Firepaw';
  await narr('The Clan murmurs your new name. Graypaw yowls it loudest of all: “Firepaw! Firepaw!”');
  await say('bluestar', 'I will mentor Firepaw myself.');
  await narr('A ripple of surprise runs through the Clan. The leader has not taken an apprentice in many moons.');
  await say('bluestar', 'You fought with heart, Firepaw. Next time, puff up your fur and hiss first. An enemy who hesitates is half beaten.');
  await learnMove('hiss');
  await narr('Explore the camp and meet your new Clanmates. Tap a cat to talk, or tap a den to look at it.');
  setStep(11);
}

/** Back from Fourtrees (step 42): Spottedleaf is dead and the kits are gone. */
export async function campInMourning() {
  await narr('As you push through the gorse tunnel, the camp is silent. Too silent. Cats huddle in the clearing with their fur on end.');
  await say('whitestorm', 'Firepaw. It’s Spottedleaf. She’s dead. Killed in her own den.');
  await narr('From the nursery comes a terrible wail. Frostfur’s kits are gone. Stolen.');
  learn('frostfur');
  await say('tigerclaw', 'And the prisoner has vanished! The ShadowClan cat did this. I said we should have killed her when we had the chance!');
  const c = await choose(['Yellowfang wouldn’t do this. I know her.', 'I... don’t know what to believe.']);
  if (c === 0) { S.trust++; await say('tigerclaw', 'You know her? A kittypet’s soft heart, fooled by a rogue.'); }
  await say('bluestar', 'Firepaw, you know Yellowfang better than any of us. Find her. Graypaw, go with him. If she is guilty, bring her back to face the Clan.');
  await narr('Before you leave, you crouch beside Spottedleaf. She still smells of herbs and sunshine. Whoever did this will answer for it.');
  await narr('Yellowfang’s scent leads to the dirtplace behind the nursery, and out through the ferns: a back way out of camp that hardly any cat uses.');
  S.flags.backway = 1;
  await narr('From there it runs toward the ShadowClan border in the south-west.');
  setStep(50);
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

/** Chapter 1: the first scent of the forest. */
export async function enterWoods() {
  await narr('The scent of the forest washes over you: leaf-mould, damp earth... and something small and warm. Mouse.');
  await narr('Tip: tap the mouse, or walk up to it and press Space, to start stalking.');
  setStep(2);
}

/** Chapter 3: Lionheart's tour, one stop at a time. */
export async function tourStop(id: string) {
  if (S.visited[id]) return;
  S.visited[id] = 1; learnLore(id);
  await TOUR[id]!();
  if (PLACES.every((p) => S.visited[p])) {
    await narr('You’ve seen the whole territory. Your paws ache, but your heart is full. Head back to camp.');
    await narr('Ravenpaw looked like he wanted to tell you something. Find him in camp.');
    setStep(21);
  }
  store.emit();
}

/** Reaching a named place: whatever the current step does there. */
export async function onMarker(id: string) {
  await here().places?.[id]?.();
}

/** Hold a cat in a pose where it stands right now (null lets it go back to normal). */
export function pose(id: string, p: 'arch' | 'side' | 'sit' | null) {
  if (!p) { scripted.delete(id); store.emit(); return; }
  const n = npcList().find((c) => c.id === id);
  if (!n) return;
  scripted.set(id, { x: n.x, y: n.y, walking: false, left: S.x < n.x, pose: p });
  store.emit();
}

/** Cats walk in together from just past one edge (or the top-right corner) of the screen to their spots. */
export async function walkIn(ids: string[], from: 'left' | 'right' | 'upright' = 'right', ms = 1800) {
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

/** Run the player to a point (pixels) during a scene, walking animation and all. */
export async function runTo(x: number, y: number, ms = 600) {
  const x0 = S.x, y0 = S.y;
  if (x !== x0) S.dir = x > x0 ? 1 : -1;
  eng.scriptWalk = true;
  for (let t = 0; t <= ms; t += 16) {
    const k = Math.min(1, t / ms);
    S.x = x0 + (x - x0) * k; S.y = y0 + (y - y0) * k; eng.anim += 0.016;
    await wait(16);
  }
  eng.scriptWalk = false;
}

/** Walk a cat from where it stands to a point (pixels), then hold it there facing the way it walked. Release with pose(id, null). */
export async function moveTo(id: string, x: number, y: number, ms = 800, end: Npc['pose'] = 'stand') {
  const n = npcList().find((c) => c.id === id);
  if (!n) return;
  const left = x < n.x;
  for (let t = 0; t <= ms; t += 16) {
    const k = Math.min(1, t / ms);
    scripted.set(id, { x: n.x + (x - n.x) * k, y: n.y + (y - n.y) * k, walking: k < 1, left, pose: k < 1 ? 'stand' : end });
    store.emit();
    await wait(16);
  }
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

/** Chapter 4's end: ShadowClan raids the camp, and Lionheart dies defending it. Tigerclaw becomes deputy. */
export async function lionheartFalls() {
  await narr('Then, one grey dawn, a yowl splits the camp. ShadowClan warriors pour through the gorse tunnel!');
  await battle('sc', { intro: 'A ShadowClan warrior leaps at you across the clearing!' });
  await narr('The raiders are driven back into the forest. But by the Highrock, a golden shape lies still in the dust.');
  await say('graypaw', 'Lionheart? Lionheart, get up! He’s... he was my mentor. He was teaching me the hunting crouch only yesterday.');
  await say('bluestar', 'Lionheart has gone to hunt with StarClan. He fought for this Clan to the very end.');
  await narr('The Clan sits vigil over Lionheart until moonhigh, pressing their noses into his thick fur one last time.');
  await say('bluestar', 'I say these words before the body of Lionheart, so that his spirit may hear and approve my choice. Tigerclaw will be the new deputy of ThunderClan.');
  await narr('Tigerclaw dips his great head. For a heartbeat his amber eyes find yours, and something in them glitters.');
  S.flags.tigerDeputy = 1;
}

/** Step 41: Fourtrees, then north onto the moor. */
export async function ravenpawAtFourtrees() {
  if (S.flags.moor) return;
  S.flags.moor = 1;
  await narr('You reach the great oaks of Fourtrees. Ravenpaw’s eyes are wide in the moonlight.');
  await say('graypaw', 'Barley’s barn is across WindClan’s old moor, past the Thunderpath. Stay close. Nothing lives up there now.');
  await narr('Head north onto the moor and find Barley’s barn.');
  store.emit();
}

export async function ravenpawEscapes() {
  if (!S.flags.moor) return;
  learn('barley');
  await narr('The Twoleg barn looms in the moonlight. The smell of mice is so strong you can almost taste it. A black-and-white cat pads out to meet you.');
  S.flags.barley = 1; store.emit();
  await say('barley', 'Visitors? I’m Barley. If you’re looking for a quiet place with plenty of mice, you’ve found it. Nobody here cares about Clans.');
  await say('ravenpaw', 'I could... I could stay here? Really?');
  const c = await choose(['You’ll be safe here, Ravenpaw.', 'One day I’ll tell the Clan the truth. I promise.']);
  if (c === 1) { S.flags.promise = 1; await say('ravenpaw', 'Be careful, Firepaw. Tigerclaw is dangerous. Don’t let him know what you know.'); }
  else await say('ravenpaw', 'Thank you, both of you. I’ll never forget this.');
  await say('graypaw', 'We’ll tell Tigerclaw that you were killed by... um... a very large rabbit.');
  await say('ravenpaw', '...Maybe a dog would be better.');
  await narr('Ravenpaw pads into the barn after Barley. At the door he turns back once, and his tail lifts high. Then he’s gone.');
  delete S.flags.barley; S.flags.hs = 1;
  await say('graypaw', 'Done. Now we’d better catch up with Bluestar before she wonders where we’ve been. Highstones is due north.');
  store.emit();
}

/** Step 41's end: Bluestar shares tongues with StarClan at the Moonstone while you keep watch. */
export async function moonstoneVisit() {
  if (!S.flags.hs) return;
  learnLore('highstones');
  await narr('The tunnel opens into a cave. Moonlight pours through a hole in the roof onto a great stone that blazes like frozen starlight. Bluestar is already here.');
  await say('bluestar', 'You took your time. Every apprentice must see the Moonstone before becoming a warrior. Sit, and keep watch while I share tongues with StarClan.');
  await narr('She looks at your muddy paws, and at the empty space where Ravenpaw should be. But she says nothing.');
  const b = npcList().find((n) => n.id === 'bluestar');
  if (b) { scripted.set('bluestar', { x: b.x, y: b.y, walking: false, left: false, pose: 'side' }); store.emit(); }
  await narr('Bluestar lies down and touches her nose to the stone. Her eyes close. Graypaw presses against your side, hardly daring to breathe.');
  await narr('In the silence, you smell herbs and sunshine, and a soft voice says your name. Then, sharply: “Hurry home, Firepaw.”');
  pose('bluestar', 'sit');
  await say('bluestar', 'StarClan was troubled tonight. They showed me blood among the herbs. We must go home, quickly.');
  const c = await choose(['I heard something too. A voice that smelled of herbs.', 'What does it mean?']);
  await say('bluestar', c === 0 ? 'Then StarClan speaks to you as well, young one. Remember that.' : 'I don’t know yet. I fear we will find out soon enough.');
  scripted.delete('bluestar');
  delete S.flags.moor; delete S.flags.hs;
  await gainXP(10);
  S.step = 42;
  await fadeTo('forest', ...tp(36, 10));
  setStep(42);
  await narr('You run home through the night, Bluestar in the lead. It’s nearly dawn. Hurry back to camp.');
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
  // The patrol sets off together, deeper into the marsh toward ShadowClan's camp, and the night swallows them.
  const cats = npcList().filter((n) => ['bluestar', 'tigerclaw', 'whitestorm', 'longtail', 'yellowfang', 'graypaw'].includes(n.id));
  await narr('Yellowfang slips ahead into the marsh grass. The patrol falls in behind her, low and silent.');
  await Promise.all([runTo(S.x - 30, S.y + 70, 1800), ...cats.map((n, i) => moveTo(n.id, S.x - 50 + (i % 3) * 18, S.y + 60 + ((i / 3) | 0) * 14, 1800))]);
  delete S.flags.bpatrol; delete S.flags.gpBeside; scripted.delete('graypaw');
  for (const n of cats) scripted.delete(n.id);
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
