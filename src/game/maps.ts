// The maps, edited in Tiled (https://www.mapeditor.org/): src/game/tiled/<map>.json. Each cell is a tile letter:
// G grass, L lawn, f flowers, D dirt path, S sand, p fresh-kill pile, X flat rock, M marsh,
// Y fern, k bracken (slow), T tree, O great oak, P pine, B bush, R rock, h highrock, W water, F fence,
// H house, K bracken/gorse wall, N den (drawn by a feature), n nettles (slow), e entrance tunnel, V moor grass, E heather, Q Thunderpath, U tunnel mouth, Z stepping stones.
// tileset.ts names every letter. Multi-tile features (dens, the fallen tree, the Tallrock…) are points in each map's
// "Features" layer; the tiles they cover are 'N' in the Ground layer, and props.ts/dens.ts draw them.
import { Grid } from './grid';
import { fromTiled, type Feature, type TiledMap } from './tiled';
import garden from './tiled/garden.json';
import forest from './tiled/forest.json';
import camp from './tiled/camp.json';
import moor from './tiled/moor.json';
import highstones from './tiled/highstones.json';
export { Grid };
export type { Feature };

export type MapId = 'garden' | 'forest' | 'camp' | 'moor' | 'highstones';

/** Bushes and bracken: you can push through them, slowly. */
export const SLOW = new Set(['B', 'k', 'n']);
export const SOLID = new Set(['u', 'T', 'P', 'R', 'W', 'F', 'H', 'K', 'h', 'N', 'O', 'Q', 'Z', 'J', 'A', 'c', '*', 'g', 'q', 'w', '#']); // Z: RiverClan can cross; you can't

const loaded = Object.fromEntries(
  Object.entries({ garden, forest, camp, moor, highstones }).map(([id, json]) => [id, fromTiled(id, json as TiledMap)]),
) as Record<MapId, { grid: Grid; features: Feature[] }>;

export const MAPS = Object.fromEntries(Object.entries(loaded).map(([id, m]) => [id, m.grid])) as Record<MapId, Grid>;
export const FEATURES = Object.fromEntries(Object.entries(loaded).map(([id, m]) => [id, m.features])) as Record<MapId, Feature[]>;
