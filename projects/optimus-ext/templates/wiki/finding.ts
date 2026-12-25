import { richTextToPlain } from 'optimus-ext/rich-text';
import { outline } from './html';
import type { Doc } from './model';

export interface Found {
  readonly doc: Doc;
  /** How well it fits: words in the title count most, then those in a heading. */
  readonly score: number;
  /** The heading over the first place in the text. */
  readonly heading: { readonly id: string; readonly text: string } | null;
  readonly excerpt: readonly Piece[];
}
/** A piece of text; `hit` is what you looked for. */
export interface Piece {
  readonly text: string;
  readonly hit: boolean;
}

export interface Asked {
  /** Single words and whole phrases in quotes. */
  readonly words: readonly string[];
  readonly label: string | null;
}
/** Reads what somebody typed: `rye "at least four hours" label:recipe`. */
export function asked(typed: string): Asked {
  let label: string | null = null;
  const rest = typed.toLowerCase().replace(/label:(?:"([^"]*)"|(\S*))/g, (_, quoted?: string, plain?: string) => ((label = quoted ?? plain ?? null), ' '));
  return { label: label || null, words: [...rest.matchAll(/"([^"]+)"|(\S+)/g)].map(([, quoted, plain]) => quoted ?? plain).filter((word) => word !== '"') };
}

const plain = new WeakMap<Doc, string>();
const textOf = (doc: Doc): string => {
  if (!plain.has(doc)) plain.set(doc, richTextToPlain(doc.html).trim().replace(/([.!?:,])\s*\n\s*/g, '$1 ').replace(/\s*\n\s*/g, ' · '));
  return plain.get(doc)!;
};
/** Cuts a text at the words that were found. */
export function pieces(text: string, words: readonly string[]): readonly Piece[] {
  if (!words.length) return [{ text, hit: false }];
  const any = new RegExp(`(${words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  return text.split(any).filter(Boolean).map((own) => ({ text: own, hit: words.includes(own.toLowerCase()) }));
}
/** The part of the text around the first word that was found. */
function excerpt(text: string, words: readonly string[], room = 190): readonly Piece[] {
  const low = text.toLowerCase();
  const places = words.map((word) => low.indexOf(word)).filter((at) => at >= 0);
  const from = places.length ? Math.max(0, low.lastIndexOf(' ', Math.max(0, Math.min(...places) - 50)) + 1) : 0;
  const end = from + room < text.length ? Math.max(text.lastIndexOf(' ', from + room), from + 1) : text.length;
  return pieces(`${from ? '… ' : ''}${text.slice(from, end)}${end < text.length ? ' …' : ''}`, words);
}
/** The pages that have all the words, best first. Your server does this for a real wiki. */
export function find(docs: readonly Doc[], { words, label }: Asked): readonly Found[] {
  return docs
    .filter(({ labels }) => !label || labels.includes(label))
    .flatMap((doc) => {
      const [title, text] = [doc.title.toLowerCase(), textOf(doc)];
      const low = text.toLowerCase();
      if (!words.every((word) => title.includes(word) || low.includes(word) || doc.labels.some((own) => own.includes(word)))) return [];
      const heading = words.length ? (outline(doc.html).find((own) => words.some((word) => own.text.toLowerCase().includes(word))) ?? null) : null;
      const score = words.reduce((all, word) => all + (title.startsWith(word) ? 12 : title.includes(word) ? 8 : 0) + (heading?.text.toLowerCase().includes(word) ? 4 : 0) + Math.min(low.split(word).length - 1, 5), 0);
      return [{ doc, score, heading, excerpt: excerpt(text, words) }];
    })
    .sort((a, b) => b.score - a.score || b.doc.changed.localeCompare(a.doc.changed));
}
