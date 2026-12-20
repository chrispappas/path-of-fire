# Path of Fire

A Warriors fan RPG (book 1, *Into the Wild*), made for family play. It uses Vite, TypeScript, Preact and Vitest, and is deployed as static assets on Cloudflare Workers (`wrangler.jsonc` serves `dist/`). It follows the same setup as the contrail repo.

```
npm run dev        # local dev server; window.PF exposes state and story functions in the console,
                   # and a dev-only toolbar under the game steps/jumps through the story (src/ui/DevBar.tsx)
npm test           # plays the whole story headlessly + checks every place/cat is reachable
npm run typecheck
npm run tiles      # redraws the Tiled tileset (src/game/tiled/tiles.png, tiles.tsj) from the game's tile and prop art
npm run tiles -- show <map> [--ruler]   # prints a map as rows of tile letters (--ruler adds x/y numbers)
npm run tiles -- apply <map> [file]     # writes edited letter rows (file or stdin) back into the map, then redraws the tileset
npm run build      # tsc + vite build → dist/
npm run deploy     # build + wrangler deploy
```

## Layout
- **`src/game/`: the game itself, with no Preact.** Rendering touches the DOM only through canvases passed in.
  - `data/`: the cats (`cats.ts`), their colors (`palettes.ts`), lore entries (`lore.ts`), and moves and enemies (`combat.ts`). Content edits usually only touch these files.
  - **`story/steps.ts`: the story as data.** One `Step` entry per step number says everything special about it: chapter title, season (`seasons.ts` recolours the map art), HUD goal, guide target, prey, followers, night, `stay` (maps you can't leave), scene-only `cats`, `sit` seats, step-only `talk` lines, `places` (markers reached), `enter` (map arrived on), `caught` (prey) and `resume` (loading a save). Engine, world and UI code call `here()` instead of testing step numbers. Don't add `if (S.step === …)` elsewhere; add a field to the step.
  - `story/book1.ts`, `story/book2/ch1.ts`, …: the step tables, one file per book or chapter, listed in `books()` in `steps.ts`. Chapter-only scenes live in the chapter file.
  - `story/talk.ts`: `talk(id)` and each cat's usual lines (`TALK`), which may vary by story era (e.g. after the ceremony).
  - `story/scenes.ts`: book 1 cutscenes and shared stage helpers (`pose`, `walkIn`), plus the `stalk`/`onEnter`/`onMarker` entry points.
  - `progress.ts`: `say`/`narr`/`choose`, learn/XP, `setStep`, `objective()`/`goal()` (read from the step table) and `catName`.
  - `world.ts`: named places (markers), camp dens, `NPCS` (each cat's usual spots and when it lives there) and prey.
  - `maps.ts` (loads the Tiled maps; which letters block or slow walking), `tiles.ts` (pixel art), `sprites.ts` (cat sprite).
  - **`tiled/`: the maps, edited in [Tiled](https://www.mapeditor.org/)** (`garden`, `forest`, `camp`, `moor`, `highstones` `.json`). `tiled.ts` reads the tile layer `Ground` (one tile letter per cell) and the object layer `Features`: points named for a multi-tile feature's kind (dens, the fallen tree, the Tallrock; drawn by `dens.ts`/`props.ts`) on its anchor tile, whose covered tiles are `N`. Some art still names tiles by position (`BIG_ROCKS` in `tiles.ts`, `centre` in `props.ts`): move those along if you move the Highrock, the Great Rock or a camp. The game still draws every tile itself, so the tileset picture is only a guide. All maps share the external tileset `tiles.tsj`, whose tile ids are positions in `TILESET` (`tileset.ts`): only ever append to that list. After changing `TILESET` or tile/prop art, or editing a map, run `npm run tiles` (the tileset samples tiles from the maps); `tests/tiled.test.ts` fails until it's current. Save maps as JSON with the layer format CSV. To change a map's layout in code, don't edit the JSON's tile numbers: `show` it, edit the letter rows, and `apply` them (features stay in Tiled's `Features` layer). To add a map: make it in Tiled using `tiles.tsj`, add it to `MapId` and the imports in `maps.ts`.
  - `engine.ts`: movement, camera, map changes, triggers, drawing the world, `startGame`.
  - `movement.ts`: collision, BFS pathfinding, interactables.
  - `battle.ts` / `hunt.ts`: the rules (session classes) plus `battle()`/`hunt()`, which story code awaits.
  - `state.ts`: `S`, the single mutable save. Never reassign it; use `reset()`.
- **`src/ui/`: Preact components.** `store.ts` holds the UI state. Game code mutates state and then calls `store.emit()`. `store.ask()` shows a dialog and resolves when the player answers.
- **`tests/story.test.ts`**: runs book 1 twice (always the first answer, always the last answer), with `store.auto` set and `setSpeed(0)`.

## Story steps (`S.step`)
0–2 is the garden (chapter 1). 10–12 is joining the camp. 20–21 is the territory tour. 30–32 is the elders and Yellowfang. 40–42 is Ravenpaw's escape. 50 is tracking Yellowfang, 60 is the raid, 70 is the ceremony and 80 is the end.

Book 2 runs from 100 (plan and progress: `docs/books-2-3-plan.md`).

To add a step or chapter: add entries to the chapter's step table (a new chapter gets its own file, added to `books()`), give cats who live somewhere new a spot in `NPCS`, and extend `tests/story.test.ts`. The dev toolbar picks new steps up automatically.

## Rules
- Write all dialogue originally. Don't quote the books.
- Branches change only flavour and trust (`S.trust`/`S.friend`/`S.flags`), never the main story.
- Keep the save key (`pathOfFire.v1`), save fields and step numbers stable, so existing saves keep loading.
