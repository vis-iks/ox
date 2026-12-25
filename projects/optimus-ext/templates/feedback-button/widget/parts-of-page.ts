import { OUT } from './capture';
import type { Part } from './model';

const PRESSED = 'a[href], button, input, select, textarea, summary, [role=button], [role=tab], [role=menuitem], [role=checkbox], [role=combobox], [tabindex="0"]';
/** What somebody means when they point at something inside it. */
const WHOLE = `${PRESSED}, h1, h2, h3, h4, img, svg:not(button svg), tr, li, figure, section, article, nav, header, aside, form`;
const NAMES: Readonly<Record<string, string>> = { a: 'Link', button: 'Button', input: 'Field', select: 'Field', textarea: 'Field', h1: 'Heading', h2: 'Heading', h3: 'Heading', h4: 'Heading', img: 'Picture', svg: 'Picture', tr: 'Row', li: 'Item', nav: 'Menu', header: 'Top bar', form: 'Form' };

/** The part of the page at a place on the screen. */
export function partAt(x: number, y: number): HTMLElement | null {
  const hit = document.elementsFromPoint(x, y).find((own) => !own.closest(OUT));
  return (hit?.closest<HTMLElement>(WHOLE) ?? (hit as HTMLElement | undefined)) || null;
}
/** The parts you can go through with the keyboard. */
export const partsInOrder = (): readonly HTMLElement[] => [...document.querySelectorAll<HTMLElement>(`${PRESSED}, h1, h2, h3`)].filter((own) => !own.closest(OUT) && own.checkVisibility() && own.getBoundingClientRect().width > 0);

/** The name a part has for somebody who looks at it. */
export function nameOf(part: Element): string {
  const kind = NAMES[part.getAttribute('role') === 'button' ? 'button' : part.tagName.toLowerCase()] ?? 'Part';
  const label = part.getAttribute('aria-label') ?? (part as HTMLInputElement).labels?.[0]?.textContent ?? part.getAttribute('alt') ?? part.getAttribute('placeholder') ?? part.querySelector('h1, h2, h3, h4')?.textContent ?? part.textContent ?? '';
  const text = label.replace(/\s+/g, ' ').trim();
  return text ? `${kind} “${text.length > 40 ? `${text.slice(0, 38)}…` : text}”` : kind;
}
/** A short way to find it back in the code. */
export function pathOf(part: Element): string {
  const steps: string[] = [];
  for (let own: Element | null = part; own && own !== document.body && steps.length < 4; own = own.parentElement) {
    if (own.id && !/\d{2,}|^p[nv]_id/.test(own.id)) {
      steps.unshift(`#${own.id}`);
      break;
    }
    const tag = own.tagName.toLowerCase();
    const alike = [...(own.parentElement?.children ?? [])].filter(({ tagName }) => tagName === own!.tagName);
    steps.unshift(alike.length > 1 ? `${tag}:nth-of-type(${alike.indexOf(own) + 1})` : tag);
  }
  return steps.join(' > ');
}
export const partOf = (part: Element): Part => ({ name: nameOf(part), path: pathOf(part) });
