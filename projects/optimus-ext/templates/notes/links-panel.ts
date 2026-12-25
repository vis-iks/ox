import { Component, computed, inject, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { Desk } from './desk';
import { FoundText } from './found-line';
import { linkLabel } from './link-text';
import { Links } from './links';
import { LOOK } from './look';
import type { VaultFile } from './model';
import { iconOf, titleOf } from './paths';
import { type Mention, linkMention, mentionsIn } from './relink';
import type { FoundLine } from './search';
import { Vault } from './vault';
import { Walk, whereOf } from './walk';
import { count } from './words';

interface Place { readonly line: FoundLine; readonly mention?: Mention }
interface Group { readonly file: VaultFile; readonly places: readonly Place[] }

/** Who links to this note, who only names it, and where it links to itself. */
@Component({
  selector: 'ox-notes-links',
  imports: [Button, FoundText, OxEmptyState],
  template: `
    @if (desk.file(); as file) {
      <section>
        <header><button type="button" class="plain focus" [attr.aria-expanded]="open().has('in')" (click)="fold('in')"><i class="pi pi-chevron-right" aria-hidden="true"></i><h3>Links to this note</h3><span class="muted number">{{ many() }}</span></button></header>
        @if (open().has('in')) {
          @for (group of linked(); track group.file.id) {
            <div class="group">
              <button type="button" class="plain focus file" (click)="desk.openFile(group.file.id, whereOf($event))"><i [class]="icon(group.file)" aria-hidden="true"></i><span class="cut">{{ title(group.file) }}</span></button>
              @for (place of group.places; track $index) { @if (place.line.text) { <button type="button" class="plain focus place" (click)="desk.openFile(group.file.id, whereOf($event), { line: place.line.line })"><ox-notes-found [line]="place.line" /></button> } }
            </div>
          } @empty { <p class="muted small none">No note links here yet.</p> }
        }
      </section>
      <section>
        <header>
          <button type="button" class="plain focus" [attr.aria-expanded]="open().has('named')" (click)="fold('named')"><i class="pi pi-chevron-right" aria-hidden="true"></i><h3>Named, not linked</h3><span class="muted number">{{ mentions().length }}</span></button>
          @if (open().has('named') && mentions().length > 1) { <p-button size="small" [text]="true" label="Link all" (onClick)="linkAll()" /> }
        </header>
        @if (open().has('named')) {
          @for (group of named(); track group.file.id) {
            <div class="group">
              <button type="button" class="plain focus file" (click)="desk.openFile(group.file.id, whereOf($event))"><i [class]="icon(group.file)" aria-hidden="true"></i><span class="cut">{{ title(group.file) }}</span></button>
              @for (place of group.places; track $index) {
                <div class="line"><button type="button" class="plain focus place grow" (click)="desk.openFile(group.file.id, whereOf($event), { line: place.line.line })"><ox-notes-found [line]="place.line" /></button><p-button size="small" severity="secondary" [outlined]="true" label="Link" [ariaLabel]="'Link this in ' + title(group.file)" (onClick)="link(group.file, place.mention!)" /></div>
              }
            </div>
          } @empty { <p class="muted small none">Every note that names this one links to it.</p> }
        }
      </section>
      <section>
        <header><button type="button" class="plain focus" [attr.aria-expanded]="open().has('out')" (click)="fold('out')"><i class="pi pi-chevron-right" aria-hidden="true"></i><h3>Links from this note</h3><span class="muted number">{{ out().length }}</span></button></header>
        @if (open().has('out')) {
          @for (link of out(); track link.target) {
            <button type="button" class="plain focus file" [class.muted]="!link.file" (click)="walk.to({ target: link.target, heading: '' }, $event)"><i [class]="link.file ? icon(link.file) : 'pi pi-file-plus'" aria-hidden="true"></i><span class="cut">{{ link.file ? title(link.file) : link.target }}</span>@if (!link.file) { <span class="tiny">not there yet</span> }</button>
          } @empty { <p class="muted small none">This note links to nothing yet.</p> }
        }
      </section>
    } @else { <ox-empty-state title="Open a note to see its links" icon="pi pi-link" /> }
  `,
  styles: [LOOK, `
    :host { display: block; padding: 0 0.5rem 2rem; }
    header { display: flex; align-items: center; min-height: 2.25rem; }
    header .plain { display: flex; flex: 1; align-items: center; gap: 0.5rem; padding: 0.375rem 0.5rem; border-radius: var(--p-content-border-radius); }
    header .plain:hover, .file:hover, .place:hover { background: var(--p-content-hover-background); }
    header h3 { flex: 1; }
    header .number { font-size: 0.8125rem; }
    header .pi { color: var(--p-text-muted-color); font-size: 0.6875rem; transition: transform var(--p-transition-duration); }
    [aria-expanded=true] > .pi { transform: rotate(90deg); }
    section + section { margin-block-start: 0.5rem; padding-block-start: 0.5rem; border-block-start: 1px solid var(--p-content-border-color); }
    .group { margin-block-end: 0.375rem; }
    .file { display: flex; align-items: center; gap: 0.5rem; min-height: 1.875rem; padding: 0.1875rem 0.5rem; border-radius: var(--p-content-border-radius); font-size: 0.9375rem; font-weight: 500; }
    .file.muted { font-weight: 400; }
    .file .pi { flex: none; color: var(--p-text-muted-color); font-size: 0.875rem; }
    .file .tiny { flex: none; margin-inline-start: auto; }
    .place { padding: 0.1875rem 0.5rem 0.1875rem 1.875rem; border-radius: var(--p-content-border-radius); font-size: 0.8125rem; line-height: 1.5; color: var(--p-text-muted-color); }
    .none { padding: 0.25rem 0.5rem 0.5rem 1.875rem; }
    p-button { flex: none; --p-button-sm-padding-y: 0.125rem; --p-button-sm-padding-x: 0.5rem; --p-button-sm-font-size: 0.8125rem; }
    @media (prefers-reduced-motion: reduce) { header .pi { transition: none; } }
  `],
})
export class LinksPanel {
  protected readonly desk = inject(Desk);
  protected readonly walk = inject(Walk);
  private readonly links = inject(Links);
  private readonly vault = inject(Vault);
  protected readonly whereOf = whereOf;
  protected readonly icon = iconOf;
  protected readonly title = titleOf;
  protected readonly open = signal<ReadonlySet<string>>(new Set(['in', 'named']));

  protected readonly linked = computed<readonly Group[]>(() => {
    const groups = new Map<string, { file: VaultFile; places: Place[] }>();
    for (const { file, link } of this.links.to(this.desk.file()?.id ?? '')) {
      const own = groups.get(file.id) ?? { file, places: [] };
      const text = link.at < 0 ? '' : this.links.facts(file).lines[link.line];
      const from = text.indexOf(link.raw);
      own.places.push({ line: { line: link.line, text: text.replace(link.raw, linkLabel(link)), ranges: from < 0 ? [] : [[from, from + linkLabel(link).length]] } });
      groups.set(file.id, own);
    }
    return [...groups.values()].sort((a, b) => b.file.changed.localeCompare(a.file.changed)).map((group) => ({ ...group, places: group.places.map(plain) }));
  });
  protected readonly many = computed(() => this.linked().reduce((sum, { places }) => sum + places.length, 0));
  protected readonly named = computed<readonly Group[]>(() => {
    const own = this.desk.file();
    if (!own || own.kind === 'picture') return [];
    const names = [titleOf(own), ...this.links.facts(own).aliases];
    return this.vault.notes().filter(({ id }) => id !== own.id).flatMap((file) => {
      const facts = this.links.facts(file);
      const places = mentionsIn(file.text, names, splitAt(facts.first, facts.lines)).map((mention): Place => {
        const from = mention.at - (facts.lines.slice(0, mention.line).join('\n').length + (mention.line ? 1 : 0));
        return { mention, line: plain({ line: { line: mention.line, text: facts.lines[mention.line], ranges: [[from, from + mention.words.length]] } }).line };
      });
      return places.length ? [{ file, places }] : [];
    });
  });
  protected readonly mentions = computed(() => this.named().flatMap(({ places }) => places));
  protected readonly out = computed(() => {
    const file = this.desk.file();
    if (!file) return [];
    const seen = new Map<string, { target: string; file?: VaultFile }>();
    for (const { target } of this.links.facts(file).links) {
      const to = target ? this.vault.file(this.links.find(target)) : undefined;
      if (target && to?.id !== file.id && !seen.has(to?.id ?? target.toLowerCase())) seen.set(to?.id ?? target.toLowerCase(), { target, file: to });
    }
    return [...seen.values()];
  });

  protected fold(id: string): void {
    this.open.update((all) => (all.has(id) ? new Set([...all].filter((own) => own !== id)) : new Set([...all, id])));
  }
  protected link(file: VaultFile, mention: Mention): void {
    const undo = this.vault.undo(() => this.vault.write(file.id, linkMention(file.text, mention, this.links.shortest(this.desk.file()!))));
    this.desk.undoable(`Linked in “${titleOf(file)}”`, undo);
  }
  protected linkAll(): void {
    const target = this.links.shortest(this.desk.file()!);
    const many = this.mentions().length;
    // From the back, so the places before it stay right.
    const undo = this.vault.undo(() => {
      for (const { file, places } of this.named()) this.vault.write(file.id, [...places].reverse().reduce((text, { mention }) => linkMention(text, mention!, target), file.text));
    });
    this.desk.undoable(`${count(many, 'link')} made`, undo);
  }
}
const splitAt = (first: number, lines: readonly string[]): number => lines.slice(0, first).join('\n').length;
/** Without the signs of the Markdown around it; the marked words stay where they are said. */
function plain(place: Place): Place {
  const { text, ranges, line } = place.line;
  if (!ranges.length) return place;
  const [[from, to]] = ranges;
  const clean = (part: string) => part.replace(/!?\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\*\*|==|`|(?<!\w)\*|\*(?!\w)/g, '').replace(/\s*\|\s*/g, '  ');
  const before = clean(text.slice(0, from));
  return { ...place, line: { line, text: before + text.slice(from, to) + clean(text.slice(to)), ranges: [[before.length, before.length + to - from]] } };
}
