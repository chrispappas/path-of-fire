# Plan: more cat poses

The goal is to give cats more poses than standing and walking: **sit**, **loaf**, **lying on side**, **stretch** and **battle arch**. Status: done. All five poses are drawn and in use: camp rests (elders favour side and loaf), battle arch and lunge, and the hunting crouch.

## Where things are now
- `src/game/sprites.ts`: `catSpr(pal, frame, flip)` builds one 16×12 sprite. It is made of a `BODY` grid (10 rows) plus a `LEGS` row pair for each walk frame. The letters are o outline, b base, d dark stripe, l light, e eye, n nose. The sprites are cached by key.
- Callers: `engine.ts` `drawCat` (the overworld), `Battle.tsx` (player and foe), `Hunt.tsx`, `Menu.tsx` (lore portraits), `Dialogue.tsx` (portrait) and `Title.tsx`.
- The wandering camp cats are in `world.ts` `wanderTick`. A cat is either walking or waiting.

## Steps
1. In `sprites.ts`, add `type Pose = 'stand' | 'walk0' | 'walk1' | 'sit' | 'loaf' | 'side' | 'stretch' | 'arch'`, with one full 16×12 grid per pose, using the same letters and the same palette code. Change the API to `catSpr(pal, pose, flip)`, keeping a wrapper for the frame number so the existing callers still work. Keep the special marks for clawface/tigerclaw and oneeye in the right place for each pose: add a per-pose head offset.
2. Draw each pose. Keep the feet on the bottom row so `drawCat` doesn't need new offsets.
   - **sit:** upright, with the tail curled round the front paws.
   - **loaf:** a low rounded body with the paws hidden.
   - **side:** lying flat and stretched out, with the head down.
   - **stretch:** the front low and the rear high.
   - **arch:** the back arched high, fur puffed (an outer outline row), tail up.
3. Camp: when a wandering cat waits, give it a pose that stays the whole wait, chosen from sit 50%, loaf 25%, side 15% and stand 10%. Add a short stretch when it gets up. Store this on the `Wander` state, return it from `npcList()` as `pose`, and use it in `drawCat`. Elders in their den should prefer loaf and side.
4. Battle: show both fighters in `arch` while idle, and `stretch` as a brief lunge frame when attacking (use `fx`). Hunt: show Rusty in `loaf` as a crouch while stalking.
5. Story cats that are positioned by the story (functions in `NPCS`) keep their sit/stand behaviour.
6. Check the poses visually: render all poses × a few palettes into a test page and screenshot it at 4× scale. Then run typecheck and tests, commit, and push (pushing to `main` auto-deploys).
