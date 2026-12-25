import { inside, moved } from './marks';
import type { Picture } from './model';
import { newId } from './words';

/** The widget itself, and anything else that has no place in a picture. */
export const OUT = '[data-feedback-out]';
/** What nobody may see on a picture: the words are replaced before it is drawn. */
export const PRIVATE = '[data-private]';

const asData = async (address: string): Promise<string | null> => {
  try {
    return await readFile(await (await fetch(address)).blob());
  } catch {
    return null; // From another site that does not lend it: the picture goes without.
  }
};
/** All rules of the page. An SVG loads nothing, so fonts and pictures in them become part of the text. */
async function rules(): Promise<string> {
  const fonts = new Set([...document.fonts].filter(({ status }) => status === 'loaded').map(({ family }) => family.replace(/["']/g, '')));
  const all: { css: string; from: string }[] = [];
  const read = (sheet: CSSStyleSheet) => {
    try {
      for (const rule of sheet.cssRules) {
        if (rule instanceof CSSImportRule) { if (rule.styleSheet) read(rule.styleSheet); }
        else if (!(rule instanceof CSSFontFaceRule) || fonts.has(rule.style.getPropertyValue('font-family').replace(/["']/g, ''))) all.push({ css: rule.cssText, from: sheet.href ?? document.baseURI });
      }
    } catch { /* A sheet of another site that cannot be read. */ }
  };
  [...document.styleSheets, ...document.adoptedStyleSheets].forEach(read);
  const known = new Map<string, Promise<string | null>>();
  return (await Promise.all(all.map(async ({ css, from }) => {
    // One format of each font is enough.
    let own = css.startsWith('@font-face') ? css.replace(/src:([^;]*)/, (_, src: string) => `src:${src.split(/,(?=\s*url)/).find((one) => one.includes('woff2')) ?? src}`) : css;
    for (const [whole, , address] of [...own.matchAll(/url\((["']?)((?!data:|#)[^"')]+)\1\)/g)]) {
      const full = new URL(address, from).href;
      if (!known.has(full)) known.set(full, asData(full));
      const data = await known.get(full);
      own = own.replace(whole, data ? `url("${data}")` : 'none');
    }
    return own;
  }))).join('\n');
}

/** Puts in a copy what `cloneNode` leaves behind: what is typed, how far something is scrolled, what is on a canvas. */
async function complete(from: Element, to: Element): Promise<void> {
  const waits: Promise<void>[] = [];
  const pairs: [Element, Element][] = [[from, to]];
  for (let pair = pairs.pop(); pair; pair = pairs.pop()) {
    const [own, copy] = pair;
    [...own.children].forEach((child, at) => pairs.push([child, copy.children[at]]));
    if (own instanceof HTMLInputElement) {
      if (own.type === 'password') copy.setAttribute('value', '');
      else copy.setAttribute('value', own.value);
      copy.toggleAttribute('checked', own.checked);
    } else if (own instanceof HTMLTextAreaElement) copy.textContent = own.value;
    else if (own instanceof HTMLSelectElement) [...copy.querySelectorAll('option')].forEach((option, at) => option.toggleAttribute('selected', at === own.selectedIndex));
    else if (own instanceof HTMLImageElement && own.currentSrc && !own.currentSrc.startsWith('data:')) {
      copy.removeAttribute('srcset');
      waits.push(asData(own.currentSrc).then((data) => copy.setAttribute('src', data ?? '')));
    } else if (own instanceof HTMLCanvasElement) {
      try {
        const image = Object.assign(document.createElement('img'), { src: own.toDataURL() });
        image.className = own.className;
        image.style.cssText = `${own.style.cssText};width:${own.clientWidth}px;height:${own.clientHeight}px`;
        copy.replaceWith(image);
      } catch { /* A canvas with a picture of another site on it stays empty. */ }
    }
    // A copy cannot be scrolled, so what is in it moves.
    if ((own.scrollTop || own.scrollLeft) && own !== document.documentElement) [...copy.children].forEach((child, at) => getComputedStyle(own.children[at]).position !== 'sticky' && ((child as HTMLElement).style.translate = `${-own.scrollLeft}px ${-own.scrollTop}px`));
  }
  await Promise.all(waits);
}

/** The page as it is on the screen now, as SVG. */
export async function pageAsSvg(): Promise<string> {
  const [width, height] = [window.innerWidth, window.innerHeight];
  const root = document.documentElement;
  const copy = document.body.cloneNode(true) as HTMLElement;
  await complete(document.body, copy);
  copy.querySelectorAll(`script, noscript, style, link, template, iframe, ${OUT}`).forEach((own) => own.remove());
  copy.querySelectorAll<HTMLElement>(PRIVATE).forEach((own) => (own.textContent = '•'.repeat(Math.min(own.textContent!.trim().length, 12))));
  if (window.scrollY || window.scrollX) copy.style.translate = `${-window.scrollX}px ${-window.scrollY}px`;
  const { fontSize, colorScheme, backgroundColor } = getComputedStyle(root);
  const ground = [getComputedStyle(document.body).backgroundColor, backgroundColor].find((own) => own !== 'rgba(0, 0, 0, 0)') ?? 'Canvas';
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  // The rules for `:root` and for a dark page have to find the outermost element, which is the SVG here.
  for (const { name, value } of root.attributes) if (name !== 'style') svg.setAttribute(name, value);
  svg.setAttribute('style', `${root.getAttribute('style') ?? ''};font-size:${fontSize};color-scheme:${colorScheme}`);
  svg.setAttribute('width', `${width}`);
  svg.setAttribute('height', `${height}`);
  const style = document.createElement('style');
  style.textContent = `${await rules()}\n*, ::before, ::after { animation: none !important; transition: none !important; caret-color: transparent !important; scrollbar-width: none !important; }`;
  const holder = document.createElementNS('http://www.w3.org/2000/svg', 'foreignObject');
  holder.setAttribute('width', '100%');
  holder.setAttribute('height', '100%');
  const page = document.createElement('div');
  page.style.cssText = `position:relative;width:${width}px;height:${height}px;overflow:hidden;background:${ground}`;
  copy.style.margin = getComputedStyle(document.body).margin;
  page.append(style, copy);
  holder.append(page);
  svg.append(holder);
  // eslint-disable-next-line no-control-regex
  return new XMLSerializer().serializeToString(svg).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
}

const loaded = async (src: string): Promise<HTMLImageElement> => {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
};
const canvasOf = (width: number, height: number) => {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  return { canvas, context: canvas.getContext('2d')! };
};
/** Draws the page, without a question from the browser. Rejects where the browser cannot do it: then a pasted picture does. */
export async function pictureOfPage(name: string): Promise<Picture> {
  const image = await loaded(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(await pageAsSvg())}`);
  const sharp = Math.min(window.devicePixelRatio || 1, 2);
  const [width, height] = [Math.round(window.innerWidth * sharp), Math.round(window.innerHeight * sharp)];
  const { canvas, context } = canvasOf(width, height);
  context.drawImage(image, 0, 0, width, height);
  return { id: newId('picture'), name, src: canvas.toDataURL('image/webp', 0.92), width, height, marks: [] };
}
/** What is in a file, as a `data:` address. */
export const readFile = (file: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
/** A picture from a file or the clipboard. */
export async function pictureOfFile(file: File): Promise<Picture> {
  const src = await readFile(file);
  const { naturalWidth, naturalHeight } = await loaded(src);
  return { id: newId('picture'), name: file.name, src, width: naturalWidth, height: naturalHeight, marks: [] };
}
/** Cuts the picture and takes out what is hidden, for good: nobody can get it back from what is sent. The other marks stay marks. */
export async function finished({ cut, ...picture }: Picture): Promise<Picture> {
  const { marks } = picture;
  const hidden = marks.flatMap((own) => (own.type === 'hide' ? [own] : []));
  if (!hidden.length && !cut) return picture;
  const box = inside(cut ?? { x: 0, y: 0, width: picture.width, height: picture.height }, picture.width, picture.height);
  const { canvas, context } = canvasOf(box.width, box.height);
  context.drawImage(await loaded(picture.src), -box.x, -box.y);
  context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--p-surface-800').trim() || '#262626';
  for (const own of hidden) context.fillRect(own.x - box.x, own.y - box.y, own.width, own.height);
  return { ...picture, src: canvas.toDataURL('image/webp', 0.92), width: box.width, height: box.height, marks: marks.filter((own) => own.type !== 'hide').map((own) => moved(own, { x: -box.x, y: -box.y })) };
}
