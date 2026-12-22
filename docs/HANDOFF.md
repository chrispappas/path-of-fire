# Handoff: where Path of Fire stands

Read `CLAUDE.md` first for the layout and rules. This file covers what's done, what's open, and how the work has been done.

## Working agreements
- Push straight to `main`. Cloudflare Workers auto-deploys it.
- **Never commit `wrangler.jsonc`.** It holds a local, uncommitted edit by the owner. Stage with `git add src tests docs tools`, never `git add -A`.
- Commit messages end with a `Co-Authored-By: Claude …` line.
- Before committing, run `npm run typecheck` and `npm test` (book 1 twice, every chapter, map reachability, and the map files).
- Check visual changes in the browser at phone size (`resize_window` mobile), then reset the viewport to desktop.
- A dev server is usually already running on http://localhost:5175. Vite refuses to start a second one.
- Dev tools: the DevBar under the game jumps between steps. Turn it on in production with Menu → Settings → dev tools. In dev, `window.PF` exposes the state and story functions.

## Story status
Books 1–6 are complete and playable to each book's end screen. Step ranges:

| Book | Steps | Files |
|---|---|---|
| 1 Into the Wild | 0–80 | `story/book1.ts`, `story/scenes.ts` |
| 2 Fire and Ice | 100–154 | `story/book2/ch1.ts`–`ch6.ts` |
| 3 Forest of Secrets | 200–244 | `story/book3/ch1.ts`–`ch5.ts` |
| 4 Rising Storm | 300–342 | `story/book4/ch1.ts`, `story/book4/rest.ts` |
| 5 A Dangerous Path | 400–435 | `story/book5.ts` |
| 6 The Darkest Hour | 500–542 | `story/book6.ts` |

- `docs/books-2-3-plan.md` records the actual step numbers for books 2–5.
- To add a book:
  1. Add it to `books()` in `steps.ts`.
  2. Write a `bookN()` start function, modelled on `book5()`.
  3. Add a "Begin Book N" button and an end-screen title/text to `src/ui/Menu.tsx`.
  4. Give cats who move their spots in `NPCS` (`world.ts`).
  5. Add a test to `tests/story.test.ts`.
- Name changes over time: `catName` in `progress.ts`. Sprite size over time: `catSize`. The big cats are listed in `BIG`.
- Step field `away: [...]` hides cats from their usual `NPCS` spots during a scene.

## Recently added systems
- **Battle animations** (`battleart.ts`, `catart.ts`): every move, hit, dodge, win and loss is acted out by the hunting game's jointed cat, on the current map's scenery. Damage lands when the blow does (`TIMING` in `battle.ts`).
- **Cat sizes** (`sprites.ts` `CUT`/`shrink` and `GROW`/`grow`): kit, apprentice, adult and big. Big cats get their own wider, deeper grid (no scaling). `drawSpr` draws any size feet-down; the map and dialogue portraits use it, and battles scale their own cats by `catSize` (`SCALE` in `battleart.ts`). Lore-book cards stay adult.
- **Props** (`props.ts`): trees (T: round, maple, elm, larch, varied sizes), bushes (B), bracken (k) and the camp's bracken wall (K), and rocks (R: boulder, slab, standing stone, cluster). Each is a per-tile sprite, depth-sorted with the cats in `render()`. The ground layer only paints what's under them. Bushes and bracken are passable at half speed (`SLOW` in `maps.ts`, `paceAt`). The forest's scattered bracken and rocks are ordinary tiles in its map.
- **Fire** (`fire.ts`): a step's `fire: { map: 'smoke' | 'blaze' | 'ashes' }` draws haze, smoke, embers, flames on the trees west of the river, or the burnt aftermath (props charred). Used in book 4 ch4.
- **Bluestar's den**: her usual camp spot is inside the widened crack under the Highrock.
- **Camp dens** (drawn by `dens.ts`; kinds and the tiles they cover in `features.ts`; placed in each map's `Features` layer): laid out after the Warriors wiki's Camp page (warriors.fandom.com/wiki/Camp; it refuses plain fetches, so read it in the browser).
  - ThunderClan: warriors' thornbush by the Highrock with a nettle patch, bramble nursery beside it, fern-walled medicine clearing with a pool and split rock, apprentices' fern clump with a mossy stump, and the elders' fallen tree. The prisoner's nest is at its root end. The entrance is a one-cat gorse tunnel.
  - WindClan's hollow on the moor: heather tunnel, Tallrock, gorse dens round the edge, warriors' nests in the open.
  - Behind the nursery: a fern gap to the dirtplace (sand fenced by nettles) and a back way off the east edge into the forest above the ravine. It works both ways: the forest side is a faint shadow at (37, 17) (`secretGap`; extra camp↔forest entries in `EXITS`, after the main ones so the guide still uses the front).
  - Each feature is one sprite on its anchor tile; the tiles it covers are 'N' (solid).
- **Dogs** (`world.dogs`, `dogSpr`): the pack chase uses `sprint()` and `dogTo()` in `book5.ts`.
- **Maps** (`src/game/tiled/`; see "Editing maps" in `CLAUDE.md`, and each map's own design notes: `npm run tiles -- show <map> --ruler`):
  - The gorge, the stepping stones and the Great Rock are in the forest.
  - The barn is on the wider moor.
  - Highstones is a cave map.
  - Highrock and Bluestar's lichen-crack den are in camp.
  - Rocks are drawn as ellipse unions (`BIG_ROCKS`, `bigRock()` in `tiles.ts`).
- **Controller support** (`src/ui/gamepad.ts`): the pad sends the same key presses the keyboard does.
  - Left stick → `eng.stick` (analog walking).
  - On button-only overlays (`.ov`), the D-pad moves focus and A clicks the focused button.
  - B/Start → Escape (menus) or `m` (overworld).
  - Tested with a simulated pad only. Battles and hunting were never tried with a pad, and no real Xbox controller has been tried.

## Decided
- The game ends at book 6. Later series will be separate projects, once this one is polished.
- The Tigerclaw fight (book 3, ch5) stays hard on purpose.
- The controller works on real hardware; no more work needed there.

## Hunting: what's next
The stalk, pounce and chase work for all six kinds of prey (`TEMPER` in `hunt.ts`), and the five skills (`data/hunting.ts`) come at levels 2 to 6. Still to come:
- Prey with habits of their own: voles darting between cover.

## Open ideas (offered, not yet asked for)
- Play-test the book 6 fights (Bone, Scourge) and the Moonstone dream by hand.
