import type { VaultFile } from './model';

export type DotKind = 'note' | 'canvas' | 'picture' | 'missing' | 'tag';
/** What a dot stands for. */
export interface Dot {
  readonly id: string;
  readonly kind: DotKind;
  readonly label: string;
  readonly links: number;
}
export interface GraphLine {
  readonly from: string;
  readonly to: string;
}
export interface Graph {
  readonly dots: readonly Dot[];
  readonly lines: readonly GraphLine[];
}
/** A colour for the notes that answer a query. */
export interface GraphGroup {
  readonly id: string;
  readonly query: string;
  readonly color: string;
}
export interface GraphShow {
  readonly tags: boolean;
  readonly pictures: boolean;
  /** Names that are linked to and have no note yet. */
  readonly missing: boolean;
  /** Notes without any link. */
  readonly loose: boolean;
}

/** What the graph is made from. `find` gives the id of the file that a link means. */
export interface GraphSource {
  readonly files: readonly { readonly file: VaultFile; readonly targets: readonly string[]; readonly tags: readonly string[] }[];
  find(target: string): string | null;
  title(file: VaultFile): string;
}
export const tagDot = (name: string): string => `tag:${name}`;
export const missingDot = (name: string): string => `new:${name}`;

export function graphOf({ files, find, title }: GraphSource, show: GraphShow, keep: (id: string) => boolean = () => true): Graph {
  const dots = new Map<string, Omit<Dot, 'links'>>();
  for (const { file } of files) if ((show.pictures || file.kind !== 'picture') && keep(file.id)) dots.set(file.id, { id: file.id, kind: file.kind, label: title(file) });
  const lines = new Map<string, GraphLine>();
  // Two notes that link to each other have one line.
  const join = (from: string, to: string) => from !== to && !lines.has(`${to} ${from}`) && lines.set(`${from} ${to}`, { from, to });
  for (const { file, targets, tags } of files) {
    if (!dots.has(file.id)) continue;
    for (const target of targets) {
      const to = find(target);
      if (to) {
        if (dots.has(to)) join(file.id, to);
      } else if (show.missing) {
        const id = missingDot(target.toLowerCase());
        dots.set(id, { id, kind: 'missing', label: target });
        join(file.id, id);
      }
    }
    if (show.tags) for (const name of tags) {
      dots.set(tagDot(name), { id: tagDot(name), kind: 'tag', label: `#${name}` });
      join(file.id, tagDot(name));
    }
  }
  const links = new Map<string, number>();
  for (const { from, to } of lines.values()) for (const id of [from, to]) links.set(id, (links.get(id) ?? 0) + 1);
  return { dots: [...dots.values()].map((dot) => ({ ...dot, links: links.get(dot.id) ?? 0 })).filter((dot) => show.loose || dot.links), lines: [...lines.values()] };
}

/** Only one note and what is at most so many links away from it. */
export function around({ dots, lines }: Graph, middle: string, depth: number): Graph {
  const near = new Set([middle]);
  for (let step = 0; step < depth; step++) {
    const edge = new Set(near);
    for (const { from, to } of lines) {
      if (edge.has(from)) near.add(to);
      if (edge.has(to)) near.add(from);
    }
  }
  return { dots: dots.filter(({ id }) => near.has(id)), lines: lines.filter(({ from, to }) => near.has(from) && near.has(to)) };
}
/** Bigger with more links, but not by much. */
export const radiusOf = ({ links, kind }: Dot): number => (kind === 'tag' ? 4 : 4.5) + Math.min(9, Math.sqrt(links) * 1.7);
