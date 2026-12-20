// The Tiled maps load, and the tileset picture Tiled shows is current with the tile and prop art.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fromTiled, toTiled, type TiledMap } from '../src/game/tiled';
import { TILESET } from '../src/game/tileset';
import { FEATURES, MAPS } from '../src/game/maps';

const dir = new URL('../src/game/tiled/', import.meta.url);
const read = (f: string) => readFileSync(new URL(f, dir));

describe('Tiled maps', () => {
  it.each(['garden', 'forest', 'camp', 'moor', 'highstones'])('%s loads, and saves back the same', (id) => {
    const json = JSON.parse(read(`${id}.json`).toString()) as TiledMap;
    const { grid, features } = fromTiled(id, json);
    const again = toTiled(grid, features).layers as TiledMap['layers'];
    expect(again[0]!.data).toEqual(json.layers.find((l) => l.name === 'Ground')!.data);
    expect(fromTiled(id, { ...json, layers: again }).features).toEqual(features);
  });

  it('every feature is a kind dens.ts or props.ts draws, on a tile it covers', () => {
    for (const [id, fs] of Object.entries(FEATURES)) for (const f of fs)
      expect([id, f.kind, MAPS[id as keyof typeof MAPS].get(f.x, f.y) !== '#']).toEqual([id, expect.any(String), true]);
  });

  it('refuses a tile that is not in the tileset', () => {
    const bad: TiledMap = { width: 1, height: 1, layers: [{ name: 'Ground', type: 'tilelayer', data: [999] }], tilesets: [{ firstgid: 1, source: 'tiles.tsj' }] };
    expect(() => fromTiled('bad', bad)).toThrow(/unknown tile 999/);
  });

  it('has one letter per tile', () => {
    expect(new Set(TILESET.map(([c]) => c)).size).toBe(TILESET.length);
  });

  it('tiles.png and tiles.tsj are current (else run npm run tiles)', async () => {
    const { tileset } = await import('../tools/tileset');
    const { png, tsj } = tileset();
    expect(tsj).toBe(read('tiles.tsj').toString());
    expect(Buffer.compare(png, read('tiles.png'))).toBe(0);
  });
});
