# Books 2 and 3 plan

Status is tracked here: tick a chapter when it is pushed. Build one chapter at a time, push after each.
All dialogue is original; branches change only flavour and trust; steps 0–80 never change.
Hard moments (Silverstream's death, Tigerclaw's attack) are written gently, at the level of Spottedleaf's death in book 1.

## Book 2, *Fire and Ice* (steps 100–180)
Starts from the book 1 end screen ("Begin Book 2"). Sandpaw and Dustpaw are warriors now (Sandstorm, Dustpelt).

- [x] **Ch 1 · New apprentices (100–103).** Dawn after the vigil. Bluestar makes Cinderpaw your apprentice and Brackenpaw Graystripe's (Tigerclaw bristles).
  - 100 Talk to Bluestar (ceremony) · 101 Take Cinderpaw to Sandy Hollow (she follows you) · 102 Hunt with Cinderpaw · 103 Report to Bluestar → she sends you and Graystripe to find WindClan.
- [x] **Ch 2 · Bringing WindClan home (110–115).** New **moor** map (north of Fourtrees): WindClan's empty camp, and the Thunderpath tunnel where WindClan shelters.
  - 110 Head onto the moor (Graystripe follows) · 111 Search the old camp · 112 Follow the scent to the tunnel (Deadfoot challenges; fight or talk) · 113 Catch prey for the kits · 114 Lead WindClan home (they follow) · 115 Report to Bluestar (Graystripe staring at the river).
- [x] **Ch 3 · The river (120–124).** Uses the forest's river at Sunningrocks (no new map needed).
  - 120 Patrol Sunningrocks: Graystripe falls through the ice, Silverstream pulls him out · 121 Back to camp · 122 Find Graystripe with Silverstream at dusk (keep his secret or warn him) · 123 Hunt for two and face Tigerclaw's questions · 124 Talk to Graystripe.
- [ ] **Ch 4 · Leaf-bare (130–).** Hunger, the Gathering, Fireheart worried about Graystripe; Tigerclaw's influence; Cinderpaw's eagerness.
- [x] **Ch 4 · Leaf-bare (130–134).** Hunger, feeding the nursery, first Gathering as a warrior (Crookedstar accuses; Tigerclaw whispers with ShadowClan).
- [x] **Ch 5 · The attack on WindClan (140–143).** ShadowClan and RiverClan move on WindClan; ThunderClan goes to help. Battle on the moor.
- [x] **Ch 6 · Tigerclaw's plot (150–154).** Cinderpaw is hurt on the Thunderpath (meant for Bluestar). She becomes Yellowfang's apprentice. Book end screen.

## Book 3, *Forest of Secrets* (steps 200–280)
- [x] **Ch 1 · Silverstream (200–203).** Silverstream's kits are coming; flood season. Written gently: she dies; the kits live and go with Graystripe's choice.
- [x] **Ch 2 · Graystripe leaves (210–213).** He goes to RiverClan with his kits; friendship choices affect flavour only.
- [x] **Ch 3 · Ravenpaw's story (220–222).** Trip to Barley's farm (moor, through the tunnel); Ravenpaw finally tells the whole truth about Redtail.
- [x] **Ch 4 · Mothermouth / Highstones (230–233).** Cave map `highstones`, north off the moor. Bluestar shares tongues with StarClan.
- [x] **Ch 5 · Tigerclaw's attack (240–244).** Tigerclaw and rogues attack Bluestar in her den; you stop him; he is exiled. Fireheart becomes deputy. Book end screen.

## Seasons
Set `season` on the step where it changes (it carries forward). So far: book 1 greenleaf, leaf-fall from step 30; book 2 leaf-fall from 100, leaf-bare from 120. Book 2 ch 5–6 should reach newleaf; book 3 runs newleaf → greenleaf.

## How to add a chapter
New file `src/game/story/bookN/chM.ts` exporting a step table (see `steps.ts` for every field), added to `books()` in `steps.ts`. Keep the chapter's scenes in that file.

## New pieces needed (as they come up)
- Maps: moor (done), Highstones cave; a RiverClan-side map later if needed. A new map needs: a Tiled file in `src/game/tiled/` with design notes (see "Editing maps" in `CLAUDE.md`), `MapId` + import in `maps.ts`, any new tiles in `tileset.ts` and `tiles.ts`, `MARKERS` and `EXITS` in `world.ts`, spawns in the test and `DevBar`.
- Cats/palettes: Cinderpaw, Brackenpaw, Tallstar, Deadfoot, Onewhisker, Morningflower, Silverstream (done); Mudclaw, Crookedstar, Darkstripe, Mistyfoot, Stonefur…
- Tests: extend `tests/story.test.ts` with each chapter (the dev toolbar and chapter titles come from the step tables).

## Book 4, *Rising Storm* (steps 300–)
Fireheart is deputy. Greenleaf into a drought. Hard moments (the fire, Yellowfang's death) written gently.
- [x] **Ch 1 · The new deputy (300–302).** Organise patrols; visit Princess at the garden fence; she gives you Cloudkit; the Clan grumbles.
- [x] **Ch 2 · Cloudpaw (310–313).** Cloudpaw's training; he sneaks back to Twolegs for food and is carried off in a Twoleg monster.
- [x] **Ch 3 · Bluestar's fear (320–322).** Bluestar trusts no one; the dog-scent near Snakerocks (setup for book 5).
- [x] **Ch 4 · Fire (330–334).** Drought; fire sweeps the forest and camp; you lead the Clan to the river; Yellowfang stays behind and is lost (gently).
- [x] **Ch 5 · Tigerstar (340–342).** At the Gathering, ShadowClan's new leader is revealed: Tigerclaw, now Tigerstar. Book end screen.

Book 4 chapters 2–5 live together in `story/book4/rest.ts`.

## Book 5, *A Dangerous Path* (steps 400–435), all in `story/book5.ts`
Newleaf. Hard moments (Brindleface, Bluestar's death) written gently.
- [x] **Ch 1 · Cloudpaw comes home (400–402).** You and Sandstorm search past the garden and find him.
- [x] **Ch 2 · Brindleface (410–412).** Found dead near Snakerocks; a trail of rabbits leads toward camp. Pack, pack.
- [x] **Ch 3 · Bluestar's war (420–422).** She marches on WindClan at Fourtrees; you step between; Tallstar and Bluestar stand down.
- [x] **Ch 4 · The pack (430–435).** You lead the dogs to the gorge; Bluestar knocks the lead dog over and falls; Mistyfoot and Stonefur pull her out; she names you leader-to-be and dies. Book end.
