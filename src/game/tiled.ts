// Reads a map saved by Tiled (https://www.mapeditor.org/) into a tile-letter Grid. The map uses the shared tileset
// tiles.tsj, so a cell's tile id is an index into TILESET. Only the tile layer named "Ground" is read.
import { Grid } from './grid';
import { TILESET } from './tileset';

export interface TiledMap {
  width: number;
  height: number;
  layers: { name: string; type: string; data?: number[] }[];
  tilesets: { firstgid: number; source?: string }[];
}

export function fromTiled(name: string, m: TiledMap): Grid {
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
  return g;
}

/** The other way: a Grid as a Tiled map that uses tiles.tsj (for `npm run tiles -- export <map>`). */
export function toTiled(g: Grid): Record<string, unknown> {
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
    nextlayerid: 2, nextobjectid: 1,
    layers: [{ id: 1, name: 'Ground', type: 'tilelayer', x: 0, y: 0, width: g.w, height: g.h, opacity: 1, visible: true, data }],
    tilesets: [{ firstgid: 1, source: 'tiles.tsj' }],
  };
}
