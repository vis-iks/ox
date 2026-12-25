import { Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import type { OxRichText } from 'optimus-ext/rich-text';
import { PANELS } from './block-menu';
import type { Tone } from './model';
import { Pages } from './pages';
import { isoDay, toDate } from './words';

type Kind = 'table' | 'panel' | 'columns' | 'state' | 'day' | 'live' | 'image';
/** The nearest of these that the caret is in, or that is chosen. */
const KINDS: readonly string[] = ['state', 'day', 'live', 'image', 'table', 'panel', 'columns'];
const TONES: readonly { readonly id: Tone; readonly name: string }[] = [{ id: 'grey', name: 'Grey' }, { id: 'blue', name: 'Blue' }, { id: 'green', name: 'Green' }, { id: 'orange', name: 'Orange' }, { id: 'red', name: 'Red' }, { id: 'violet', name: 'Violet' }];

/** What you can do with the block you are in, under that block: rows and columns, the colour of a panel, the day of a date. */
@Component({
  selector: 'ox-wiki-block-tools',
  imports: [Button, DatePicker, FormsModule, InputText, Select],
  template: `
    @if (own(); as own) {
      <div class="bar" role="toolbar" [attr.aria-label]="names[own.kind]" [style.left.px]="own.left" [style.top.px]="own.top">
        @switch (own.kind) {
          @case ('table') {
            <p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Row" (onClick)="chain().addRowAfter().run()" />
            <p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Column" (onClick)="chain().addColumnAfter().run()" />
            <span class="line"></span>
            <p-button size="small" severity="secondary" [text]="true" icon="pi pi-minus" label="Row" ariaLabel="Delete the row" (onClick)="chain().deleteRow().run()" />
            <p-button size="small" severity="secondary" [text]="true" icon="pi pi-minus" label="Column" ariaLabel="Delete the column" (onClick)="chain().deleteColumn().run()" />
            @if (split()) { <p-button size="small" severity="secondary" [text]="true" label="Merge" (onClick)="chain().mergeCells().run()" /> }
            <span class="line"></span>
            <p-button size="small" severity="secondary" [text]="true" label="Heading" (onClick)="chain().toggleHeaderRow().run()" />
          }
          @case ('panel') {
            @for (kind of panels; track kind.id) { <p-button size="small" severity="secondary" [text]="true" [icon]="kind.icon" [ariaLabel]="kind.name" [title]="kind.name" [ariaPressed]="own.attrs['kind'] === kind.id" [styleClass]="own.attrs['kind'] === kind.id ? 'chosen' : ''" (onClick)="set({ kind: kind.id })" /> }
          }
          @case ('state') {
            <input pInputText pSize="small" class="word" aria-label="Status" [ngModel]="own.attrs['text']" (ngModelChange)="set({ text: $event || ' ' })" (keydown.enter)="after()" />
            @for (tone of tones; track tone.id) { <button type="button" [class]="'tone ' + tone.id" [attr.aria-label]="tone.name" [title]="tone.name" [attr.aria-pressed]="own.attrs['tone'] === tone.id" (click)="set({ tone: tone.id })"></button> }
          }
          @case ('day') { <p-datepicker size="small" appendTo="body" showButtonBar dateFormat="d MM yy" ariaLabel="The day" [ngModel]="toDate(own.attrs['day'])" (ngModelChange)="$event && set({ day: isoDay($event) })" /> }
          @case ('image') {
            <input pInputText pSize="small" class="long" aria-label="What is on the picture" placeholder="What is on it?" [ngModel]="own.attrs['alt']" (ngModelChange)="set({ alt: $event })" />
            @for (wide of widths; track wide.id) { <p-button size="small" severity="secondary" [text]="true" [label]="wide.name" [ariaPressed]="(own.attrs['width'] ?? '') === wide.id" [styleClass]="(own.attrs['width'] ?? '') === wide.id ? 'chosen' : ''" (onClick)="set({ width: wide.id || null })" /> }
          }
          @case ('live') { @if (own.attrs['kind'] === 'labelled') { <p-select size="small" appendTo="body" filter placeholder="Which label?" ariaLabel="Label" [options]="labels()" [ngModel]="own.attrs['about']" (ngModelChange)="set({ about: $event })" /> } @else { <span class="muted">Fills itself</span> } }
          @case ('columns') {
            <p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Column" [disabled]="own.children > 3" (onClick)="columns(own.pos, true)" />
            <p-button size="small" severity="secondary" [text]="true" icon="pi pi-minus" label="Column" ariaLabel="Delete the last column" [disabled]="own.children < 3" (onClick)="columns(own.pos, false)" />
          }
        }
        <span class="line"></span>
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-trash" [ariaLabel]="'Delete: ' + names[own.kind]" title="Delete" (onClick)="drop(own.pos)" />
      </div>
    }
  `,
  styles: `
    .bar { position: absolute; z-index: 3; display: flex; align-items: center; gap: 0.125rem; padding: 0.25rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-overlay-popover-border-radius); background: var(--p-overlay-popover-background); box-shadow: var(--p-overlay-popover-shadow); margin-top: 0.375rem; white-space: nowrap; }
    .line { align-self: stretch; width: 1px; margin: 0.25rem; background: var(--p-content-border-color); }
    .muted { padding-inline: 0.5rem; color: var(--p-text-muted-color); font-size: 0.875rem; }
    .word { width: 8rem; margin-inline-end: 0.25rem; }
    .long { width: 13rem; }
    .tone { width: 1.25rem; height: 1.25rem; margin: 0.125rem; padding: 0; border: 0; border-radius: 50%; background: var(--p-surface-400); cursor: pointer; }
    .blue { background: var(--p-sky-500); } .green { background: var(--p-green-500); } .orange { background: var(--p-orange-500); } .red { background: var(--p-red-500); } .violet { background: var(--p-violet-500); }
    .tone:is([aria-pressed='true'], :focus-visible) { outline: 2px solid var(--p-text-color); outline-offset: 2px; }
    :host ::ng-deep .chosen { background: var(--p-highlight-background); color: var(--p-highlight-color); }
  `,
})
export class BlockTools {
  private readonly pages = inject(Pages);
  readonly field = input.required<OxRichText>();
  /** What the bar is placed in. */
  readonly within = input.required<HTMLElement>();
  protected readonly panels = PANELS;
  protected readonly tones = TONES;
  protected readonly widths = [{ id: '40%', name: 'Small' }, { id: '70%', name: 'Medium' }, { id: '', name: 'Full' }];
  protected readonly names: Readonly<Record<Kind, string>> = { table: 'Table', panel: 'Panel', columns: 'Columns', state: 'Status', day: 'Date', live: 'Block that fills itself', image: 'Picture' };
  protected readonly isoDay = isoDay;
  protected readonly toDate = toDate;
  protected readonly labels = computed(() => [...this.pages.labels()]);
  protected readonly split = computed(() => (this.field().moves(), !!this.field().editor()?.can().mergeCells()));

  protected readonly own = computed(() => {
    this.field().moves();
    const editor = this.field().editor();
    if (!editor?.isEditable) return null;
    const { selection } = editor.state;
    const found: { pos: number; kind: Kind }[] = [];
    const chosen = editor.state.doc.nodeAt(selection.from);
    if ('node' in selection && chosen && KINDS.includes(chosen.type.name)) found.push({ pos: selection.from, kind: chosen.type.name as Kind });
    for (let depth = selection.$from.depth; depth > 0 && !found.length; depth--) {
      const { name } = selection.$from.node(depth).type;
      if (KINDS.includes(name)) found.push({ pos: selection.$from.before(depth), kind: name as Kind });
    }
    const [{ pos, kind }] = found.length ? found : [{ pos: -1, kind: 'table' as Kind }];
    const node = pos < 0 ? null : editor.state.doc.nodeAt(pos);
    const element = pos < 0 ? null : (editor.view.nodeDOM(pos) as HTMLElement | null);
    if (!node || !element?.getBoundingClientRect) return null;
    const [box, frame] = [element.getBoundingClientRect(), this.within().getBoundingClientRect()];
    return { pos, kind, attrs: node.attrs, children: node.childCount, left: Math.max(0, box.left - frame.left), top: box.bottom - frame.top };
  });

  protected chain() {
    return this.field().editor()!.chain().focus();
  }
  /** Changes the block without moving the caret or the focus out of the bar. */
  protected set(attrs: Record<string, unknown>): void {
    const { pos } = this.own()!;
    this.field().editor()!.chain().command(({ tr }) => {
      tr.setNodeMarkup(pos, undefined, { ...tr.doc.nodeAt(pos)!.attrs, ...attrs });
      return true;
    }).setNodeSelection(pos).run();
  }
  /** On with writing, behind it. */
  protected after(): void {
    this.chain().setTextSelection(this.own()!.pos + 1).run();
  }
  protected drop(pos: number): void {
    const size = this.field().editor()!.state.doc.nodeAt(pos)!.nodeSize;
    this.chain().deleteRange({ from: pos, to: pos + size }).run();
  }
  protected columns(pos: number, more: boolean): void {
    const node = this.field().editor()!.state.doc.nodeAt(pos)!;
    const end = pos + node.nodeSize - 1;
    if (more) this.chain().insertContentAt(end, { type: 'column', content: [{ type: 'paragraph' }] }).run();
    else this.chain().deleteRange({ from: end - node.lastChild!.nodeSize, to: end }).run();
  }
}
