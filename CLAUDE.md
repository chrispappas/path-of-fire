# Path of Fire

A Warriors fan RPG (book 1, *Into the Wild*), made for family play. It uses Vite, TypeScript, Preact and Vitest, and is deployed as static assets on Cloudflare Workers (`wrangler.jsonc` serves `dist/`). It follows the same setup as the contrail repo.

```
npm run dev        # local dev server; window.PF exposes state and story functions in the console,
                   # and a dev-only toolbar under the game steps/jumps through the story (src/ui/DevBar.tsx)
npm test           # plays the whole story headlessly + checks every place/cat is reachable
npm run typecheck
npm run tiles      # redraws the Tiled tileset (src/game/tiled/tiles.png, tiles.tsj) from the game's tile and prop art
npm run tiles -- show <map> [--ruler]   # prints a map as rows of tile letters (--ruler adds x/y numbers, features and design notes)
npm run tiles -- apply <map> [file]     # writes edited letter rows (file or stdin) back into the map, then redraws the tileset
npm run build      # tsc + vite build → dist/
npm run deploy     # build + wrangler deploy
```

## Layout
- **`src/game/`: the game itself, with no Preact.** Rendering touches the DOM only through canvases passed in.
  - `data/`: the cats (`cats.ts`), their colors (`palettes.ts`), lore entries (`lore.ts`), moves and enemies (`combat.ts`), and hunting skills (`hunting.ts`). Content edits usually only touch these files.
  - **`story/steps.ts`: the story as data.** One `Step` entry per step number says everything special about it: chapter title, season (`seasons.ts` recolours the map art), HUD goal, guide target, prey, followers, night, `stay` (maps you can't leave), scene-only `cats`, `sit` seats, step-only `talk` lines, `places` (markers reached), `enter` (map arrived on), `caught` (prey) and `resume` (loading a save). Engine, world and UI code call `here()` instead of testing step numbers. Don't add `if (S.step === …)` elsewhere; add a field to the step.
  - `story/book1.ts`, `story/book2/ch1.ts`, …: the step tables, one file per book or chapter, listed in `books()` in `steps.ts`. Chapter-only scenes live in the chapter file.
  - `story/talk.ts`: `talk(id)` and each cat's usual lines (`TALK`), which may vary by story era (e.g. after the ceremony).
  - `story/scenes.ts`: book 1 cutscenes and shared stage helpers (`pose`, `walkIn`), plus the `stalk`/`onEnter`/`onMarker` entry points.
  - `progress.ts`: `say`/`narr`/`choose`, learn/XP, `setStep`, `objective()`/`goal()` (read from the step table) and `catName`.
  - `world.ts`: named places (markers), camp dens, `NPCS` (each cat's usual spots and when it lives there) and prey.
  - `maps.ts` (loads the Tiled maps; which letters block or slow walking), `tiles.ts` (pixel art), `sprites.ts` (cat sprite).
  - **`tiled/`: the maps**, edited in [Tiled](https://www.mapeditor.org/) or as letter rows (see "Editing maps"). `tiled.ts` reads and writes them, `tileset.ts` lists the tile letters and `features.ts` lists the multi-tile features and the tiles each covers.
  - `engine.ts`: movement, camera, map changes, triggers, drawing the world, `startGame`.
  - `movement.ts`: collision, BFS pathfinding, interactables.
  - `battle.ts` / `hunt.ts`: the rules (session classes) plus `battle()`/`hunt()`, which story code awaits. Hunting: hold to creep while the prey feeds, freeze when it looks, pounce when close; `TEMPER` in `hunt.ts` sets how each kind of prey behaves. Skills (`S.skills`) are learned by level, one at the start of a hunt (`learnSkill()` in `progress.ts`); a session asks `has('climb')` and so on.
  - `catart.ts`: the jointed side-on cat that hunts and battles share. `frame()` places its joints for each animation; `catSheet()` paints one with `cinema/raster.ts`. `backdrop.ts` is the scenery behind both.
  - `huntart.ts`: the rest of the hunt's pictures (the prey, the climb). `battleart.ts`: the battle's pictures: `moving()` acts out each move, `reacting()` the blows taken, plus effects. Both follow `TIMING` in `battle.ts`, which says when each move's blow lands; a new move needs an entry there and a case in `moving()`.
  - `state.ts`: `S`, the single mutable save. Never reassign it; use `reset()`.
- **`src/ui/`: Preact components.** `store.ts` holds the UI state. Game code mutates state and then calls `store.emit()`. `store.ask()` shows a dialog and resolves when the player answers.
- **`src/cinema/`: cutscenes made with pixelvid** (before changing one, read `node_modules/pixelvid/skills/pixelvid/SKILL.md`). `opening.ts` is the video that New game plays: timing, who sits where, music. `cats.ts` draws detailed cats in seven poses at any size, in the game's palettes; `camp.ts` paints the scenery, `lettering.ts` the title, and `raster.ts` turns their shapes into pixels. `src/ui/Opening.tsx` plays it, loaded only when needed. `ember.ts` is a wordless interlude (a falling leaf becomes the sunrise) that plays just before the naming in chapter 2. Story code plays an interlude with `await store.play('ember')`; to add one, name it in `InterludeName` (`store.ts`) and list it in `src/ui/Interlude.tsx`. `src/ui/Movie.tsx` is the shared player.
- **`tests/story.test.ts`**: runs book 1 twice (always the first answer, always the last answer), with `store.auto` set and `setSpeed(0)`. **`tests/battle.test.ts`** fights every foe and checks every move is animated. **`tests/hunt.test.ts`** plays the hunting rules with careful, reckless and clumsy stand-in players.

## Editing maps
Each map (`src/game/tiled/<map>.json`) has three layers:
- `Ground`: one tile letter per cell.
- `Features`: a point for each thing drawn over several tiles (dens, the fallen tree, the Tallrock), named for its kind.
- `Notes`: the design notes. Each is a named box whose `note` property says what the place is and why it's laid out that way. The game ignores them.

To change a map:
1. Run `npm run tiles -- show <map> --ruler` and read the notes for the area you're changing.
2. Edit the ground: `npm run tiles -- show <map> > /tmp/rows.txt`, edit the letters, then `npm run tiles -- apply <map> /tmp/rows.txt`. Don't edit the tile numbers in the JSON. (Or paint in Tiled, saving as JSON with the layer format CSV.)
3. Edit features and notes in the JSON or in Tiled. Positions are in pixels: a feature's point is its anchor tile × 16 + 8; a note's box is tiles × 16. Moving a feature also means repainting the tiles it covers.
4. Update the notes to match. Add one for any new place, with the reason for its layout.
5. Fix positions kept in code: named places, exits, dens and cats' spots in `world.ts`, scene spots in `story/`, `BIG_ROCKS` in `tiles.ts` (the Highrock and Great Rock shapes) and `centre` in `props.ts` (which way dens face).
6. Run `npm run tiles` if you edited the JSON or used Tiled (`apply` does it for you), then `npm test`.

- **New tile:** append it to `TILESET`. Never reorder or remove entries: maps store positions in that list. Run `npm run tiles` after changing it or any tile or prop art.
- **New feature kind:** add it to `FEATURE_KINDS` in `features.ts` and draw it in `dens.ts`.
- **New map:** make it in Tiled with the tileset `tiles.tsj`, then add it to `MapId` and the imports in `maps.ts`.
- The game draws every tile itself, with variation and seasons, so the tileset picture in Tiled is only a guide.

## Story steps (`S.step`)
0–2 is the garden (chapter 1). 10–12 is joining the camp. 20–21 is the territory tour. 30–32 is the elders and Yellowfang. 40–42 is Ravenpaw's escape. 50 is tracking Yellowfang, 60 is the raid, 70 is the ceremony and 80 is the end.

Book 2 runs from 100 (plan and progress: `docs/books-2-3-plan.md`).

To add a step or chapter: add entries to the chapter's step table (a new chapter gets its own file, added to `books()`), give cats who live somewhere new a spot in `NPCS`, and extend `tests/story.test.ts`. The dev toolbar picks new steps up automatically.

## Rules
- Write all dialogue originally. Don't quote the books.
- Branches change only flavour and trust (`S.trust`/`S.friend`/`S.flags`), never the main story.
- Keep the save key (`pathOfFire.v1`), save fields and step numbers stable, so existing saves keep loading.
