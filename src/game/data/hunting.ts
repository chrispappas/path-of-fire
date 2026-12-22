// Hunting skills, in the order you learn them. Each comes to you at a level, as something a Clanmate once told you.
export type HuntSkill = 'crouch' | 'wind' | 'longleap' | 'quickpaws' | 'climb';
/** from: whose lesson it is (a CATS id). d: what it does in a hunt. */
export interface Skill { id: HuntSkill; n: string; lvl: number; from: string; lesson: string; d: string }

export const HUNT_SKILLS: Skill[] = [
  { id: 'crouch', n: 'Hunter’s Crouch', lvl: 2, from: 'lionheart', lesson: 'Weight on your haunches. Feel for each leaf before you press it down.', d: 'You cross dry leaves slowly, without a sound.' },
  { id: 'wind', n: 'Scent the Wind', lvl: 3, from: 'whitestorm', lesson: 'Wait until the wind blows in your face. It carries your scent away, and your pawsteps with it.', d: 'See the gusts. While the wind blows toward you, you can’t be heard and are hard to notice.' },
  { id: 'longleap', n: 'Long Leap', lvl: 4, from: 'graypaw', lesson: 'It’s all in the back legs! Bunch up tight, then let go all at once.', d: 'Pounce faster and from farther away.' },
  { id: 'quickpaws', n: 'Quick Paws', lvl: 5, from: 'sandpaw', lesson: 'You missed. So what? Your paws are still moving. Use them!', d: 'Miss, and you get one more try. You can even swipe a bird out of the air.' },
  { id: 'climb', n: 'Climb', lvl: 6, from: 'bluestar', lesson: 'A squirrel thinks the tree belongs to it. Dig in your claws and prove it wrong.', d: 'Chase an escaping squirrel up its tree.' },
];
