# Books 2 and 3 plan

Status is tracked here: tick a chapter when it is pushed. Build one chapter at a time, push after each.
All dialogue is original; branches change only flavour and trust; steps 0–80 never change.
Hard moments (Silverstream's death, Tigerclaw's attack) are written gently, at the level of Spottedleaf's death in book 1.

## Book 2, *Fire and Ice* (steps 100–180)
Starts from the book 1 end screen ("Begin Book 2"). Sandpaw and Dustpaw are warriors now (Sandstorm, Dustpelt).

- [x] **Ch 1 · New apprentices (100–103).** Dawn after the vigil. Bluestar makes Cinderpaw your apprentice and Brackenpaw Graystripe's (Tigerclaw bristles).
  - 100 Talk to Bluestar (ceremony) · 101 Take Cinderpaw to Sandy Hollow (she follows you) · 102 Hunt with Cinderpaw · 103 Report to Bluestar → she sends you and Graystripe to find WindClan.
- [ ] **Ch 2 · Bringing WindClan home (110–1xx).** New **moor** map (WindClan's empty camp), and the Thunderpath tunnel. Find WindClan's scent past Highstones, meet Tallstar's group, escort them home across the Thunderpath.
- [ ] **Ch 3 · The river (120–).** New **river/RiverClan border** map. Graystripe falls in; Silverstream saves him. Graystripe starts sneaking off. You cover for him.
- [ ] **Ch 4 · Leaf-bare (130–).** Hunger, the Gathering, Fireheart worried about Graystripe; Tigerclaw's influence; Cinderpaw's eagerness.
- [ ] **Ch 5 · The attack on WindClan (150–).** ShadowClan and RiverClan move on WindClan; ThunderClan goes to help. Battle on the moor.
- [ ] **Ch 6 · Tigerclaw's plot (170–180).** Cinderpaw is hurt on the Thunderpath (meant for Bluestar). She becomes Yellowfang's apprentice. Book end screen.

## Book 3, *Forest of Secrets* (steps 200–280)
- [ ] **Ch 1 · Silverstream (200–).** Silverstream's kits are coming; flood season. Written gently: she dies; the kits live and go with Graystripe's choice.
- [ ] **Ch 2 · Graystripe leaves (220–).** He goes to RiverClan with his kits; friendship choices affect flavour only.
- [ ] **Ch 3 · Ravenpaw's story (240–).** Trip to Barley's barn; Ravenpaw finally tells the whole truth about Redtail.
- [ ] **Ch 4 · Mothermouth / Highstones (250–).** Cave map. Bluestar shares tongues with StarClan.
- [ ] **Ch 5 · Tigerclaw's attack (260–280).** Tigerclaw and rogues attack Bluestar in her den; you stop him; he is exiled. Fireheart becomes deputy. Book end screen.

## How to add a chapter
New file `src/game/story/bookN/chM.ts` exporting a step table (see `steps.ts` for every field), added to `books()` in `steps.ts`. Keep the chapter's scenes in that file.

## New pieces needed (as they come up)
- Maps: moor, river, Thunderpath tunnel, Highstones cave. `MapId`, `LINKS` in `progress.ts`, spawns in tests and `DevBar`.
- Cats/palettes: Cinderpaw, Brackenpaw (done); Tallstar, Onewhisker, Mudclaw, Silverstream, Crookedstar, Darkstripe, Mistyfoot, Stonefur…
- Tests: extend `tests/story.test.ts` with each chapter (the dev toolbar and chapter titles come from the step tables).
