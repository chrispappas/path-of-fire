// Draws the Tiled tileset (src/game/tiled/tiles.png and tiles.tsj) from the game's own tile and prop art.
// It is only a picture for editing in Tiled: the game still draws every tile itself, with variation and seasons.
// Each tile is cut from a real spot on a map where that letter is used, with its prop (tree, bush, den…) shrunk
// to fit on top; a letter no map uses yet is drawn on its own.
import { installDocument, PixelCanvas } from './canvas';
import { encodePng } from './png';

installDocument();
const { MAPS, SOLID, SLOW } = await import('../src/game/maps');
const { mapCanvas, overheadCanvas, drawTile } = await import('../src/game/tiles');
const { propSprite } = await import('../src/game/props');
const { TILESET } = await import('../src/game/tileset');

const T = 16, COLUMNS = 8;
type Img = { width: number; height: number; data: Uint8ClampedArray };

function find(c: string) {
  for (const [id, m] of Object.entries(MAPS) as [keyof typeof MAPS, (typeof MAPS)[keyof typeof MAPS]][])
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.get(x, y) === c) return { id, x, y };
  return null;
}

/** Copy src's region (sx, sy, w, h) onto dst at (dx, dy), shrunk by `step` (nearest pixel), skipping see-through pixels. */
function blit(dst: Img, src: Img, sx: number, sy: number, w: number, h: number, dx: number, dy: number, step = 1) {
  for (let y = 0; y * step < h; y++) for (let x = 0; x * step < w; x++) {
    const X = sx + x * step, Y = sy + y * step;
    if (X < 0 || Y < 0 || X >= src.width || Y >= src.height) continue;
    const i = (Y * src.width + X) * 4, j = ((dy + y) * dst.width + dx + x) * 4;
    if (src.data[i + 3]! < 128 || dx + x >= dst.width || dy + y >= dst.height) continue;
    dst.data.set(src.data.subarray(i, i + 4), j);
  }
}

/** The opaque bounds of an image. */
function bounds(img: Img) {
  let x0 = img.width, y0 = img.height, x1 = -1, y1 = -1;
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++)
    if (img.data[(y * img.width + x) * 4 + 3]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Shrink img's opaque part to fit a tile, sitting on its bottom edge, and draw it at (dx, dy). */
function fit(dst: Img, img: Img, dx: number, dy: number) {
  const b = bounds(img);
  if (!b) return;
  const step = Math.max(1, Math.ceil(b.w / T), Math.ceil(b.h / T));
  const w = Math.ceil(b.w / step), h = Math.ceil(b.h / step);
  blit(dst, img, b.x, b.y, b.w, b.h, dx + ((T - w) >> 1), dy + T - h, step);
}

export function tileset() {
  const rows = Math.ceil(TILESET.length / COLUMNS);
  const sheet = new PixelCanvas(COLUMNS * T, rows * T);
  TILESET.forEach(([c], i) => {
    const dx = (i % COLUMNS) * T, dy = Math.floor(i / COLUMNS) * T, at = find(c);
    if (!at) {
      const one = new PixelCanvas(T, T);
      drawTile(one as unknown as CanvasRenderingContext2D, c, 0, 0);
      blit(sheet, one, 0, 0, T, T, dx, dy);
      return;
    }
    blit(sheet, mapCanvas(at.id) as unknown as Img, at.x * T, at.y * T, T, T, dx, dy);
    const prop = propSprite(at.id, at.x, at.y, 'greenleaf');
    if (prop) fit(sheet, prop.c as unknown as Img, dx, dy);
    if (c === 'O' || c === 'P') { // a tree drawn over the cats: cut the area round it from the overhead layer
      const over = overheadCanvas(at.id) as unknown as Img, part = new PixelCanvas(5 * T, 6 * T);
      blit(part, over, (at.x - 2) * T, (at.y - 5) * T, 5 * T, 6 * T, 0, 0);
      fit(sheet, part, dx, dy);
    }
  });
  const png = encodePng(sheet.width, sheet.height, new Uint8Array(sheet.data.buffer));
  const tsj = {
    type: 'tileset', version: '1.10', tiledversion: '1.11.2', name: 'tiles',
    image: 'tiles.png', imagewidth: sheet.width, imageheight: sheet.height,
    tilewidth: T, tileheight: T, columns: COLUMNS, tilecount: TILESET.length, margin: 0, spacing: 0,
    tiles: TILESET.map(([c, name], id) => ({
      id,
      properties: [
        { name: 'letter', type: 'string', value: c },
        { name: 'name', type: 'string', value: name },
        { name: 'walk', type: 'string', value: SOLID.has(c) ? 'blocked' : SLOW.has(c) ? 'slow' : 'yes' },
      ],
    })),
  };
  return { png, tsj: JSON.stringify(tsj, null, 1) + '\n' };
}
