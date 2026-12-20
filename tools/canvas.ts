// Just enough of a canvas for the tile and prop art to draw into in Node: fillStyle, fillRect and image data.
// installDocument() makes document.createElement('canvas') return one of these.
export class PixelCanvas {
  data = new Uint8ClampedArray(0);
  fillStyle = '#000';
  imageSmoothingEnabled = false;
  #w = 0;
  #h = 0;
  constructor(width = 300, height = 150) { this.#w = width; this.height = height; }
  // Resizing clears the canvas, as in a browser.
  get width() { return this.#w; }
  set width(w: number) { this.#w = w; this.data = new Uint8ClampedArray(this.#w * this.#h * 4); }
  get height() { return this.#h; }
  set height(h: number) { this.#h = h; this.data = new Uint8ClampedArray(this.#w * this.#h * 4); }
  getContext() { return this; }
  fillRect(x: number, y: number, w: number, h: number) {
    const [r, g, b, a] = parse(this.fillStyle);
    const x0 = Math.max(0, Math.round(x)), y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(this.#w, Math.round(x + w)), y1 = Math.min(this.#h, Math.round(y + h));
    for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) {
      const i = (yy * this.#w + xx) * 4;
      if (a === 255 || !this.data[i + 3]) { this.data[i] = r; this.data[i + 1] = g; this.data[i + 2] = b; this.data[i + 3] = a; continue; }
      const k = a / 255; // see-through paint over what's there (source-over)
      this.data[i] = r * k + this.data[i]! * (1 - k); this.data[i + 1] = g * k + this.data[i + 1]! * (1 - k);
      this.data[i + 2] = b * k + this.data[i + 2]! * (1 - k); this.data[i + 3] = a + this.data[i + 3]! * (1 - k);
    }
  }
  getImageData() { return { width: this.#w, height: this.#h, data: this.data }; }
  putImageData(img: { data: Uint8ClampedArray }) { this.data.set(img.data); }
}

function parse(c: string): [number, number, number, number] {
  let m = /^#([0-9a-f]{3})$/i.exec(c);
  if (m) { const [r, g, b] = [...m[1]!].map((d) => parseInt(d + d, 16)); return [r!, g!, b!, 255]; }
  m = /^#([0-9a-f]{6})$/i.exec(c);
  if (m) { const n = parseInt(m[1]!, 16); return [n >> 16, (n >> 8) & 255, n & 255, 255]; }
  m = /^#([0-9a-f]{8})$/i.exec(c);
  if (m) { const n = parseInt(m[1]!, 16); return [n >>> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  m = /^rgba?\(([^)]+)\)$/.exec(c);
  if (m) { const [r, g, b, a = 1] = m[1]!.split(',').map(Number); return [r!, g!, b!, Math.round(a * 255)]; }
  throw new Error(`colour ${c} isn't understood`);
}

export function installDocument() {
  (globalThis as { document?: unknown }).document = { createElement: () => new PixelCanvas() };
}
