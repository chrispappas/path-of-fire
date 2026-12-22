// The Tiled maps load, and the tileset picture Tiled shows is current with the tile and prop art.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FEATURE_KINDS, footprint } from '../src/game/features';
import { fromTiled, notes, tiledJson, toTiled, type TiledMap } from '../src/game/tiled';
import { TILESET } from '../src/game/tileset';
import { FEATURES, MAPS, type MapId } from '../src/game/maps';

const dir = new URL('../src/game/tiled/', import.meta.url);
const read = (f: string) => readFileSync(new URL(f, dir));
const load = (id: string) => JSON.parse(read(`${id}.json`).toString()) as TiledMap;
const ids = Object.keys(MAPS) as MapId[];

describe('Tiled maps', () => {
  it.each(ids)('%s loads, and saves back the same', (id) => {
    const json = load(id);
    const { grid, features } = fromTiled(id, json);
    const again = toTiled(grid, features).layers as TiledMap['layers'];
    expect(again[0]!.data).toEqual(json.layers.find((l) => l.name === 'Ground')!.data);
    expect(fromTiled(id, { ...json, layers: again }).features).toEqual(features);
  });

  it('every feature sits on the tiles it covers, and every den tile (N) belongs to a feature', () => {
    for (const [id, m] of Object.entries(MAPS)) {
      const covered = new Set<string>();
      for (const f of FEATURES[id as MapId]) for (const [x, y] of footprint(f.kind, f.x, f.y)) {
        expect(m.get(x, y), `${id}: the tile at ${x},${y}, under ${f.kind}`).toBe(FEATURE_KINDS[f.kind].on);
        covered.add(`${x},${y}`);
      }
      const bare: string[] = [];
      m.g.forEach((row, y) => row.forEach((c, x) => { if (c === 'N' && !covered.has(`${x},${y}`)) bare.push(`${x},${y}`); }));
      expect(bare, `${id}: N tiles no feature covers (invisible walls)`).toEqual([]);
    }
  });

  it.each(ids)('%s has design notes, each with text and inside the map', (id) => {
    const ns = notes(load(id)), m = MAPS[id];
    expect(ns.length).toBeGreaterThan(0);
    for (const n of ns) {
      expect(n.name && n.text, `${id}: note "${n.name}" at ${n.x0},${n.y0} needs a name and a "note" property`).toBeTruthy();
      expect(n.x0 >= 0 && n.y0 >= 0 && n.x1 < m.w && n.y1 < m.h, `${id}: note "${n.name}" is inside the map`).toBe(true);
    }
  });

  it('writes maps the way Tiled does', () => {
    expect(tiledJson({ width: 2, layers: [{ name: 'é', data: [1, 2, 3, 4] }], infinite: false } as { width: number })).toBe(
      '{ "infinite":false,\n "layers":[\n        {\n         "data":[1, 2,\n            3, 4],\n         "name":"\\u00e9"\n        }],\n "width":2\n}');
  });

  it('refuses a feature the game cannot draw', () => {
    const json = load('camp');
    json.layers.find((l) => l.name === 'Features')!.objects![0]!.name = 'gorsArch';
    expect(() => fromTiled('camp', json)).toThrow(/unknown feature "gorsArch"/);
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
