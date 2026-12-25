import type { LinkParts } from './link-text';
import type { Facts, VaultFile } from './model';
import { iconOf, titleOf } from './paths';

/** One line of the list that opens after `[[`. */
export interface LinkChoice {
  readonly id: string;
  readonly label: string;
  readonly detail: string;
  readonly icon: string;
  readonly link: LinkParts;
}
export interface ChoiceSource {
  readonly files: readonly VaultFile[];
  /** Names that are linked to and have no note yet. */
  readonly missing: readonly string[];
  facts(file: VaultFile): Facts;
  /** The shortest name that means this file. */
  name(file: VaultFile): string;
  find(target: string): VaultFile | undefined;
  /** The note in which somebody types. */
  readonly here?: VaultFile;
}

/** How well a name answers what was typed; 0 is not at all. `cop riv` finds Copper rivets. */
export function rank(name: string, typed: string): number {
  const [text, asked] = [name.toLowerCase(), typed.trim().toLowerCase()];
  if (!asked) return 1;
  if (text === asked) return 5;
  if (text.startsWith(asked)) return 4;
  const words = text.split(/[\s/-]+/);
  if (asked.split(/\s+/).every((part) => words.some((word) => word.startsWith(part)))) return 3;
  return text.includes(asked) ? 2 : 0;
}

/** What `[[…` can become: a note, by its name or another name of it, a heading after `#`, or a note that is not there yet. */
export function linkChoices(typed: string, embed: boolean, { files, missing, facts, name, find, here }: ChoiceSource): readonly LinkChoice[] {
  const [, target, heading, alias] = /^([^#|]*)(?:#([^|]*))?(?:\|(.*))?$/.exec(typed) ?? [, typed];
  const link = (more: Partial<LinkParts>): LinkParts => ({ target: '', heading: '', alias: '', embed, ...more });
  if (alias !== undefined) {
    const parts = link({ target: target!.trim(), heading: heading?.trim() ?? '', alias: alias.trim() });
    return [{ id: 'alias', label: alias.trim() || 'Type the words to show', detail: `goes to ${parts.target || 'this note'}`, icon: 'pi pi-pencil', link: parts }];
  }
  if (heading !== undefined) {
    const file = target!.trim() ? find(target!.trim()) : here;
    if (!file) return [];
    return facts(file).headings.filter(({ text }) => rank(text, heading)).map(({ text, level }, at) => ({ id: `heading-${at}`, label: text, detail: `heading ${level}`, icon: 'pi pi-hashtag', link: link({ target: target!.trim(), heading: text }) }));
  }
  const found: (LinkChoice & { readonly score: number; readonly changed: string })[] = [];
  for (const file of files) {
    const base = { icon: iconOf(file), changed: file.changed };
    // Pictures come first after `![[`, and last after `[[`.
    const extra = (file.kind === 'note') === embed ? -0.5 : 0;
    const own = rank(titleOf(file), target!);
    if (own) found.push({ ...base, id: file.id, label: file.name, detail: file.folder, link: link({ target: name(file) }), score: own + extra });
    if (target) for (const other of facts(file).aliases) {
      const score = rank(other, target);
      if (score) found.push({ ...base, id: `${file.id}-${other}`, label: other, detail: `other name of ${file.name}`, link: link({ target: name(file), alias: other }), score: score - 0.25 });
    }
  }
  found.sort((a, b) => b.score - a.score || b.changed.localeCompare(a.changed));
  const choices: LinkChoice[] = found.slice(0, 30);
  if (!embed) {
    choices.push(...missing.filter((own) => rank(own, target!)).slice(0, 5).map((own) => ({ id: `new-${own}`, label: own, detail: 'not there yet', icon: 'pi pi-link', link: link({ target: own }) })));
    const typedName = target!.trim();
    if (typedName && !find(typedName) && !missing.some((own) => own.toLowerCase() === typedName.toLowerCase())) choices.push({ id: 'new', label: typedName, detail: 'a new note', icon: 'pi pi-file-plus', link: link({ target: typedName }) });
  }
  return choices;
}
