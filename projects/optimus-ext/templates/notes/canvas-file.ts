import { readLink } from './link-text';
import type { Facts, LinkFact } from './model';

/** The sides of a card where an arrow begins or ends. */
export type CardSide = 'top' | 'right' | 'bottom' | 'left';
/** One of the six colours, `1` to `6`, as the format names them; none is grey. */
export type CardColor = '1' | '2' | '3' | '4' | '5' | '6';
interface CardBase {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly color?: CardColor;
}
export type Card =
  | (CardBase & { readonly type: 'text'; readonly text: string })
  | (CardBase & { readonly type: 'file'; readonly file: string })
  | (CardBase & { readonly type: 'link'; readonly url: string })
  | (CardBase & { readonly type: 'group'; readonly label?: string });
export interface Arrow {
  readonly id: string;
  readonly fromNode: string;
  readonly fromSide: CardSide;
  readonly toNode: string;
  readonly toSide: CardSide;
  readonly color?: CardColor;
  readonly label?: string;
  /** `none` is a line without a point. */
  readonly toEnd?: 'none' | 'arrow';
}
/** A canvas as the open format JSON Canvas has it (jsoncanvas.org), so other apps can open it. */
export interface CanvasFile {
  readonly nodes: readonly Card[];
  readonly edges: readonly Arrow[];
}

export function readCanvas(text: string): CanvasFile {
  try {
    const { nodes = [], edges = [] } = JSON.parse(text || '{}') as Partial<CanvasFile>;
    return { nodes, edges };
  } catch {
    return { nodes: [], edges: [] };
  }
}
export const writeCanvas = (canvas: CanvasFile): string => JSON.stringify(canvas, null, 2);

/** A path as a card names it, ending and all; a link leaves `.md` out. */
export const targetOf = (file: string): string => file.replace(/\.md$/, '');

/** What a canvas links to: the notes that lie on it, and the links in its cards. */
export function canvasFacts(text: string): Facts {
  const links = readCanvas(text).nodes.flatMap<LinkFact>((card) => {
    if (card.type === 'file') return [{ raw: '', target: targetOf(card.file), heading: '', alias: '', embed: true, at: -1, line: 0 }];
    return card.type === 'text' ? [...card.text.matchAll(/!?\[\[[^[\]\n]+\]\]/g)].flatMap(([raw]) => { const link = readLink(raw); return link ? [{ ...link, at: -1, line: 0 }] : []; }) : [];
  });
  return { properties: [], aliases: [], headings: [], links, tasks: [], tags: [], lines: [], first: 0, words: 0, characters: 0 };
}
/** The canvas after a file was named or placed anew. */
export function renameInCanvas(text: string, from: string, to: string): string {
  const canvas = readCanvas(text);
  return writeCanvas({ ...canvas, nodes: canvas.nodes.map((card) => (card.type === 'file' && card.file.toLowerCase() === from.toLowerCase() ? { ...card, file: to } : card)) });
}
