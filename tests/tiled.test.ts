// The Tiled maps load, and the tileset picture Tiled shows is current with the tile and prop art.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fromTiled, toTiled, type TiledMap } from '../src/game/tiled';
import { TILESET } from '../src/game/tileset';

const dir = new URL('../src/game/tiled/', import.meta.url);
const read = (f: string) => readFileSync(new URL(f, dir));

describe('Tiled maps', () => {
  it('the garden loads, and saves back the same', () => {
    const json = JSON.parse(read('garden.json').toString()) as TiledMap;
    const g = fromTiled('garden', json);
    expect([g.w, g.h]).toEqual([34, 22]);
    expect((toTiled(g).layers as TiledMap['layers'])[0]!.data).toEqual(json.layers.find((l) => l.name === 'Ground')!.data);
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
