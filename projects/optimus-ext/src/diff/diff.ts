import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, InjectionToken, TemplateRef, ViewEncapsulation, booleanAttribute, computed, contentChild, inject, input, linkedSignal, model, numberAttribute, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { map } from 'rxjs';
import { type DiffAnchor, type DiffLine, type DiffPair, anchorKey, anchorOf, diffLines, diffStats, pairLines, wordHighlights } from './diff-lines';
import { DiffStyle } from './diff-style';

export type DiffMode = 'unified' | 'split';

/** What a `#lineAfter` template gets: the line it sits under, as `$implicit`. */
export interface DiffLineContext {
  readonly $implicit: DiffAnchor;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface DiffPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  bar?: Record<string, unknown>;
  stats?: Record<string, unknown>;
  mode?: Record<string, unknown>;
  table?: Record<string, unknown>;
  row?: Record<string, unknown>;
  head?: Record<string, unknown>;
  side?: Record<string, unknown>;
  no?: Record<string, unknown>;
  sign?: Record<string, unknown>;
  text?: Record<string, unknown>;
  highlight?: Record<string, unknown>;
  fold?: Record<string, unknown>;
  plus?: Record<string, unknown>;
  note?: Record<string, unknown>;
}

/**
 * Its texts, as keys of Optimus's `translation`. Visible ones are top-level (`added`, `removed`,
 * `identical`, `unified`, `split`, `before`, `after`, `unchanged`); spoken ones are under
 * `translation.aria` (`view`, `addedLine`, `removedLine`, `comment`). `{count}` and `{line}` are filled in.
 */
export const DIFF_TRANSLATION_KEYS = {
  added: 'oxDiffAdded',
  removed: 'oxDiffRemoved',
  identical: 'oxDiffIdentical',
  unified: 'oxDiffUnified',
  split: 'oxDiffSplit',
  before: 'oxDiffBefore',
  after: 'oxDiffAfter',
  unchanged: 'oxDiffUnchanged',
  view: 'oxDiffView',
  addedLine: 'oxDiffAddedLine',
  removedLine: 'oxDiffRemovedLine',
  comment: 'oxDiffComment',
} as const;

const DEFAULT_TEXTS = {
  added: '+{count} added',
  removed: '−{count} removed',
  identical: 'The two versions are identical.',
  unified: 'Unified',
  split: 'Side by side',
  before: 'Before',
  after: 'After',
  unchanged: '{count} unchanged lines — show',
};
const DEFAULT_ARIA = {
  view: 'Diff layout',
  addedLine: 'Added:',
  removedLine: 'Removed:',
  comment: 'Comment on line {line}',
};

type Row<L> = { readonly kind: 'line'; readonly line: L } | { readonly kind: 'fold'; readonly id: number; readonly count: number };

/** Unchanged runs longer than `2 × context` fold, keeping `context` lines either side of a change. */
function fold<L>(lines: readonly L[], same: (line: L) => boolean, context: number, open: ReadonlySet<number>): readonly Row<L>[] {
  const rows: Row<L>[] = [];
  let i = 0;
  let id = 0;
  while (i < lines.length) {
    if (!same(lines[i])) {
      rows.push({ kind: 'line', line: lines[i++] });
      continue;
    }
    let end = i;
    while (end < lines.length && same(lines[end])) end++;
    const keepHead = i === 0 ? 0 : context;
    const keepTail = end === lines.length ? 0 : context;
    const hidden = end - i - keepHead - keepTail;
    const foldId = id++;
    if (hidden > 1 && !open.has(foldId)) {
      for (let j = i; j < i + keepHead; j++) rows.push({ kind: 'line', line: lines[j] });
      rows.push({ kind: 'fold', id: foldId, count: hidden });
      for (let j = end - keepTail; j < end; j++) rows.push({ kind: 'line', line: lines[j] });
    } else {
      for (let j = i; j < end; j++) rows.push({ kind: 'line', line: lines[j] });
    }
    i = end;
  }
  return rows;
}

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

const DIFF_INSTANCE = new InjectionToken<OxDiff>('DIFF_INSTANCE');

/**
 * Two texts compared line by line (Myers' shortest edit script), unified or side by side, with
 * line numbers, `+` and `−` markers plus words for screen readers (not colour alone), long
 * unchanged runs folded behind *N unchanged lines*, a summary of what changed, and the changed
 * words inside a rewritten line marked.
 *
 * For a code review: `commentable` adds a "+" gutter that emits `onLineComment` with the line's
 * `DiffAnchor`, and a `#lineAfter` template (context: the anchor) renders under each line listed
 * in `annotated`, such as the thread on that line. Annotated lines never fold away. `wrap` breaks
 * long lines instead of scrolling, `flush` drops the frame inside a pane, and `showBar` hides the
 * stats and the layout switch when the page has its own.
 *
 * ```html
 * <ox-diff [oldText]="before" [newText]="after" [(mode)]="layout" />
 * ```
 */
@Component({
  selector: 'ox-diff',
  imports: [Bind, FormsModule, NgTemplateOutlet, SelectButton],
  template: `
    @if (showBar()) {
      <div [class]="cx('bar')" [pBind]="ptm('bar')">
        <span [class]="cx('stats')" [pBind]="ptm('stats')">
          <span [class]="cx('statAdded')">{{ addedText() }}</span>
          <span [class]="cx('statRemoved')">{{ removedText() }}</span>
        </span>
        <span [class]="cx('spacer')"></span>
        <p-selectbutton
          [pt]="ptm('mode')"
          [options]="modes()"
          optionLabel="label"
          optionValue="value"
          [allowEmpty]="false"
          size="small"
          [attr.aria-label]="aria().view"
          [ngModel]="mode()"
          [ngModelOptions]="{ standalone: true }"
          (ngModelChange)="$event && mode.set($event)"
        />
      </div>
      @if (stats().added + stats().removed === 0) {
        <p [class]="cx('identical')" role="status">{{ texts().identical }}</p>
      }
    }
    <ng-template #text let-line>
      @if (line) {
        @if (highlights().get(line); as segments) {
          <span [class]="cx('text')" [pBind]="ptm('text')">@for (s of segments; track $index) {@if (s.changed) {<mark [class]="cx('hl')" [pBind]="ptm('highlight')">{{ s.text }}</mark>} @else {<span>{{ s.text }}</span>}}</span>
        } @else {
          <span [class]="cx('text')" [pBind]="ptm('text')">{{ line.text }}</span>
        }
      } @else {
        <span [class]="cx('text')" [pBind]="ptm('text')"></span>
      }
    </ng-template>
    <ng-template #gutter let-line>
      @if (commentable()) {
        <span [class]="cx('gutter')">
          @if (line) {
            <button type="button" [class]="cx('plus')" [pBind]="ptm('plus')" [attr.aria-label]="commentLabel(line)" (click)="onLineComment.emit(anchor(line))">
              <i class="pi pi-plus" aria-hidden="true"></i>
            </button>
          }
        </span>
      }
    </ng-template>
    <ng-template #notes let-anchors>
      @if (lineAfter(); as tpl) {
        @for (a of anchors; track a.side + a.line) {
          <div [class]="cx('row', { note: true })" [pBind]="ptm('row')" role="row">
            <div role="cell" [class]="cx('note')" [pBind]="ptm('note')"><ng-container *ngTemplateOutlet="tpl; context: { $implicit: a }" /></div>
          </div>
        }
      }
    </ng-template>
    <div [class]="cx('table')" [pBind]="ptm('table')" role="table" [attr.aria-label]="ariaLabel()">
      @if (mode() === 'split') {
        <div [class]="cx('row', { head: true })" [pBind]="ptm('row')" role="row">
          <span role="columnheader" [class]="cx('head')" [pBind]="ptm('head')">{{ oldLabel() ?? texts().before }}</span>
          <span role="columnheader" [class]="cx('head')" [pBind]="ptm('head')">{{ newLabel() ?? texts().after }}</span>
        </div>
        @for (row of splitRows(); track $index) {
          @if (row.kind === 'fold') {
            <div [class]="cx('row')" [pBind]="ptm('row')" role="row">
              <span role="cell" [class]="cx('foldCell')">
                <button type="button" [class]="cx('fold')" [pBind]="ptm('fold')" (click)="unfold(row.id)">{{ unchangedText(row.count) }}</button>
              </span>
            </div>
          } @else {
            <div [class]="cx('row')" [pBind]="ptm('row')" role="row">
              <span role="cell" [class]="cx('side', { kind: row.line.left?.kind ?? 'none' })" [pBind]="ptm('side')">
                <ng-container *ngTemplateOutlet="gutter; context: { $implicit: row.line.left?.kind === 'removed' ? row.line.left : null }" />
                <span [class]="cx('no')" [pBind]="ptm('no')">{{ row.line.left?.oldLine }}</span>
                <span [class]="cx('sign')" [pBind]="ptm('sign')" aria-hidden="true">{{ sign(row.line.left) }}</span>
                <span [class]="cx('srOnly')">{{ kindLabel(row.line.left) }}</span>
                <ng-container *ngTemplateOutlet="text; context: { $implicit: row.line.left }" />
              </span>
              <span role="cell" [class]="cx('side', { kind: row.line.right?.kind ?? 'none' })" [pBind]="ptm('side')">
                <ng-container *ngTemplateOutlet="gutter; context: { $implicit: row.line.right }" />
                <span [class]="cx('no')" [pBind]="ptm('no')">{{ row.line.right?.newLine }}</span>
                <span [class]="cx('sign')" [pBind]="ptm('sign')" aria-hidden="true">{{ sign(row.line.right) }}</span>
                <span [class]="cx('srOnly')">{{ kindLabel(row.line.right) }}</span>
                <ng-container *ngTemplateOutlet="text; context: { $implicit: row.line.right }" />
              </span>
            </div>
            <ng-container *ngTemplateOutlet="notes; context: { $implicit: pairAnchors(row.line) }" />
          }
        }
      } @else {
        @for (row of unifiedRows(); track $index) {
          @if (row.kind === 'fold') {
            <div [class]="cx('row')" [pBind]="ptm('row')" role="row">
              <span role="cell" [class]="cx('foldCell')">
                <button type="button" [class]="cx('fold')" [pBind]="ptm('fold')" (click)="unfold(row.id)">{{ unchangedText(row.count) }}</button>
              </span>
            </div>
          } @else {
            <div [class]="cx('row')" [pBind]="ptm('row')" role="row">
              <span role="cell" [class]="cx('side', { kind: row.line.kind })" [pBind]="ptm('side')">
                <ng-container *ngTemplateOutlet="gutter; context: { $implicit: row.line }" />
                <span [class]="cx('no')" [pBind]="ptm('no')">{{ row.line.oldLine }}</span>
                <span [class]="cx('no')" [pBind]="ptm('no')">{{ row.line.newLine }}</span>
                <span [class]="cx('sign')" [pBind]="ptm('sign')" aria-hidden="true">{{ sign(row.line) }}</span>
                <span [class]="cx('srOnly')">{{ kindLabel(row.line) }}</span>
                <ng-container *ngTemplateOutlet="text; context: { $implicit: row.line }" />
              </span>
            </div>
            <ng-container *ngTemplateOutlet="notes; context: { $implicit: lineAnchors(row.line) }" />
          }
        }
      }
    </div>
  `,
  providers: [DiffStyle, { provide: DIFF_INSTANCE, useExisting: OxDiff }, { provide: PARENT_INSTANCE, useExisting: OxDiff }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxDiff extends BaseComponent<DiffPassThrough> {
  componentName = 'OxDiff';
  $pcOxDiff: OxDiff | undefined = inject(DIFF_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(DiffStyle);

  /** The text before the change; compared with `newText` line by line. */
  readonly oldText = input('');
  /** The text after the change. */
  readonly newText = input('');
  /** The old side's column name in side by side; by default `Before` from the translation. */
  readonly oldLabel = input<string | null>(null);
  /** The new side's column name in side by side; by default `After` from the translation. */
  readonly newLabel = input<string | null>(null);
  /** The diff's accessible name. */
  readonly ariaLabel = input<string | null>(null);
  /** `unified` (one column) or `split` (old and new side by side); the bar's switch changes it (two-way). */
  readonly mode = model<DiffMode>('unified');
  /** Unchanged lines kept around each change before the rest folds. */
  readonly context = input(3, { transform: numberAttribute });
  /** The stats and the unified / side-by-side switch above the diff. */
  readonly showBar = input(true, { transform: booleanAttribute });
  /** Break long lines inside their column instead of scrolling the diff sideways. */
  readonly wrap = input(false, { transform: booleanAttribute });
  /** No frame of its own, for a diff that fills a pane. */
  readonly flush = input(false, { transform: booleanAttribute });
  /** Show a "+" per line that emits `onLineComment`. */
  readonly commentable = input(false, { transform: booleanAttribute });
  /** Lines with something under them (the `#lineAfter` template); they never fold. */
  readonly annotated = input<readonly DiffAnchor[]>([]);
  /** The "+" of a line was pressed. */
  readonly onLineComment = output<DiffAnchor>();
  /** Content drawn under each line listed in `annotated` (a review thread); gets that line's anchor as `$implicit`. */
  protected readonly lineAfter = contentChild<TemplateRef<DiffLineContext>>('lineAfter');

  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly texts = computed(() => this.translated().texts);
  protected readonly aria = computed(() => this.translated().aria);

  protected readonly lines = computed(() => diffLines(this.oldText(), this.newText()));
  protected readonly stats = computed(() => diffStats(this.lines()));
  protected readonly highlights = computed(() => wordHighlights(this.lines()));
  private readonly annotatedKeys = computed(() => new Set(this.annotated().map(anchorKey)));
  private readonly isAnnotated = (line: DiffLine | null): boolean => !!line && this.annotatedKeys().has(anchorKey(anchorOf(line)));
  private readonly unfolded = linkedSignal<ReadonlySet<number>>(() => {
    this.lines();
    this.mode();
    return new Set();
  });
  protected readonly unifiedRows = computed(() => fold<DiffLine>(this.lines(), (line) => line.kind === 'same' && !this.isAnnotated(line), this.context(), this.unfolded()));
  protected readonly splitRows = computed(() =>
    fold<DiffPair>(pairLines(this.lines()), (pair) => pair.left?.kind === 'same' && !this.isAnnotated(pair.left), this.context(), this.unfolded()),
  );
  protected readonly modes = computed(() => [
    { value: 'unified' as DiffMode, label: this.texts().unified },
    { value: 'split' as DiffMode, label: this.texts().split },
  ]);
  protected readonly addedText = computed(() => fill(this.texts().added, { count: this.stats().added }));
  protected readonly removedText = computed(() => fill(this.texts().removed, { count: this.stats().removed }));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected anchor(line: DiffLine): DiffAnchor {
    return anchorOf(line);
  }

  protected commentLabel(line: DiffLine): string {
    return fill(this.aria().comment, { line: anchorOf(line).line });
  }

  protected unchangedText(count: number): string {
    return fill(this.texts().unchanged, { count });
  }

  protected lineAnchors(line: DiffLine): readonly DiffAnchor[] {
    return this.isAnnotated(line) ? [anchorOf(line)] : [];
  }

  /** The notes under a side-by-side row: the old side's removed line, then the new side's line. */
  protected pairAnchors(pair: DiffPair): readonly DiffAnchor[] {
    const lines = pair.left?.kind === 'removed' ? [pair.left, pair.right] : [pair.right];
    return lines.filter((line): line is DiffLine => this.isAnnotated(line)).map(anchorOf);
  }

  protected sign(line: DiffLine | null): string {
    return line?.kind === 'added' ? '+' : line?.kind === 'removed' ? '−' : '';
  }

  protected kindLabel(line: DiffLine | null): string {
    if (!line || line.kind === 'same') return '';
    return line.kind === 'added' ? this.aria().addedLine : this.aria().removedLine;
  }

  protected unfold(id: number): void {
    this.unfolded.update((set) => new Set(set).add(id));
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): { texts: typeof DEFAULT_TEXTS; aria: typeof DEFAULT_ARIA } {
    const translation = (this.config.translation ?? {}) as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    const pick = <T extends Record<string, string>>(defaults: T, keys: Record<string, string>, from: Readonly<Record<string, unknown>>): T => {
      const out: Record<string, string> = {};
      for (const [name, fallback] of Object.entries(defaults)) out[name] = typeof from[keys[name]] === 'string' ? (from[keys[name]] as string) : fallback;
      return out as T;
    };
    return { texts: pick(DEFAULT_TEXTS, DIFF_TRANSLATION_KEYS, translation), aria: pick(DEFAULT_ARIA, DIFF_TRANSLATION_KEYS, aria) };
  }
}

/** For a component that may not import Optimus itself. */
export const OX_DIFF_IMPORTS = [OxDiff] as const;
