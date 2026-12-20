// npm run tiles                  redraw src/game/tiled/tiles.png and tiles.tsj (after changing TILESET or tile/prop art)
// npm run tiles -- export <map>  write a map as it is now to src/game/tiled/<map>.json, to move it into Tiled
// The game's code is loaded through Vite, so its imports resolve as they do in the game.
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const dir = new URL('../src/game/tiled/', import.meta.url);
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
try {
  const [cmd, id] = process.argv.slice(2);
  const { tileset } = await vite.ssrLoadModule('/tools/tileset.ts');
  if (cmd === 'export') {
    const { MAPS } = await vite.ssrLoadModule('/src/game/maps.ts');
    const { toTiled } = await vite.ssrLoadModule('/src/game/tiled.ts');
    if (!MAPS[id!]) throw new Error(`no map ${id}; maps: ${Object.keys(MAPS).join(', ')}`);
    writeFileSync(new URL(`${id}.json`, dir), JSON.stringify(toTiled(MAPS[id!]), null, 1) + '\n');
    console.log(`wrote src/game/tiled/${id}.json`);
  } else if (cmd) throw new Error(`unknown command ${cmd}`);
  const { png, tsj } = tileset();
  writeFileSync(new URL('tiles.png', dir), png);
  writeFileSync(new URL('tiles.tsj', dir), tsj);
  console.log('wrote src/game/tiled/tiles.png and tiles.tsj');
} finally {
  await vite.close();
}
