// npm run tiles: redraw src/game/tiled/tiles.png and tiles.tsj, the tileset Tiled shows, from the game's tile and prop
// art (after changing TILESET or the art, or editing a map). The game's code is loaded through Vite, so its imports
// resolve as they do in the game.
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const dir = new URL('../src/game/tiled/', import.meta.url);
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
try {
  const { tileset } = await vite.ssrLoadModule('/tools/tileset.ts');
  const { png, tsj } = tileset();
  writeFileSync(new URL('tiles.png', dir), png);
  writeFileSync(new URL('tiles.tsj', dir), tsj);
  console.log('wrote src/game/tiled/tiles.png and tiles.tsj');
} finally {
  await vite.close();
}
