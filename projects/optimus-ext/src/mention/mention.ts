import { CdkConnectedOverlay, CdkOverlayOrigin, type ConnectedPosition } from '@angular/cdk/overlay';
import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChild,
  forwardRef,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { BaseEditableHolder } from '@openng/optimus-ui/baseeditableholder';
import { Bind } from '@openng/optimus-ui/bind';
import { Textarea } from '@openng/optimus-ui/textarea';
import { OxMaxRows } from 'optimus-ext/textarea-max-rows';
import { map } from 'rxjs';
import { mentionQueryAt, mentionSuggestions, type OxMentionOption, type OxMentionQuery, type OxMentionTrigger } from './mention-query';
import { MentionStyle } from './mention-style';

/** What an `option` template gets: the option (`let-option`), the trigger it completes and whether it is the highlighted one. */
export interface OxMentionOptionContext {
  readonly $implicit: OxMentionOption;
  readonly trigger: string;
  readonly active: boolean;
}

/** An option was inserted. */
export interface OxMentionSelectEvent {
  readonly originalEvent: Event | undefined;
  readonly trigger: string;
  readonly option: OxMentionOption;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MentionPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  textarea?: Record<string, unknown>;
  list?: Record<string, unknown>;
  option?: Record<string, unknown>;
  label?: Record<string, unknown>;
  description?: Record<string, unknown>;
}

/**
 * The two spoken texts, as keys of Optimus's `translation.aria` (set them with
 * `Optimus.setTranslation`): the name of the suggestion list, and the announcement that a list opened
 * (`{count}` is how many it holds).
 */
export const MENTION_TRANSLATION_KEYS = { suggestions: 'oxMentionSuggestions', results: 'oxMentionResults' } as const;

const DEFAULT_TEXTS = { suggestions: 'Suggestions', results: '{count} suggestions available, use the up and down arrow keys' };

const MENTION_INSTANCE = new InjectionToken<OxMention>('MENTION_INSTANCE');
let nextId = 0;

/** The CDK's overlay layer sits under Optimus's dialogs (z-index 1000 against 1100+), so a list is lifted above them. */
const OVERLAY_Z_INDEX = '1200';

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

export const MENTION_VALUE_ACCESSOR = {
  provide: NG_VALUE_ACCESSOR,
  useExisting: forwardRef(() => OxMention),
  multi: true,
};

/**
 * A text area that completes what follows a trigger character (`@` for people, `#` for tags) as you
 * type: a list of matching options opens under the field, the Up and Down arrows choose, Enter or Tab
 * insert, Escape closes it. It is a combobox (`role="combobox"` on the text area, the list a `listbox`
 * of `option`s, the highlighted one `aria-activedescendant`), and a form control whose value is the text.
 * Grows with its text up to `maxRows` (Optimus's `autoResize` and `oxMaxRows`); Ctrl or Command with Enter
 * emits `onSubmit`, or Enter alone with `enterSends` (a chat; Shift+Enter starts a new line).
 *
 * ```html
 * <ox-mention [triggers]="[{ char: '@', options: people }, { char: '#', options: tags }]" [(ngModel)]="text" ariaLabel="Message" />
 * ```
 *
 * An `option` template draws an option its own way (an avatar):
 * `<ng-template #option let-option let-trigger="trigger">…</ng-template>`.
 */
@Component({
  selector: 'ox-mention',
  imports: [Bind, CdkConnectedOverlay, CdkOverlayOrigin, FormsModule, NgTemplateOutlet, OxMaxRows, Textarea],
  template: `
    <textarea
      pTextarea
      cdkOverlayOrigin
      #origin="cdkOverlayOrigin"
      #field
      [pTextareaPT]="textareaPt()"
      [fluid]="true"
      [autoResize]="autoResize()"
      [oxMaxRows]="maxRows()"
      [rows]="rows()"
      [attr.id]="inputId()"
      [attr.placeholder]="placeholder()"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-labelledby]="ariaLabelledBy()"
      role="combobox"
      aria-autocomplete="list"
      aria-haspopup="listbox"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="open() ? listId : null"
      [attr.aria-activedescendant]="open() ? optionId(active()) : null"
      [disabled]="$disabled()"
      [ngModel]="modelValue() ?? ''"
      [ngModelOptions]="{ standalone: true }"
      (ngModelChange)="onInput($event ?? '')"
      (keydown)="onKey($event)"
      (click)="sync()"
      (keyup)="onKeyUp($event)"
      (blur)="onBlur()"
    ></textarea>
    <span [class]="cx('status')" role="status">{{ announcement() }}</span>
    <!-- Attached to the page's body (CDK overlay), so a pane or a dialog around the field never clips it. -->
    <ng-template
      cdkConnectedOverlay
      [cdkConnectedOverlayOrigin]="origin"
      [cdkConnectedOverlayOpen]="open()"
      [cdkConnectedOverlayPositions]="positions"
      [cdkConnectedOverlayWidth]="width()"
      (attach)="raise()"
    >
      <ul [class]="cx('list')" [pBind]="ptm('list')" role="listbox" [id]="listId" [attr.aria-label]="listText()">
        @for (option of suggestions(); track option.value; let i = $index) {
          <li
            role="option"
            [id]="optionId(i)"
            [class]="cx('option', { active: i === active() })"
            [pBind]="ptm('option')"
            [attr.aria-selected]="i === active()"
            (mousedown)="$event.preventDefault(); accept(option, $event)"
            (mouseenter)="active.set(i)"
          >
            @if (optionTemplate(); as template) {
              <ng-container *ngTemplateOutlet="template; context: { $implicit: option, trigger: query()?.trigger ?? '', active: i === active() }" />
            } @else {
              <span [class]="cx('label')" [pBind]="ptm('label')">{{ option.label }}</span>
              @if (option.description) {
                <span [class]="cx('description')" [pBind]="ptm('description')">{{ option.description }}</span>
              }
            }
          </li>
        }
      </ul>
    </ng-template>
  `,
  providers: [MENTION_VALUE_ACCESSOR, MentionStyle, { provide: MENTION_INSTANCE, useExisting: OxMention }, { provide: PARENT_INSTANCE, useExisting: OxMention }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxMention extends BaseEditableHolder<MentionPassThrough> {
  componentName = 'OxMention';
  $pcOxMention: OxMention | undefined = inject(MENTION_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MentionStyle);

  /** The trigger characters and what each completes. */
  readonly triggers = input<readonly OxMentionTrigger[]>([]);
  /** The most options a list shows. */
  readonly limit = input(6, { transform: (value: unknown) => numberAttribute(value, 6) });
  /** The text area's height in lines when empty; it also stays this tall without `autoResize`. */
  readonly rows = input(3, { transform: (value: unknown) => numberAttribute(value, 3) });
  /** Grow with the text, up to `maxRows`. */
  readonly autoResize = input(false, { transform: booleanAttribute });
  /** With `autoResize`, the most lines it grows to before it scrolls; `null` for no limit. */
  readonly maxRows = input<number | null>(null);
  /** Greyed hint shown while the field is empty. */
  readonly placeholder = input<string | undefined>(undefined);
  /** The `id` of the text area, for a `<label for>`. */
  readonly inputId = input<string | undefined>(undefined);
  /** The accessible name of the field, when no visible label points at it. */
  readonly ariaLabel = input<string | undefined>(undefined);
  /** The `id` of the element that names the field (a visible label). */
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  /** Enter alone submits (a chat); otherwise Ctrl or Command with Enter does. */
  readonly enterSends = input(false, { transform: booleanAttribute });
  /** The name of the suggestion list, already translated; `null` takes Optimus's `translation.aria`. */
  readonly listLabel = input<string | null>(null);
  /** The text changed, by typing or by inserting an option. */
  readonly onChange = output<{ originalEvent: Event | undefined; value: string }>();
  /** An option was inserted. */
  readonly onSelect = output<OxMentionSelectEvent>();
  /** What is being completed changed (`null` when nothing): to fetch options from a server. */
  readonly onQuery = output<OxMentionQuery | null>();
  /** Submit: Ctrl or Command with Enter, or Enter with `enterSends`. */
  readonly onSubmit = output<void>();

  protected readonly listId = `ox-mention-list-${++nextId}`;
  protected readonly query = signal<OxMentionQuery | null>(null);
  protected readonly active = signal(0);
  protected readonly suggestions = computed(() => {
    const query = this.query();
    if (!query) return [];
    const trigger = this.triggers().find((candidate) => candidate.char === query.trigger);
    return trigger ? mentionSuggestions(query, trigger.options, this.limit()) : [];
  });
  protected readonly open = computed(() => this.suggestions().length > 0);
  /** `<ng-template #option let-option let-trigger="trigger">`: draws each suggestion in place of its label and description; it also gets `active`, the highlighted one. */
  protected readonly optionTemplate = contentChild<TemplateRef<OxMentionOptionContext>>('option');
  protected readonly textareaPt = computed(() => ({ root: this.ptm('textarea') }));

  private readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly listText = computed(() => this.listLabel() ?? this.texts().suggestions);
  protected readonly announcement = computed(() => (this.open() ? fill(this.texts().results, { count: this.suggestions().length }) : ''));

  /** Under the field, or above it when there is no room below. */
  protected readonly positions: ConnectedPosition[] = [
    { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
    { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 },
  ];
  /** As wide as the field (the style caps it). */
  protected readonly width = signal<number | string>('20rem');

  private readonly field = viewChild.required<ElementRef<HTMLTextAreaElement>>('field');
  private readonly overlay = viewChild(CdkConnectedOverlay);

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  override writeControlValue(value: unknown, setModelValue?: (value: unknown) => void): void {
    setModelValue?.(typeof value === 'string' ? value : '');
  }

  /** Focus the text area, caret at the end. */
  focus(): void {
    const area = this.field().nativeElement;
    area.focus();
    area.setSelectionRange(area.value.length, area.value.length);
  }

  protected optionId(index: number): string {
    return `${this.listId}-${index}`;
  }

  protected raise(): void {
    this.width.set(this.field().nativeElement.getBoundingClientRect().width);
    const container = this.overlay()?.overlayRef?.hostElement?.parentElement;
    if (container) container.style.zIndex = OVERLAY_Z_INDEX;
  }

  protected onInput(text: string): void {
    this.writeModelValue(text);
    this.onModelChange(text);
    this.onChange.emit({ originalEvent: undefined, value: text });
    this.sync();
  }

  protected onBlur(): void {
    this.setQuery(null);
    this.onModelTouched();
  }

  protected sync(): void {
    const area = this.field().nativeElement;
    this.setQuery(mentionQueryAt(area.value, area.selectionStart ?? area.value.length, this.triggers().map((trigger) => trigger.char)));
  }

  private setQuery(next: OxMentionQuery | null): void {
    const previous = this.query();
    if (next?.start !== previous?.start || next?.trigger !== previous?.trigger) this.active.set(0);
    if (next?.text !== previous?.text || next?.start !== previous?.start || next?.trigger !== previous?.trigger) {
      this.query.set(next);
      this.onQuery.emit(next);
    }
  }

  protected onKeyUp(event: KeyboardEvent): void {
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) this.sync();
  }

  protected onKey(event: KeyboardEvent): void {
    if (this.open()) {
      const count = this.suggestions().length;
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        this.active.update((i) => (i + (event.key === 'ArrowDown' ? 1 : count - 1)) % count);
      } else if ((event.key === 'Enter' && !event.isComposing) || event.key === 'Tab') {
        this.accept(this.suggestions()[this.active()], event);
      } else if (event.key === 'Escape') {
        this.setQuery(null);
      } else {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const sends = this.enterSends() ? !event.shiftKey && !event.isComposing : event.ctrlKey || event.metaKey;
    if (event.key === 'Enter' && sends) {
      event.preventDefault();
      this.onSubmit.emit();
    }
  }

  protected accept(option: OxMentionOption | undefined, event?: Event): void {
    const query = this.query();
    const area = this.field().nativeElement;
    if (!option || !query) return;
    const caret = area.selectionStart ?? area.value.length;
    const before = `${area.value.slice(0, query.start)}${query.trigger}${option.value} `;
    const text = before + area.value.slice(caret).replace(/^\S*/, '').replace(/^ /, '');
    this.writeModelValue(text);
    this.onModelChange(text);
    this.onChange.emit({ originalEvent: event, value: text });
    this.onSelect.emit({ originalEvent: event, trigger: query.trigger, option });
    this.setQuery(null);
    // After the text area took the new value.
    setTimeout(() => {
      area.focus();
      area.setSelectionRange(before.length, before.length);
    });
  }

  /** The texts from Optimus's `translation.aria`, English where a key is missing. */
  private readTexts(): typeof DEFAULT_TEXTS {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    return {
      suggestions: aria[MENTION_TRANSLATION_KEYS.suggestions] ?? DEFAULT_TEXTS.suggestions,
      results: aria[MENTION_TRANSLATION_KEYS.results] ?? DEFAULT_TEXTS.results,
    };
  }
}
