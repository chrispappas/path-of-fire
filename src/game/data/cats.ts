// Every cat that can speak. `d` is the lore-book entry; cats without one never appear there.
export interface Cat { n: string; pal: string; d?: string }

export const CATS: Record<string, Cat> = {
  me: { n: 'Rusty', pal: 'rusty' },
  smudge: { n: 'Smudge', pal: 'smudge', d: 'A plump black-and-white kittypet from the house next door. Loyal, a bit lazy, and deeply devoted to his food bowl.' },
  graypaw: { n: 'Graypaw', pal: 'graypaw', d: 'A long-furred gray apprentice with a huge appetite and an even bigger heart. Your first friend in the forest.' },
  bluestar: { n: 'Bluestar', pal: 'bluestar', d: "Leader of ThunderClan. A blue-gray she-cat with a silver muzzle and eyes that seem to see further than other cats'. She chose to mentor you herself." },
  lionheart: { n: 'Lionheart', pal: 'lionheart', d: "A golden warrior with a thick mane of fur, patient and wise. Graypaw's mentor." },
  tigerclaw: { n: 'Tigerclaw', pal: 'tigerclaw', d: 'A huge dark brown tabby, scarred from many battles. The Clan admires his strength. Ravenpaw is terrified of him.' },
  ravenpaw: { n: 'Ravenpaw', pal: 'ravenpaw', d: 'A skinny black apprentice with a white chest. Jumpy and nervous ever since the battle at Sunningrocks.' },
  spottedleaf: { n: 'Spottedleaf', pal: 'spottedleaf', d: "ThunderClan's gentle medicine cat, a dappled tortoiseshell who heals with herbs and shares dreams with StarClan." },
  longtail: { n: 'Longtail', pal: 'longtail', d: 'A pale tabby warrior with dark stripes. He thinks a kittypet will never belong in a Clan.' },
  whitestorm: { n: 'Whitestorm', pal: 'whitestorm', d: "A big white warrior, steady and fair. Sandpaw's mentor." },
  sandpaw: { n: 'Sandpaw', pal: 'sandpaw', d: 'A pale ginger apprentice with a sharp tongue and sharper claws.' },
  dustpaw: { n: 'Dustpaw', pal: 'dustpaw', d: 'A brown tabby apprentice who would rather swallow a thorn than admit a kittypet can hunt.' },
  elders: { n: 'Smallear', pal: 'elder', d: 'The elders (Smallear, Halftail and One-eye) have served the Clan all their lives. Now apprentices bring them fresh-kill, and they repay the Clan with stories.' },
  halftail: { n: 'Halftail', pal: 'halftail' },
  oneeye: { n: 'One-eye', pal: 'oneeye' },
  yellowfang: { n: 'Yellowfang', pal: 'yellowfang', d: "A matted dark gray she-cat with a broad flat face and fierce orange eyes. Once ShadowClan's medicine cat, now a cat without a Clan." },
  frostfur: { n: 'Frostfur', pal: 'frostfur', d: 'A beautiful white queen. She lives in the nursery with her kits.' },
  clawface: { n: 'Clawface', pal: 'clawface', d: 'A battle-scarred ShadowClan warrior, loyal to Brokenstar.' },
  brokenstar: { n: 'Brokenstar', pal: 'brokenstar', d: "ShadowClan's cruel leader. He drove WindClan from its home and makes kits fight before they are ready." },
  redtail: { n: 'Redtail', pal: 'redtail', d: "ThunderClan's deputy. He died at the battle of Sunningrocks a moon before you arrived. The Clan still mourns him." },
  barley: { n: 'Barley', pal: 'barley', d: 'A friendly black-and-white loner who lives in a barn near Highstones, where mice are plentiful and nobody fights over borders.' },
  cinderpaw: { n: 'Cinderpaw', pal: 'cinderpaw', d: 'A fluffy dark gray she-cat with bright blue eyes, your first apprentice. She asks a hundred questions a day and wants to try everything at once.' },
  brackenpaw: { n: 'Brackenpaw', pal: 'brackenpaw', d: "Cinderpaw's brother, a golden-brown tabby. Steadier than his sister, and Graystripe's first apprentice." },
  sc: { n: 'ShadowClan warrior', pal: 'shadow' },
};
