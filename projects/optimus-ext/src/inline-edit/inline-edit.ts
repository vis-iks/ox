import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { InputText } from '@openng/optimus-ui/inputtext';
import { map } from 'rxjs';
import { inlineText, isInlineChange, parseInlineNumber } from './inline-edit-model';
import { InlineEditStyle } from './inline-edit-style';

/** What kind of editor a value gets: a text field, a number field (a comma counts as the decimal point) or a list of choices. */
export type InlineEditType = 'text' | 'number' | 'select';

/** A choice of a `select` editor; `label` is already in the reader's language. */
export interface InlineEditOption {
  readonly value: string;
  readonly label: string;
}

/** What a committed edit carries: the text, a number for a `number` editor, `null` when a number was cleared. */
export type InlineEditValue = string | number | null;

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface InlineEditPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  display?: Record<string, unknown>;
  text?: Record<string, unknown>;
  pencil?: Record<string, unknown>;
  editor?: Record<string, unknown>;
  problem?: Record<string, unknown>;
}

/**
 * The texts it speaks or shows. `invalidNumber` is a top-level key of Optimus's `translation`;
 * `edit` (`{label}`, `{value}`) is read out, so it is under `translation.aria`.
 */
export const INLINE_EDIT_TRANSLATION_KEYS = {
  invalidNumber: 'oxInlineEditInvalidNumber',
  edit: 'oxInlineEditEdit',
} as const;

const DEFAULT_TEXTS = {
  invalidNumber: 'Enter a number',
  edit: '{label}: {value}. Press Enter to edit',
};

/** What the display slot draws. */
export interface InlineEditDisplayContext {
  /** The text shown for the value: `display` when given, else the value as text. */
  readonly $implicit: string;
  /** The stored value. */
  readonly value: unknown;
}

/** What the editor slot gets, to build its own editor. */
export interface InlineEditEditorContext {
  /** The text being edited: the value as text when the editor opened. */
  readonly $implicit: string;
  /** The stored value. */
  readonly value: unknown;
  /** Ends the edit with a value: reports `onCommit` when it differs from the stored one, else `onCancel`. */
  readonly commit: (value: InlineEditValue) => void;
  /** Ends the edit without a change. */
  readonly cancel: () => void;
  /** The accessible name of what is edited. */
  readonly label: string;
}

/** Draws the value while it is not edited, in place of its text (the pencil stays, see `pencil`). */
@Directive({ selector: 'ng-template[oxInlineEditDisplay]' })
export class OxInlineEditDisplay {
  readonly template = inject<TemplateRef<InlineEditDisplayContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxInlineEditDisplay, context: unknown): context is InlineEditDisplayContext {
    void context;
    return true;
  }
}

/**
 * Draws the editor, in place of the text, number or choice editor. It focuses the first control it
 * contains; call `commit` and `cancel` from the context to end the edit. Escape cancels on its
 * own, and its keys stay inside, as the built-in editors' do.
 */
@Directive({ selector: 'ng-template[oxInlineEditEditor]' })
export class OxInlineEditEditor {
  readonly template = inject<TemplateRef<InlineEditEditorContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxInlineEditEditor, context: unknown): context is InlineEditEditorContext {
    void context;
    return true;
  }
}

const INLINE_EDIT_INSTANCE = new InjectionToken<OxInlineEdit>('INLINE_EDIT_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? params[key] : whole));
}

/**
 * A value shown as text that becomes an editor when someone double-clicks it or presses Enter or
 * F2: a text field, a number field or a list of choices. Enter or leaving the editor commits,
 * Escape cancels, a number that does not parse says so and is not committed. The editor keeps its
 * keys: nothing typed in it reaches the list or grid around it. `onCommit` carries the new value;
 * the page validates and stores it. Control the editor from outside with `[(editing)]`, or start
 * it open (`[editing]="true"`), as a rename field does.
 *
 * ```html
 * <ox-inline-edit [value]="row.price" type="number" ariaLabel="Price" (onCommit)="save(row, $event)" />
 * ```
 */
@Component({
  selector: 'ox-inline-edit',
  imports: [Bind, InputText, NgTemplateOutlet],
  template: `
    @if (editing()) {
      @if (ownEditor(); as editor) {
        <!-- eslint-disable-next-line @angular-eslint/template/interactive-supports-focus -->
        <span #custom [class]="cx('editor')" [pBind]="ptm('editor')" (keydown)="onCustomKey($event)">
          <ng-container [ngTemplateOutlet]="editor" [ngTemplateOutletContext]="editorContext()" />
        </span>
      } @else if (type() === 'select') {
        <select
          #field
          class="ox-inline-edit-field p-inputtext p-component"
          [attr.aria-label]="ariaLabel()"
          (change)="commitSelect($event)"
          (keydown)="onKeydown($event)"
          (blur)="cancel()"
          (click)="isolate($event)"
          (dblclick)="isolate($event)"
          (pointerdown)="isolate($event)"
        >
          @for (option of options(); track option.value) {
            <option [value]="option.value" [selected]="option.value === draft()">{{ option.label }}</option>
          }
        </select>
      } @else {
        <input
          #field
          pInputText
          class="ox-inline-edit-field"
          type="text"
          [pSize]="size() ?? undefined"
          [class.ng-invalid]="problem()"
          [class.ng-dirty]="problem()"
          [attr.inputmode]="type() === 'number' ? 'decimal' : null"
          [attr.aria-label]="ariaLabel()"
          [attr.aria-invalid]="problem() ? true : null"
          [value]="draft()"
          (input)="onInput($event)"
          (keydown)="onKeydown($event)"
          (blur)="onBlur()"
          (click)="isolate($event)"
          (dblclick)="isolate($event)"
          (pointerdown)="isolate($event)"
        />
      }
      @if (problem()) {
        <span [class]="cx('problem')" [pBind]="ptm('problem')" role="alert">{{ texts().invalidNumber }}</span>
      }
    } @else {
      <span
        [class]="cx('display', { end: type() === 'number' })"
        [pBind]="ptm('display')"
        [attr.tabindex]="focusable() ? 0 : null"
        [attr.role]="focusable() ? 'button' : null"
        [attr.aria-label]="focusable() ? editLabel() : null"
        (dblclick)="start()"
        (keydown.enter)="focusable() && start()"
        (keydown.f2)="focusable() && start()"
      >
        @if (ownDisplay(); as display) {
          <ng-container [ngTemplateOutlet]="display" [ngTemplateOutletContext]="{ $implicit: shown(), value: value() }" />
        } @else {
          <span [class]="cx('text')" [pBind]="ptm('text')">{{ shown() }}</span>
        }
        @if (pencil()) {
          <i [class]="cx('pencil') + ' pi pi-pencil'" [pBind]="ptm('pencil')" aria-hidden="true"></i>
        }
      </span>
    }
  `,
  providers: [InlineEditStyle, { provide: INLINE_EDIT_INSTANCE, useExisting: OxInlineEdit }, { provide: PARENT_INSTANCE, useExisting: OxInlineEdit }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxInlineEdit extends BaseComponent<InlineEditPassThrough> {
  componentName = 'OxInlineEdit';
  $pcOxInlineEdit: OxInlineEdit | undefined = inject(INLINE_EDIT_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(InlineEditStyle);

  /** The stored value; the editor starts from it, and an unchanged commit is compared with it. */
  readonly value = input<unknown>(null);
  /** The text shown while not editing; by default the value as text. */
  readonly display = input<string | null>(null);
  /** The editor: `text`, `number` or `select`. */
  readonly type = input<InlineEditType>('text');
  /** The choices of a `select` editor. */
  readonly options = input<readonly InlineEditOption[]>([]);
  /** The accessible name of what is edited (already translated), for the editor and the display. */
  readonly ariaLabel = input.required<string>();
  /** `small` for dense rows. */
  readonly size = input<'small' | null>(null);
  /** Gives the display a tab stop and the button role; turn it off inside a grid, which moves focus itself. */
  readonly focusable = input(true, { transform: booleanAttribute });
  /** Draws the pencil on hover and focus (its resting look is the `pencil.opacity` token). */
  readonly pencil = input(true, { transform: booleanAttribute });
  /** Stops clicks and pointer presses in the editor from reaching what is around it (a card that opens on click). */
  readonly isolatePointer = input(false, { transform: booleanAttribute });
  /** Whether the editor is open; two-way. `true` from the start opens it at once, with its text selected. */
  readonly editing = model(false);

  /** `oxInlineEditDisplay` as an input, for a wrapper that passes its own content on. */
  readonly displayTemplate = input<TemplateRef<InlineEditDisplayContext> | null>(null);
  /** `oxInlineEditEditor` as an input, for a wrapper that passes its own content on. */
  readonly editorTemplate = input<TemplateRef<InlineEditEditorContext> | null>(null);

  /** The edit ended with a value that differs from `value`. */
  readonly onCommit = output<InlineEditValue>();
  /** The edit ended without a change: Escape, leaving a choice, or the same value. */
  readonly onCancel = output<void>();
  /** The edit ended, either way; follows `onCommit` or `onCancel`. A host that opened the editor drops it here. */
  readonly onClose = output<void>();

  private readonly field = viewChild<ElementRef<HTMLInputElement | HTMLSelectElement>>('field');
  private readonly custom = viewChild<ElementRef<HTMLElement>>('custom');
  private readonly ownDisplaySlot = contentChild(OxInlineEditDisplay);
  private readonly ownEditorSlot = contentChild(OxInlineEditEditor);
  protected readonly ownDisplay = computed(() => this.displayTemplate() ?? this.ownDisplaySlot()?.template ?? null);
  protected readonly ownEditor = computed(() => this.editorTemplate() ?? this.ownEditorSlot()?.template ?? null);
  protected readonly draft = signal('');
  protected readonly problem = signal(false);
  private readonly done = signal(false);

  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly shown = computed(() => this.display() ?? inlineText(this.value()));
  protected readonly editLabel = computed(() => fill(this.texts().edit, { label: this.ariaLabel(), value: this.shown() }));
  protected readonly editorContext = computed<InlineEditEditorContext>(() => ({
    $implicit: this.draft(),
    value: this.value(),
    commit: (value) => this.finish(value),
    cancel: () => this.cancel(),
    label: this.ariaLabel(),
  }));

  constructor() {
    super();
    effect(() => {
      if (!this.editing()) return;
      this.done.set(false);
      this.problem.set(false);
      this.draft.set(inlineText(untracked(this.value)));
      afterNextRender(
        () => {
          const element = this.field()?.nativeElement ?? this.custom()?.nativeElement.querySelector<HTMLElement>('input, select, textarea, button, [tabindex]');
          element?.focus();
          if (element instanceof HTMLInputElement) element.select();
        },
        { injector: this.injector },
      );
    });
  }

  /** Opens the editor. */
  start(): void {
    this.editing.set(true);
  }

  /** Ends the edit without a change. */
  cancel(): void {
    if (this.done()) return;
    this.done.set(true);
    this.editing.set(false);
    this.onCancel.emit();
    this.onClose.emit();
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected isolate(event: Event): void {
    if (this.isolatePointer()) event.stopPropagation();
  }

  protected onInput(event: Event): void {
    this.draft.set((event.target as HTMLInputElement).value);
    this.problem.set(false);
  }

  protected onKeydown(event: KeyboardEvent): void {
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      this.cancel();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (this.type() === 'select') this.finish((event.target as HTMLSelectElement).value);
      else this.commitText();
    }
  }

  protected onCustomKey(event: KeyboardEvent): void {
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      this.cancel();
    }
  }

  protected onBlur(): void {
    if (this.done()) return;
    if (!this.commitText()) this.cancel();
  }

  protected commitSelect(event: Event): void {
    this.finish((event.target as HTMLSelectElement).value);
  }

  /** Commits the typed text; `false` when a number does not parse. */
  private commitText(): boolean {
    const text = this.draft().trim();
    if (this.type() !== 'number') {
      this.finish(text);
      return true;
    }
    const parsed = parseInlineNumber(text);
    if (parsed === undefined) {
      this.problem.set(true);
      return false;
    }
    this.finish(parsed);
    return true;
  }

  private finish(value: InlineEditValue): void {
    if (this.done()) return;
    this.done.set(true);
    this.editing.set(false);
    if (isInlineChange(value, this.value())) this.onCommit.emit(value);
    else this.onCancel.emit();
    this.onClose.emit();
  }

  private readTexts(): Readonly<Record<keyof typeof DEFAULT_TEXTS, string>> {
    const top = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (top['aria'] ?? {}) as Readonly<Record<string, unknown>>;
    const read = (source: Readonly<Record<string, unknown>>, name: keyof typeof DEFAULT_TEXTS): string => {
      const value = source[INLINE_EDIT_TRANSLATION_KEYS[name]];
      return typeof value === 'string' ? value : DEFAULT_TEXTS[name];
    };
    return { invalidNumber: read(top, 'invalidNumber'), edit: read(aria, 'edit') };
  }
}
