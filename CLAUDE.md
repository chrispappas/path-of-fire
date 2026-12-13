# Path of Fire

A Warriors fan RPG (book 1, *Into the Wild*), made for family play. It uses Vite, TypeScript, Preact and Vitest, and is deployed as static assets on Cloudflare Workers (`wrangler.jsonc` serves `dist/`). It follows the same setup as the contrail repo.

```
npm run dev        # local dev server; window.PF exposes state and story functions in the console,
                   # and a dev-only toolbar under the game steps/jumps through the story (src/ui/DevBar.tsx)
npm test           # plays the whole story headlessly + checks every place/cat is reachable
npm run typecheck
npm run build      # tsc + vite build → dist/
npm run deploy     # build + wrangler deploy
```

## Layout
- **`src/game/`: the game itself, with no Preact.** Rendering touches the DOM only through canvases passed in.
  - `data/`: the cats (`cats.ts`), their colors (`palettes.ts`), lore entries (`lore.ts`), and moves and enemies (`combat.ts`). Content edits usually only touch these files.
  - `story/talk.ts`: `TALK[catId](step, flags)`, what each cat says at each step.
  - `story/scenes.ts`: cutscenes: catching prey (`stalk`), entering camp (`onEnter`), reaching a place (`onMarker`), the raid and the ending.
  - `progress.ts`: `say`/`narr`/`choose`, learn/XP, `setStep`, `objective()` (the HUD goal text), `goal()` (where the guide arrow points) and `catName`.
  - `world.ts`: named places (markers), camp dens, `NPCS` (where each cat stands and when it's visible) and prey.
  - `maps.ts` (layouts as tile-letter grids), `tiles.ts` (pixel art), `sprites.ts` (cat sprite).
  - `engine.ts`: movement, camera, map changes, triggers, drawing the world, `startGame`.
  - `movement.ts`: collision, BFS pathfinding, interactables.
  - `battle.ts` / `hunt.ts`: the rules (session classes) plus `battle()`/`hunt()`, which story code awaits.
  - `state.ts`: `S`, the single mutable save. Never reassign it; use `reset()`.
- **`src/ui/`: Preact components.** `store.ts` holds the UI state. Game code mutates state and then calls `store.emit()`. `store.ask()` shows a dialog and resolves when the player answers.
- **`tests/story.test.ts`**: runs book 1 twice (always the first answer, always the last answer), with `store.auto` set and `setSpeed(0)`.

## Story steps (`S.step`)
0–2 is the garden (chapter 1). 10–12 is joining the camp. 20–21 is the territory tour. 30–32 is the elders and Yellowfang. 40–42 is Ravenpaw's escape. 50 is tracking Yellowfang, 60 is the raid, 70 is the ceremony and 80 is the end.

To add a step:
1. Add its text to `objective()` and its target to `goal()` in `progress.ts`.
2. Add cat lines in `talk.ts`, and events in `scenes.ts`.
3. If cats move, update `NPCS` in `world.ts`.
4. Extend the test.

## Rules
- Write all dialogue originally. Don't quote the books.
- Branches change only flavour and trust (`S.trust`/`S.friend`/`S.flags`), never the main story.
- Keep the save key (`pathOfFire.v1`), save fields and step numbers stable, so existing saves keep loading.
