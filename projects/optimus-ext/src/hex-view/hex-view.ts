import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, Directive, ElementRef, InjectionToken, TemplateRef, ViewEncapsulation, booleanAttribute, computed, contentChild, inject, input, model, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { map } from 'rxjs';
import { asciiChar, hexByte, hexOffset, hexRows, hexText, moveCursor, selectionRange, toBytes } from './hex-view-model';
import { HexViewStyle } from './hex-view-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface HexViewPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  size?: Record<string, unknown>;
  grid?: Record<string, unknown>;
  head?: Record<string, unknown>;
  row?: Record<string, unknown>;
  offset?: Record<string, unknown>;
  bytes?: Record<string, unknown>;
  byte?: Record<string, unknown>;
  ascii?: Record<string, unknown>;
  char?: Record<string, unknown>;
  note?: Record<string, unknown>;
  selection?: Record<string, unknown>;
  hint?: Record<string, unknown>;
  copy?: Record<string, unknown>;
}

/**
 * The texts it shows, keys of Optimus's `translation`: the headings (`headOffset`, `headHex`,
 * `headAscii`), `size` (`{count}` bytes), `empty`, `truncated` (`{shown}` of `{total}`), `selection`
 * (`{from}`, `to`, `{count}`), `hint`, `copied` and `copyFailed`. What is spoken is under
 * `translation.aria`: `label` (the dump), `copy` (the button) and `byte` (`{offset}`, `{hex}`, `{char}`).
 */
export const HEX_VIEW_TRANSLATION_KEYS = {
  headOffset: 'oxHexViewHeadOffset',
  headHex: 'oxHexViewHeadHex',
  headAscii: 'oxHexViewHeadAscii',
  size: 'oxHexViewSize',
  empty: 'oxHexViewEmpty',
  truncated: 'oxHexViewTruncated',
  selection: 'oxHexViewSelection',
  hint: 'oxHexViewHint',
  copied: 'oxHexViewCopied',
  copyFailed: 'oxHexViewCopyFailed',
  label: 'oxHexViewLabel',
  copy: 'oxHexViewCopy',
  byte: 'oxHexViewByte',
} as const;

type TextKey = keyof typeof HEX_VIEW_TRANSLATION_KEYS;
const SPOKEN: readonly TextKey[] = ['label', 'copy', 'byte'];

const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  headOffset: 'Offset',
  headHex: 'Hex',
  headAscii: 'ASCII',
  size: '{count} bytes',
  empty: 'No bytes.',
  truncated: 'Showing the first {shown} of {total} bytes.',
  selection: '{from}–{to} · {count} bytes selected',
  hint: 'Click a byte or use the arrow keys; Shift extends the selection.',
  copied: 'Copied',
  copyFailed: 'Could not copy',
  label: 'Hex dump',
  copy: 'Copy the selection as hex',
  byte: 'Offset {offset}: {hex}, {char}',
};

/** The selected bytes: from where it started to where the cursor is (either order). */
export interface HexSelection {
  readonly anchor: number;
  readonly cursor: number;
}

/** A byte with its text resolved, for a template that draws it. */
export interface HexByteView {
  readonly byte: number;
  /** Its index in the data. */
  readonly offset: number;
  /** Two upper-case hex digits. */
  readonly hex: string;
  /** The printable character, `.` for others. */
  readonly char: string;
  readonly selected: boolean;
}
export interface HexByteContext {
  readonly $implicit: HexByteView;
}

/** A row's offset. */
export interface HexOffsetContext {
  readonly $implicit: number;
  /** Eight upper-case hex digits. */
  readonly hex: string;
}

/** Draws the text of a byte in the hex column. The cell, its selection and its name stay. */
@Directive({ selector: 'ng-template[oxHexByte]' })
export class OxHexByte {
  readonly template = inject<TemplateRef<HexByteContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxHexByte, context: unknown): context is HexByteContext {
    void context;
    return true;
  }
}

/** Draws a row's offset (decimal, hex with a prefix, a label). */
@Directive({ selector: 'ng-template[oxHexOffset]' })
export class OxHexOffset {
  readonly template = inject<TemplateRef<HexOffsetContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxHexOffset, context: unknown): context is HexOffsetContext {
    void context;
    return true;
  }
}

const HEX_VIEW_INSTANCE = new InjectionToken<OxHexView>('HEX_VIEW_INSTANCE');
let instances = 0;
const SHOW_MS = 1600;

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * A read-only raw inspector: offsets, hex bytes and their ASCII, side by side. Selecting a byte in
 * either column selects it in both (click, Shift+click to extend; arrows, Shift+arrows, Home and End
 * on the keyboard), with its offset and length below and a copy of the selection as hex. Large
 * inputs show their first `limit` bytes; a narrow space shows eight bytes a row instead of sixteen.
 *
 * ```html
 * <ox-hex-view [data]="payload" [(selection)]="selection" />
 * ```
 */
@Component({
  selector: 'ox-hex-view',
  imports: [Bind, NgTemplateOutlet, ButtonModule],
  template: `
    @if (showSize()) {
      <p [class]="cx('size')" [pBind]="ptm('size')">{{ sizeText() }}</p>
    }
    <div
      [class]="cx('grid')"
      [pBind]="ptm('grid')"
      role="grid"
      tabindex="0"
      aria-readonly="true"
      aria-multiselectable="true"
      [attr.aria-label]="ariaLabel() ?? texts().label"
      [attr.aria-activedescendant]="activeId()"
      [style.--ox-hex-per-row]="perRow()"
      (click)="onClick($event)"
      (keydown)="onKeydown($event)"
    >
      <div [class]="cx('head')" [pBind]="ptm('head')" role="row">
        <span [class]="cx('offset')" [pBind]="ptm('offset')" role="columnheader">{{ texts().headOffset }}</span>
        <span [class]="cx('bytes')" [pBind]="ptm('bytes')" role="columnheader">{{ texts().headHex }}</span>
        <span [class]="cx('ascii')" [pBind]="ptm('ascii')" role="columnheader">{{ texts().headAscii }}</span>
      </div>
      @for (row of rows(); track row.offset) {
        <div [class]="cx('row')" [pBind]="ptm('row')" role="row">
          <span [class]="cx('offset')" [pBind]="ptm('offset')" role="rowheader">
            @if (ownOffset(); as own) {
              <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: row.offset, hex: offsetText(row.offset) }" />
            } @else {
              {{ offsetText(row.offset) }}
            }
          </span>
          <span [class]="cx('bytes')" [pBind]="ptm('bytes')" role="gridcell">
            @for (byte of row.bytes; track $index) {
              <span
                [class]="cx('byte', { selected: selected(row.offset + $index), cursor: cursor() === row.offset + $index })"
                [pBind]="ptm('byte')"
                [id]="cellId(row.offset + $index)"
                [attr.data-offset]="row.offset + $index"
                [attr.aria-selected]="selected(row.offset + $index)"
                [attr.aria-label]="cursor() === row.offset + $index ? cursorLabel() : null"
              >
                @if (ownByte(); as own) {
                  <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: byteView(byte, row.offset + $index) }" />
                } @else {
                  {{ hexOf(byte) }}
                }
              </span>
            }
          </span>
          <span [class]="cx('ascii')" [pBind]="ptm('ascii')" role="gridcell" aria-hidden="true">
            @for (byte of row.bytes; track $index) {
              <span
                [class]="cx('char', { selected: selected(row.offset + $index), cursor: cursor() === row.offset + $index, dot: charOf(byte) === '.' && byte !== 46 })"
                [pBind]="ptm('char')"
                [attr.data-offset]="row.offset + $index"
                >{{ charOf(byte) }}</span
              >
            }
          </span>
        </div>
      } @empty {
        <p [class]="cx('note')" [pBind]="ptm('note')">{{ texts().empty }}</p>
      }
    </div>
    @if (truncated()) {
      <p [class]="cx('note')" [pBind]="ptm('note')">{{ truncatedText() }}</p>
    }
    <div [class]="cx('selection')" [pBind]="ptm('selection')" role="status">
      @if (range(); as range) {
        <span>{{ selectionText(range) }}</span>
        <p-button type="button" severity="secondary" [class]="cx('copy')" [pt]="part('copy')" [text]="true" [rounded]="true" icon="pi pi-copy" [ariaLabel]="texts().copy" (onClick)="copy()" />
        @if (copied(); as state) {
          <span>{{ state === 'failed' ? texts().copyFailed : texts().copied }}</span>
        }
      } @else {
        <span [class]="cx('hint')" [pBind]="ptm('hint')">{{ texts().hint }}</span>
      }
    </div>
  `,
  providers: [HexViewStyle, { provide: HEX_VIEW_INSTANCE, useExisting: OxHexView }, { provide: PARENT_INSTANCE, useExisting: OxHexView }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxHexView extends BaseComponent<HexViewPassThrough> {
  componentName = 'OxHexView';
  $pcOxHexView: OxHexView | undefined = inject(HEX_VIEW_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(HexViewStyle);

  /** The bytes to show; a string is shown as its UTF-8 bytes. */
  readonly data = input<string | Uint8Array>(new Uint8Array());
  /** Bytes per row; `null` picks 16, or 8 in a space narrower than `narrowBelow`. */
  readonly bytesPerRow = input<number | null>(null);
  /** At most this many bytes are drawn. */
  readonly limit = input(4096);
  /** Below this width in pixels a row holds 8 bytes instead of 16. */
  readonly narrowBelow = input(520);
  /** The selected bytes, `null` for none. Two-way. */
  readonly selection = model<HexSelection | null>(null);
  /** The line above the dump with the size in bytes. */
  readonly showSize = input(true, { transform: booleanAttribute });
  /** The accessible name of the dump (already translated); the default from the translation when `null`. */
  readonly ariaLabel = input<string | null>(null);

  /** The selection was put on the clipboard as hex (or the browser refused: `copied` is `false`). */
  readonly onCopy = output<{ readonly text: string; readonly copied: boolean }>();

  /** `oxHexByte` and `oxHexOffset` as inputs, for a wrapper that passes its own content on. */
  readonly byteTemplate = input<TemplateRef<HexByteContext> | null>(null);
  /** The template for the offsets, as an input; the same as projecting `oxHexOffset`. */
  readonly offsetTemplate = input<TemplateRef<HexOffsetContext> | null>(null);

  private readonly byteSlot = contentChild(OxHexByte);
  private readonly offsetSlot = contentChild(OxHexOffset);
  protected readonly ownByte = computed(() => this.byteTemplate() ?? this.byteSlot()?.template ?? null);
  protected readonly ownOffset = computed(() => this.offsetTemplate() ?? this.offsetSlot()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly instance = ++instances;
  private readonly narrow = signal(false);
  protected readonly copied = signal<'copied' | 'failed' | null>(null);
  private timer: ReturnType<typeof setTimeout> | undefined;

  protected readonly cursor = computed(() => this.selection()?.cursor ?? null);
  protected readonly range = computed(() => selectionRange(this.selection()?.anchor ?? null, this.cursor()));
  protected readonly bytes = computed(() => toBytes(this.data()));
  protected readonly perRow = computed(() => this.bytesPerRow() ?? (this.narrow() ? 8 : 16));
  protected readonly rows = computed(() => hexRows(this.bytes(), this.perRow(), this.limit()));
  protected readonly truncated = computed(() => this.bytes().length > this.limit());
  protected readonly shownBytes = computed(() => Math.min(this.bytes().length, this.limit()));
  /** What a screen reader hears for the byte under the cursor. */
  protected readonly cursorLabel = computed(() => {
    const at = this.cursor();
    if (at === null) return null;
    const byte = this.bytes()[at];
    return fill(this.texts().byte, { offset: hexOffset(at), hex: hexByte(byte), char: asciiChar(byte) });
  });
  protected readonly activeId = computed(() => {
    const cursor = this.cursor();
    return cursor === null ? null : this.cellId(cursor);
  });

  constructor() {
    super();
    const observer = new ResizeObserver(([entry]) => this.narrow.set(entry.contentRect.width < this.narrowBelow()));
    observer.observe(this.host);
    inject(DestroyRef).onDestroy(() => {
      observer.disconnect();
      clearTimeout(this.timer);
    });
  }

  protected hexOf = hexByte;
  protected charOf = asciiChar;
  protected offsetText = hexOffset;

  protected cellId(offset: number): string {
    return `ox-hex-${this.instance}-${offset}`;
  }

  protected selected(offset: number): boolean {
    const range = this.range();
    return range !== null && offset >= range[0] && offset <= range[1];
  }

  protected byteView(byte: number, offset: number): HexByteView {
    return { byte, offset, hex: hexByte(byte), char: asciiChar(byte), selected: this.selected(offset) };
  }

  protected sizeText(): string {
    return fill(this.texts().size, { count: this.bytes().length });
  }

  protected truncatedText(): string {
    return fill(this.texts().truncated, { shown: this.shownBytes(), total: this.bytes().length });
  }

  protected selectionText(range: readonly [number, number]): string {
    return fill(this.texts().selection, { from: hexOffset(range[0]), to: hexOffset(range[1]), count: range[1] - range[0] + 1 });
  }

  protected onClick(event: MouseEvent): void {
    const cell = (event.target as HTMLElement).closest<HTMLElement>('[data-offset]');
    if (cell) this.moveTo(Number(cell.dataset['offset']), event.shiftKey);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const last = this.shownBytes() - 1;
    if (last < 0) return;
    if (event.key === 'Escape') {
      this.selection.set(null);
      return;
    }
    const next = moveCursor(event.key, this.cursor() ?? 0, this.perRow(), last, event.ctrlKey || event.metaKey);
    if (next === null) return;
    event.preventDefault();
    this.moveTo(next, event.shiftKey);
    this.host.querySelector(`#${this.cellId(next)}`)?.scrollIntoView({ block: 'nearest' });
  }

  /** Puts the selected bytes on the clipboard as hex and says so for a moment. */
  protected async copy(): Promise<void> {
    const text = hexText(this.bytes(), this.range());
    let ok = true;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      ok = false;
    }
    this.copied.set(ok ? 'copied' : 'failed');
    this.onCopy.emit({ text, copied: ok });
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.copied.set(null), SHOW_MS);
  }

  /** The `pt` of a child component: yours under `name`, on its root. */
  protected part(name: keyof HexViewPassThrough): { root: Record<string, unknown> } {
    return { root: { ...this.ptm(name) } };
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private moveTo(offset: number, extend: boolean): void {
    const anchor = this.selection()?.anchor;
    this.selection.set({ anchor: extend && anchor !== undefined ? anchor : offset, cursor: offset });
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    const read = (key: TextKey): string => {
      const value = (SPOKEN.includes(key) ? aria : translation)[HEX_VIEW_TRANSLATION_KEYS[key]];
      return typeof value === 'string' ? value : DEFAULT_TEXTS[key];
    };
    return Object.fromEntries((Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => [key, read(key)])) as Record<TextKey, string>;
  }
}
