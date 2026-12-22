// The multi-tile features a map's "Features" layer can name (dens.ts draws them), and the ground each one needs under it.
// Moving a feature means moving its point *and* repainting the tiles it covers; tests/tiled.test.ts checks they agree.

/** `on`: the tile letter under the feature. `covers`: the tiles it covers, x0,y0..x1,y1 from its anchor tile. */
interface Footprint { on: string; covers: [x0: number, y0: number, x1: number, y1: number] }

export const FEATURE_KINDS = {
  // ThunderClan's camp. 'N' is solid ground hidden by the drawing.
  thornbush: { on: 'N', covers: [-1, -1, 1, 0] },
  bramble: { on: 'N', covers: [-1, -1, 0, 0] },
  ferns: { on: 'N', covers: [0, 0, 1, 0] },
  stump: { on: 'N', covers: [0, 0, 0, 0] },
  log: { on: 'N', covers: [-1, 0, 2, 0] },
  splitrock: { on: 'N', covers: [0, 0, 0, 1] },
  pool: { on: 'N', covers: [0, 0, 0, 0] },
  gorseArch: { on: 'e', covers: [0, -1, 0, 1] },
  dirtplace: { on: 'S', covers: [0, 0, 1, 1] },
  // The forest.
  secretGap: { on: 'G', covers: [0, 0, 0, 0] },
  // WindClan's camp.
  heatherArch: { on: 'e', covers: [0, 0, 1, 0] },
  tallrock: { on: 'N', covers: [-1, 0, 1, 0] },
  leaderDen: { on: 'N', covers: [0, 0, 0, 0] },
  eldersDen: { on: 'N', covers: [0, 0, 0, 0] },
  apprenticesDen: { on: 'N', covers: [0, 0, 0, 0] },
  nurseryDen: { on: 'N', covers: [0, 0, 0, 0] },
  medicineDen: { on: 'N', covers: [0, 0, 0, 0] },
  nest: { on: 'S', covers: [0, 0, 0, 0] },
  huntingStones: { on: 'S', covers: [0, 0, 0, 0] },
  grindingStone: { on: 'S', covers: [0, 0, 0, 0] },
} satisfies Record<string, Footprint>;

export type FeatureKind = keyof typeof FEATURE_KINDS;
export const isFeatureKind = (k: string): k is FeatureKind => Object.hasOwn(FEATURE_KINDS, k);

/** The tiles a feature covers when its anchor is at x, y. */
export function footprint(kind: FeatureKind, x: number, y: number): [number, number][] {
  const [x0, y0, x1, y1] = FEATURE_KINDS[kind].covers, tiles: [number, number][] = [];
  for (let dy = y0; dy <= y1; dy++) for (let dx = x0; dx <= x1; dx++) tiles.push([x + dx, y + dy]);
  return tiles;
}
