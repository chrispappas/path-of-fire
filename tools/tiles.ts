// npm run tiles                        redraw src/game/tiled/tiles.png and tiles.tsj, the tileset Tiled shows, from the
//                                      game's tile and prop art (after changing TILESET or the art, or editing a map)
// npm run tiles -- show <map>          print a map's Ground layer as rows of tile letters (tileset.ts names them)
// npm run tiles -- show <map> --ruler  the same with column and row numbers, for reading coordinates (not for apply)
// npm run tiles -- apply <map> [file]  write rows of tile letters (from the file, or stdin) back into the map's Ground
//                                      layer, keeping everything else in the map, then redraw the tileset
// The game's code is loaded through Vite, so its imports resolve as they do in the game.
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const dir = new URL('../src/game/tiled/', import.meta.url);
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
try {
  const [cmd, id, ...rest] = process.argv.slice(2);
  if (cmd === 'show' || cmd === 'apply') {
    const { fromTiled } = await vite.ssrLoadModule('/src/game/tiled.ts');
    const { TILESET } = await vite.ssrLoadModule('/src/game/tileset.ts');
    const file = new URL(`${id}.json`, dir);
    let json;
    try { json = JSON.parse(readFileSync(file, 'utf8')); } catch { throw new Error(`no map src/game/tiled/${id}.json`); }
    const { grid } = fromTiled(id!, json);
    const rows: string[] = grid.g.map((r: string[]) => r.join(''));
    if (cmd === 'show' && !rest.includes('--ruler')) console.log(rows.join('\n'));
    else if (cmd === 'show') {
      const pad = String(grid.h - 1).length + 1;
      const digits = (k: number) => Array.from({ length: grid.w }, (_, x) => String(x).padStart(2)[k]).join('');
      console.log(' '.repeat(pad) + digits(0) + '\n' + ' '.repeat(pad) + digits(1));
      rows.forEach((r, y) => console.log(String(y).padStart(pad - 1) + ' ' + r));
    } else {
      const next = readFileSync(rest[0] ?? 0, 'utf8').split('\n').map((r) => r.replace(/\r$/, '')).filter((r) => r.length);
      const gid = new Map<string, number>(TILESET.map(([c]: [string], i: number) => [c, i]));
      const errors: string[] = [];
      if (next.length !== grid.h) errors.push(`${next.length} rows; ${id} is ${grid.h} tall`);
      next.forEach((r, y) => {
        if (r.length !== grid.w) errors.push(`row ${y} is ${r.length} wide; ${id} is ${grid.w} wide`);
        [...r].forEach((c, x) => { if (!gid.has(c)) errors.push(`unknown tile '${c}' at ${x},${y}`); });
      });
      if (errors.length) throw new Error(errors.slice(0, 20).join('\n') + (errors.length > 20 ? `\n…and ${errors.length - 20} more` : ''));
      const first = json.tilesets.find((t: { source?: string }) => t.source?.endsWith('tiles.tsj')).firstgid;
      const layer = json.layers.find((l: { name: string; type: string }) => l.type === 'tilelayer' && l.name === 'Ground');
      let changed = 0;
      layer.data = next.flatMap((r, y) => [...r].map((c, x) => { if (rows[y]![x] !== c) changed++; return gid.get(c)! + first; }));
      writeFileSync(file, JSON.stringify(json, null, 1) + '\n');
      console.log(`${id}: ${changed} tile${changed === 1 ? '' : 's'} changed`);
    }
  } else if (cmd) throw new Error(`unknown command ${cmd}: show, apply, or none to redraw the tileset`);
  if (cmd !== 'show') {
    const { tileset } = await vite.ssrLoadModule('/tools/tileset.ts');
    const { png, tsj } = tileset();
    writeFileSync(new URL('tiles.png', dir), png);
    writeFileSync(new URL('tiles.tsj', dir), tsj);
    console.log('wrote src/game/tiled/tiles.png and tiles.tsj');
  }
} catch (e) {
  console.error((e as Error).message);
  process.exitCode = 1;
} finally {
  await vite.close();
}
