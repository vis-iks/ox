import { castOf } from './cast';
import { Dice, rect } from './draw';
import { type Sky, lightOf } from './light';
import type { Edit, Photo } from './model';
import { SCENES, type SceneName } from './scenes';
import { curveOf, matrixOf, placeOf, sizeAfter, tonesOf, turned } from './tones';
import type { Face, Someone, View } from './view';

/** What a picture is drawn from. It keeps the hour it was taken, also when somebody corrects the date later. */
export interface Sketch {
  readonly scene: SceneName;
  readonly seed: number;
  readonly year: number;
  /** From 1 to 12. */
  readonly month: number;
  readonly hour: number;
  readonly sky: Sky;
  readonly who: readonly string[];
  /** A moment later in the same burst, in seconds: nearly the same picture. */
  readonly later?: number;
}
/** The size a drawing is made in: always as many points, in the shape of the photo. */
export function canvasOf(width: number, height: number): { readonly w: number; readonly h: number } {
  const wide = Math.sqrt(width / height);
  return { w: Math.round(800 * wide), h: Math.round(800 / wide) };
}

function someone(id: string, year: number, month: number): Someone | undefined {
  const own = castOf(id);
  if (!own) return undefined;
  const shaved = own.beard && (year < own.beard[0] || year > own.beard[1]);
  return { id, looks: own.beard ? { ...own.looks, beard: !shaved } : own.looks, age: Math.max(0.3, year + month / 12 - own.born) };
}

/** The drawing itself, and whose face is where in it. `time` is how far a video is. */
export function draw(sketch: Sketch, width: number, height: number, time = 0): { readonly w: number; readonly h: number; readonly drawing: string; readonly faces: readonly Face[] } {
  const { w, h } = canvasOf(width, height);
  const dice = new Dice(sketch.seed);
  const light = lightOf(dice, sketch.hour, sketch.month, sketch.sky);
  const who = sketch.who.flatMap((id) => someone(id, sketch.year, sketch.month) ?? []);
  const view: View = { w, h, dice, light, month: sketch.month, year: sketch.year, time: time || (sketch.later ?? 0), who, faces: [] };
  // Whatever a scene leaves open shows the horizon, never nothing.
  const drawing = rect(0, 0, w, h, light.on(light.low, 0.6)) + SCENES[sketch.scene][0](view);
  if (!sketch.later) return { w, h, drawing, faces: view.faces };
  // Nobody holds a phone still: a burst moves a little.
  const [zoom, x, y] = [1 + sketch.later * 0.025, -w * sketch.later * 0.018, -h * sketch.later * 0.01];
  return { w, h, drawing: `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${zoom})">${drawing}</g>`, faces: view.faces.map((face) => ({ ...face, x: face.x * zoom + x / w, y: face.y * zoom + y / h, w: face.w * zoom, h: face.h * zoom })) };
}
const svg = (frame: string, size: { readonly width: number; readonly height: number }, inside: string): string => `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(size.width)}" height="${Math.round(size.height)}" viewBox="${frame}">${inside}</svg>`;
const address = (source: string): string => `data:image/svg+xml,${encodeURIComponent(source)}`;

type Drawable = Pick<Photo, 'width' | 'height' | 'sketch' | 'source' | 'edit' | 'sharp'>;
/** The original: the drawing, or the file somebody added. */
function original(photo: Drawable, time: number): { readonly w: number; readonly h: number; readonly drawing: string } {
  if (photo.sketch) return draw(photo.sketch, photo.width, photo.height, time);
  const { w, h } = canvasOf(photo.width, photo.height);
  return { w, h, drawing: `<image href="${photo.source}" width="${w}" height="${h}" preserveAspectRatio="none"/>` };
}
/** The picture as an address for an `<img>`, with everything that was done to it in the editor. */
export function render(photo: Drawable, time = 0, edit: Edit | null | undefined = photo.edit): string {
  const { w, h, drawing } = original(photo, time);
  const blur = photo.sketch && photo.sharp < 0.25 ? `<filter id="blur" x="0" y="0" width="1" height="1"><feGaussianBlur stdDeviation="${((0.3 - photo.sharp) * 44).toFixed(1)} 3"/></filter><g filter="url(#blur)">${drawing}</g>` : drawing;
  if (!edit) return address(svg(`0 0 ${w} ${h}`, { width: w, height: h }, blur));
  const tones = tonesOf(edit);
  const size = turned(w, h, edit.turns);
  const { x, y, w: wide, h: high } = edit.frame;
  const frame = [x * size.w, y * size.h, wide * size.w, high * size.h].map((part) => part.toFixed(1)).join(' ');
  const curve = `<feFuncR type="table" tableValues="${curveOf(tones)}"/><feFuncG type="table" tableValues="${curveOf(tones)}"/><feFuncB type="table" tableValues="${curveOf(tones)}"/>`;
  const edges = tones.edges ? `<radialGradient id="edges" r="0.75"><stop offset="0.45" stop-color="${tones.edges > 0 ? '#000' : '#fff'}" stop-opacity="0"/><stop offset="1" stop-color="${tones.edges > 0 ? '#000' : '#fff'}" stop-opacity="${Math.abs(tones.edges) / 130}"/></radialGradient><rect x="${x * size.w}" y="${y * size.h}" width="${wide * size.w}" height="${high * size.h}" fill="url(#edges)"/>` : '';
  return address(svg(frame, sizeAfter(w, h, edit), `<filter id="tones" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feColorMatrix values="${matrixOf(tones)}"/><feComponentTransfer>${curve}</feComponentTransfer></filter><g filter="url(#tones)"><g transform="${placeOf(w, h, edit)}">${blur}</g></g>${edges}`));
}

/** What was drawn last, so scrolling back does not draw it again. */
class Shelf<T> {
  private readonly all = new Map<string, T>();
  constructor(private readonly most: number) {}

  has(key: string): boolean {
    return this.all.has(key);
  }
  take(key: string, make: () => T): T {
    const known = this.all.get(key);
    const own = known ?? make();
    // Put back at the end: what was not looked at for longest goes first.
    this.all.delete(key);
    this.all.set(key, own);
    if (this.all.size > this.most) this.all.delete(this.all.keys().next().value!);
    return own;
  }
}
const pictures = new Shelf<string>(700);
const people = new Shelf<readonly Face[]>(2000);
const portraits = new Shelf<string | null>(400);

const keyOf = (photo: Photo): string => `${photo.id}${photo.edit ? JSON.stringify(photo.edit) : ''}`;
/** The address of a photo, drawn once. */
export const pictureOf = (photo: Photo): string => pictures.take(keyOf(photo), () => render(photo));
export const originalOf = (photo: Photo): string => (photo.edit ? pictures.take(photo.id, () => render(photo, 0, null)) : pictureOf(photo));
/** Whose face is where in the original. */
export const facesOf = (photo: Photo): readonly Face[] => (photo.sketch?.who.length ? people.take(photo.id, () => draw(photo.sketch!, photo.width, photo.height).faces) : []);
/** Only the face of one of them, square, or `null` when it does not show. */
export function faceOf(photo: Photo, id: string): string | null {
  return portraits.take(`${photo.id}/${id}`, () => {
    const face = facesOf(photo).find((own) => own.id === id);
    if (!face || !photo.sketch) return null;
    const { w, h, drawing } = draw(photo.sketch, photo.width, photo.height);
    const side = Math.min(w, h, Math.max(face.w * w, face.h * h) * 1.4);
    const [x, y] = [Math.min(w - side, Math.max(0, (face.x + face.w / 2) * w - side / 2)), Math.min(h - side, Math.max(0, (face.y + face.h / 2) * h - side / 2))];
    return address(svg(`${x.toFixed(1)} ${y.toFixed(1)} ${side.toFixed(1)} ${side.toFixed(1)}`, { width: 192, height: 192 }, drawing));
  });
}

/** Whether a photo was drawn before, so it can show at once. */
export const isDrawn = (photo: Photo): boolean => pictures.has(keyOf(photo));
const waiting = new Map<object, () => void>();
let turn = 0;
/** Draws when there is time: a few in each frame, the newest wish first, so scrolling stays smooth. Gives the way to cancel. */
export function drawSoon(photo: Photo, done: (address: string) => void): () => void {
  const wish = {};
  waiting.set(wish, () => done(pictureOf(photo)));
  const work = (): void => {
    const until = performance.now() + 7;
    for (const [key, run] of [...waiting].reverse()) {
      waiting.delete(key);
      run();
      if (performance.now() > until) break;
    }
    turn = waiting.size ? requestAnimationFrame(work) : 0;
  };
  turn ||= requestAnimationFrame(work);
  return () => waiting.delete(wish);
}
/** One colour in the light of the photo, to show before the picture is there. */
export function toneOf({ sketch }: Photo): string {
  return sketch ? lightOf(new Dice(sketch.seed), sketch.hour, sketch.month, sketch.sky).on(['screenshot', 'whiteboard', 'crayons', 'paper'].includes(sketch.scene) ? '#d8d6d0' : '#8f9a94', 0.4) : 'var(--p-content-hover-background)';
}
