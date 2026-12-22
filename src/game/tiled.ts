// Reads a map saved by Tiled (https://www.mapeditor.org/) into a tile-letter Grid. The map uses the shared tileset
// tiles.tsj, so a cell's tile id is an index into TILESET. It reads the tile layer "Ground" and the object layer
// "Features": points named for the feature's kind (features.ts), on the feature's anchor tile. The object layer "Notes"
// holds the map's design notes: named boxes whose "note" property says what a place is and why it's laid out that way.
// The game ignores them; `npm run tiles -- show <map> --ruler` prints them.
import { Grid } from './grid';
import { FEATURE_KINDS, isFeatureKind, type FeatureKind } from './features';
import { TILESET } from './tileset';

/** Something drawn as one sprite over several tiles (a den, the fallen tree, the Tallrock…) at its anchor tile. */
export interface Feature { x: number; y: number; kind: FeatureKind }

/** A design note: a named box of tiles (x0,y0..x1,y1, inclusive) and what to know about it. */
export interface Note { name: string; x0: number; y0: number; x1: number; y1: number; text: string }

interface TiledObject {
  name: string; x: number; y: number; width?: number; height?: number;
  properties?: { name: string; value: unknown }[];
}
export interface TiledMap {
  width: number;
  height: number;
  layers: { name: string; type: string; data?: number[]; objects?: TiledObject[] }[];
  tilesets: { firstgid: number; source?: string }[];
}

const objects = (m: TiledMap, layer: string) => m.layers.find((l) => l.type === 'objectgroup' && l.name === layer)?.objects ?? [];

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
  const features = objects(m, 'Features').map((o): Feature => {
    const x = Math.floor(o.x / 16), y = Math.floor(o.y / 16);
    if (!isFeatureKind(o.name)) throw new Error(`${name}: unknown feature "${o.name}" at ${x},${y} (one of ${Object.keys(FEATURE_KINDS).join(', ')})`);
    return { kind: o.name, x, y };
  });
  return { grid: g, features };
}

/** A map's design notes. Boxes needn't be drawn exactly on the grid: each edge goes to the nearest tile edge. */
export function notes(m: TiledMap): Note[] {
  return objects(m, 'Notes').map((o) => {
    const x0 = Math.round(o.x / 16), y0 = Math.round(o.y / 16);
    return {
      name: o.name, x0, y0,
      x1: Math.max(x0, Math.round((o.x + (o.width ?? 0)) / 16) - 1), y1: Math.max(y0, Math.round((o.y + (o.height ?? 0)) / 16) - 1),
      text: String(o.properties?.find((p) => p.name === 'note')?.value ?? ''),
    };
  });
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

/** A map as the text Tiled itself writes (sorted keys, one row of tiles per line), so saving in Tiled and `npm run tiles -- apply`
 *  don't reformat each other's files. After JsonWriter in Tiled's src/plugins/json/qjsonparser/json.cpp. */
export function tiledJson(m: { width: number }): string {
  const str = (s: string) => JSON.stringify(s).replace(/[^\x00-\x7f]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
  const write = (v: unknown, depth: number): string => {
    const indent = '    '.repeat(depth);
    if (Array.isArray(v)) return '[' + v.map((e, i) => (!i ? '' : i % m.width ? ', ' : ',\n' + indent) + write(e, depth + 1)).join('') + ']';
    if (v && typeof v === 'object') {
      const o = v as Record<string, unknown>;
      const members = Object.keys(o).sort().map((k) => `${indent} ${str(k)}:${write(o[k], depth + 1)}`).join(',\n');
      return depth ? `\n${indent}{\n${members}\n${indent}}` : `{${members}\n}`;
    }
    return typeof v === 'string' ? str(v) : JSON.stringify(v);
  };
  return write(m, 0);
}
