/** One thing the palette can pick: a page, a record, a command. */
export interface PaletteItem {
  /** Unique within the palette; the track key. */
  readonly id: string;
  /** Already translated. */
  readonly label: string;
  /** A line after the label, already translated: where it lives, what it does. */
  readonly detail?: string;
  /** An icon class (`pi pi-search`); a bare PrimeIcons name (`pi-search`) works too. */
  readonly icon?: string;
  /** Words that find it without being shown (`['theme', 'appearance']` for a dark-mode switch). */
  readonly keywords?: readonly string[];
  /** The keys of its own shortcut, drawn as key caps (`['Mod', 'D']`, as written: pass the wording to show). */
  readonly shortcut?: readonly string[];
  /** Where it goes: the option is then a real link, so middle-click and Ctrl/⌘-click open it in a new tab. */
  readonly href?: string;
  /** A small word at the end of the row (*Not built yet*), already translated. */
  readonly tag?: string;
}

/** A heading and the items under it. */
export interface PaletteGroup {
  readonly id: string;
  /** The heading, already translated. */
  readonly label: string;
  readonly items: readonly PaletteItem[];
}

/** A group as the list shows it: each item with its place among all of them. */
export interface PaletteSection {
  readonly id: string;
  readonly label: string;
  readonly rows: readonly PaletteRow[];
}

/** One item in the list, with its position for the keyboard walk. */
export interface PaletteRow {
  readonly item: PaletteItem;
  /** Position among all shown items, from 0; what `aria-activedescendant` points at. */
  readonly index: number;
}

/** A piece of a label, marked when it is what the viewer typed. */
export interface HighlightPart {
  readonly text: string;
  readonly match: boolean;
}

/** The words of a typed text, lower case and without accents, the way items are compared. */
export function queryWords(query: string): readonly string[] {
  return fold(query).split(/\s+/).filter(Boolean);
}

/** Lower case, accents removed: `Café` and `cafe` are the same. */
function fold(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/**
 * How well an item matches every typed word, `0` for no match: a label that starts with the text
 * beats one with a word that starts with it, then one that contains it, then the detail and the
 * keywords. Every word has to match somewhere.
 */
export function scoreItem(item: PaletteItem, words: readonly string[]): number {
  if (words.length === 0) return 1;
  const label = fold(item.label);
  const rest = fold([item.detail ?? '', ...(item.keywords ?? [])].join(' '));
  let total = 0;
  for (const word of words) {
    const at = label.indexOf(word);
    let score: number;
    if (at === 0) score = 4;
    else if (at > 0 && /[\s\-_/.]/.test(label[at - 1])) score = 3;
    else if (at > 0) score = 2;
    else if (rest.includes(word)) score = 1;
    else return 0;
    total += score;
  }
  return total;
}

/**
 * Keeps the items that match the typed text, best match first within a group, and drops groups with
 * none left. An empty text keeps everything in the given order.
 */
export function filterGroups(groups: readonly PaletteGroup[], query: string): readonly PaletteGroup[] {
  const words = queryWords(query);
  if (words.length === 0) return groups;
  return groups
    .map((group) => ({
      ...group,
      items: group.items
        .map((item, order) => ({ item, order, score: scoreItem(item, words) }))
        .filter((entry) => entry.score > 0)
        .sort((a, b) => b.score - a.score || a.order - b.order)
        .map((entry) => entry.item),
    }))
    .filter((group) => group.items.length > 0);
}

/** The groups as sections with numbered rows, cut after `limit` items (all when `null`); empty groups are left out. */
export function paletteSections(groups: readonly PaletteGroup[], limit: number | null = null): readonly PaletteSection[] {
  const sections: PaletteSection[] = [];
  let index = 0;
  for (const group of groups) {
    const room = limit === null ? group.items.length : Math.max(0, limit - index);
    const rows = group.items.slice(0, room).map((item) => ({ item, index: index++ }));
    if (rows.length) sections.push({ id: group.id, label: group.label, rows });
  }
  return sections;
}

/** How many items there are in all. */
export function countItems(groups: readonly PaletteGroup[]): number {
  return groups.reduce((sum, group) => sum + group.items.length, 0);
}

/**
 * A label cut into pieces, the ones that match a typed word marked. Matching ignores case and
 * accents, so the pieces always join back into `text`.
 */
export function highlightParts(text: string, query: string): readonly HighlightPart[] {
  const words = queryWords(query);
  if (words.length === 0 || !text) return [{ text, match: false }];
  // Folding can change a character's length (a ligature), so match on the folded text only when it keeps its length.
  const folded = fold(text);
  if (folded.length !== text.length) return [{ text, match: false }];
  const marked = new Array<boolean>(text.length).fill(false);
  for (const word of words) {
    for (let at = folded.indexOf(word); at >= 0; at = folded.indexOf(word, at + word.length)) marked.fill(true, at, at + word.length);
  }
  const parts: HighlightPart[] = [];
  let start = 0;
  for (let i = 1; i <= text.length; i++) {
    if (i === text.length || marked[i] !== marked[start]) {
      parts.push({ text: text.slice(start, i), match: marked[start] });
      start = i;
    }
  }
  return parts;
}

/** The position after a key press: arrows wrap, Home and End jump; `null` for any other key. */
export function paletteKeyTarget(current: number, count: number, key: string): number | null {
  if (count <= 0) return null;
  switch (key) {
    case 'ArrowDown':
      return (current + 1) % count;
    case 'ArrowUp':
      return (current - 1 + count) % count;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}
