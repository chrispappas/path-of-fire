// Reads a map saved by Tiled (https://www.mapeditor.org/) into a tile-letter Grid. The map uses the shared tileset
// tiles.tsj, so a cell's tile id is an index into TILESET. It reads the tile layer "Ground" and the object layer
// "Features": points named for the feature's kind (dens.ts), on the feature's anchor tile.
import { Grid } from './grid';
import { TILESET } from './tileset';

/** Something drawn as one sprite over several tiles (a den, the fallen tree, the Tallrock…) at its anchor tile. */
export interface Feature { x: number; y: number; kind: string }

export interface TiledMap {
  width: number;
  height: number;
  layers: { name: string; type: string; data?: number[]; objects?: { name: string; x: number; y: number }[] }[];
  tilesets: { firstgid: number; source?: string }[];
}

export function fromTiled(name: string, m: TiledMap): { grid: Grid; features: Feature[] } {
  const layer = m.layers.find((l) => l.type === 'tilelayer' && l.name === 'Ground');
  if (!layer?.data) throw new Error(`${name}: no tile layer named "Ground" (save the layer format as CSV)`);
  const first = m.tilesets.find((t) => t.source?.endsWith('tiles.tsj'))?.firstgid;
  if (first === undefined) throw new Error(`${name}: doesn't use the tileset tiles.tsj`);
  const g = new Grid(m.width, m.height, 'G');
  layer.data.forEach((gid, i) => {
    const tile = TILESET[(gid & 0x1fffffff) - first]; // the top bits are Tiled's flip flags
    if (!tile) throw new Error(`${name}: unknown tile ${gid} at ${i % m.width},${Math.floor(i / m.width)}`);
    g.set(i % m.width, Math.floor(i / m.width), tile[0]);
  });
  const features = (m.layers.find((l) => l.type === 'objectgroup' && l.name === 'Features')?.objects ?? [])
    .map((o) => ({ kind: o.name, x: Math.floor(o.x / 16), y: Math.floor(o.y / 16) }));
  return { grid: g, features };
}

/** The other way: a Grid and its features as a Tiled map that uses tiles.tsj (how the maps were first moved into Tiled). */
export function toTiled(g: Grid, features: Feature[] = []): Record<string, unknown> {
  const id = new Map(TILESET.map(([c], i) => [c, i + 1]));
  const data: number[] = [];
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const c = g.get(x, y), n = id.get(c);
    if (!n) throw new Error(`tile '${c}' at ${x},${y} isn't in TILESET`);
    data.push(n);
  }
  return {
    type: 'map', version: '1.10', tiledversion: '1.11.2', orientation: 'orthogonal', renderorder: 'right-down',
    width: g.w, height: g.h, tilewidth: 16, tileheight: 16, infinite: false, compressionlevel: -1,
    nextlayerid: 3, nextobjectid: features.length + 1,
    layers: [
      { id: 1, name: 'Ground', type: 'tilelayer', x: 0, y: 0, width: g.w, height: g.h, opacity: 1, visible: true, data },
      {
        id: 2, name: 'Features', type: 'objectgroup', draworder: 'index', x: 0, y: 0, opacity: 1, visible: true,
        objects: features.map((f, i) => ({ id: i + 1, name: f.kind, type: 'feature', point: true, x: f.x * 16 + 8, y: f.y * 16 + 8, width: 0, height: 0, rotation: 0, visible: true })),
      },
    ],
    tilesets: [{ firstgid: 1, source: 'tiles.tsj' }],
  };
}
