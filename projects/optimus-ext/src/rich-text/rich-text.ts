import { CdkConnectedOverlay, type ConnectedPosition } from '@angular/cdk/overlay';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  InjectionToken,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { BaseEditableHolder } from '@openng/optimus-ui/baseeditableholder';
import { Bind } from '@openng/optimus-ui/bind';
import { Editor, type Extensions } from '@tiptap/core';
import type { SuggestionOptions, SuggestionProps } from '@tiptap/suggestion';
import { mentionSuggestions } from 'optimus-ext/mention';
import { map } from 'rxjs';
import { richTextExtensions } from './rich-text-extensions';
import type { RichTextOption, RichTextTrigger } from './rich-text-model';
import { RichTextStyle } from './rich-text-style';

/** What was written, as rich text and as plain words. */
export interface RichTextChangeEvent {
  readonly value: string;
  readonly text: string;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface RichTextPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  field?: Record<string, unknown>;
  list?: Record<string, unknown>;
  option?: Record<string, unknown>;
  optionGroup?: Record<string, unknown>;
  optionIcon?: Record<string, unknown>;
  optionLabel?: Record<string, unknown>;
  optionDescription?: Record<string, unknown>;
}

/** The texts it speaks, as keys of Optimus's `translation.aria`: the name of the suggestions, and that they opened (`{count}`). */
export const RICH_TEXT_TRANSLATION_KEYS = { suggestions: 'oxRichTextSuggestions', results: 'oxRichTextResults' } as const;
const DEFAULT_TEXTS = { suggestions: 'Suggestions', results: '{count} suggestions available, use the up and down arrow keys' };

interface Suggesting {
  readonly options: readonly RichTextOption[];
  /** Nothing is typed yet, so the groups have their headings. */
  readonly grouped: boolean;
  readonly origin: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  pick(option: RichTextOption): void;
}

const RICH_TEXT_INSTANCE = new InjectionToken<OxRichText>('RICH_TEXT_INSTANCE');
let nextId = 0;
/** Above Optimus's dialogs, which are above the CDK's overlays. */
const OVERLAY_Z_INDEX = '1200';

export const RICH_TEXT_VALUE_ACCESSOR = { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => OxRichText), multi: true };

/**
 * A field for text with a layout: bold, links, lists, tasks, quotes, code and pictures, on Tiptap. A form
 * control whose value is HTML, and `''` when nothing is written. Markdown works while you type (`**bold**`,
 * `- `, `> `), and `triggers` complete people, tags and emoji. `ox-rich-text-toolbar` inside it stands above the text;
 * anything else you put in it (a row with Send) stands under it. Show what was written with `ox-rich-text-view`.
 *
 * ```html
 * <ox-rich-text [(ngModel)]="text" ariaLabel="Answer" placeholder="Write an answer">
 *   <ox-rich-text-toolbar />
 * </ox-rich-text>
 * ```
 */
@Component({
  selector: 'ox-rich-text',
  imports: [Bind, CdkConnectedOverlay],
  template: `
    <ng-content select="ox-rich-text-toolbar" />
    <div #field [class]="cx('field')" [pBind]="ptm('field')" (mousedown)="toField($event)"></div>
    <ng-content />
    <span [class]="cx('status')" role="status">{{ announcement() }}</span>
    <!-- In the page's body, so a dialog or pane around the field never clips it. -->
    @if (suggesting(); as now) {
      <ng-template cdkConnectedOverlay [cdkConnectedOverlayOrigin]="now.origin" [cdkConnectedOverlayOpen]="true" [cdkConnectedOverlayPositions]="positions" [cdkConnectedOverlayPush]="true" (attach)="raise()">
        <ul [class]="cx('list')" [pBind]="ptm('list')" role="listbox" [id]="listId" [attr.aria-label]="texts().suggestions">
          @for (option of now.options; track option.value; let i = $index) {
            @if (now.grouped && option.group && option.group !== now.options[i - 1]?.group) {
              <li role="presentation" [class]="cx('optionGroup')" [pBind]="ptm('optionGroup')">{{ option.group }}</li>
            }
            <li role="option" [id]="optionId(i)" [class]="cx('option', { active: i === active() })" [pBind]="ptm('option')" [attr.aria-selected]="i === active()" (mousedown)="$event.preventDefault(); now.pick(option)" (mouseenter)="active.set(i)">
              @if (option.icon) {
                <i [class]="cx('optionIcon', { icon: option.icon })" [pBind]="ptm('optionIcon')" aria-hidden="true"></i>
              }
              <span [class]="cx('optionLabel')" [pBind]="ptm('optionLabel')">{{ option.label }}</span>
              @if (option.description) {
                <span [class]="cx('optionDescription')" [pBind]="ptm('optionDescription')">{{ option.description }}</span>
              }
            </li>
          }
        </ul>
      </ng-template>
    }
  `,
  providers: [RICH_TEXT_VALUE_ACCESSOR, RichTextStyle, { provide: RICH_TEXT_INSTANCE, useExisting: OxRichText }, { provide: PARENT_INSTANCE, useExisting: OxRichText }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", '(paste)': 'onFilesIn($event, $event.clipboardData)', '(drop)': 'onFilesIn($event, $event.dataTransfer)' },
  hostDirectives: [Bind],
})
export class OxRichText extends BaseEditableHolder<RichTextPassThrough> {
  componentName = 'OxRichText';
  $pcOxRichText: OxRichText | undefined = inject(RICH_TEXT_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(RichTextStyle);

  /** Greyed hint while nothing is written. */
  readonly placeholder = input('');
  /** The accessible name of the field, when no visible label names it. */
  readonly ariaLabel = input<string | undefined>(undefined);
  /** The `id` of the element that names the field (a visible label). */
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  /** What a character completes: `@` a person, `#` a tag, `:` an emoji (`asText`). The characters are read once, the options may change. */
  readonly triggers = input<readonly RichTextTrigger[]>([]);
  /** The most suggestions shown. */
  readonly limit = input(6, { transform: (value: unknown) => numberAttribute(value, 6) });
  /** Enter submits (a chat; Shift+Enter is a new line, and a list or code block keeps its Enter). Ctrl or Command with Enter always does. */
  readonly enterSends = input(false, { transform: booleanAttribute });
  /** Without a border and ground, for in a frame of your own. */
  readonly bare = input(false, { transform: booleanAttribute });
  /** Starts one line high and grows, for in a chat. */
  readonly singleLine = input(false, { transform: booleanAttribute });
  /** More Tiptap extensions (a table, an embed), read once. */
  readonly extensions = input<Extensions>([]);

  /** The text changed by hand. */
  readonly onChange = output<RichTextChangeEvent>();
  /** Ctrl or Command with Enter, or Enter with `enterSends`. */
  readonly onSubmit = output<void>();
  /** Files were pasted or dropped: put a picture in with `insertImage`, or attach them. */
  readonly onFiles = output<readonly File[]>();
  /** The field is there, with its Tiptap editor. */
  readonly onReady = output<OxRichText>();

  /** The Tiptap editor, for all its commands; `null` until the field is on the page. */
  readonly editor = signal<Editor | null>(null);
  /** Goes up at each change of text or selection: read it to follow the editor. */
  readonly moves = signal(0);
  /** Goes up when Ctrl or Command with K asks for a link; a toolbar answers. */
  readonly linkAsked = signal(0);

  protected readonly listId = `ox-rich-text-list-${++nextId}`;
  protected readonly active = signal(0);
  protected readonly suggesting = signal<Suggesting | null>(null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly announcement = computed(() => (this.suggesting() ? this.texts().results.replace('{count}', String(this.suggesting()!.options.length)) : ''));
  protected readonly positions: ConnectedPosition[] = [
    { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
    { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 },
  ];
  private readonly field = viewChild.required<ElementRef<HTMLElement>>('field');
  private readonly overlay = viewChild(CdkConnectedOverlay);

  constructor() {
    super();
    afterNextRender(() => this.start());
    inject(DestroyRef).onDestroy(() => {
      this.editor()?.destroy();
      // A `focus()` that comes late finds nothing instead of an editor that is gone.
      this.editor.set(null);
    });
    effect(() => {
      const editor = this.editor();
      const disabled = this.$disabled();
      if (editor && editor.isEditable === disabled) untracked(() => editor.setEditable(!disabled, false));
    });
    // The arrow keys can go past what a long list shows.
    effect(() => {
      const id = this.optionId(this.active());
      if (this.suggesting()) setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'nearest' }));
    });
    // The name, the hint and the highlighted suggestion are attributes ProseMirror writes itself.
    effect(() => {
      const editor = this.editor();
      const attributes = this.attributes();
      this.placeholder();
      if (editor) untracked(() => editor.setOptions({ editorProps: { attributes } }));
    });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  override writeControlValue(value: unknown, setModelValue?: (value: unknown) => void): void {
    const html = typeof value === 'string' ? value : '';
    setModelValue?.(html);
    const editor = this.editor();
    if (editor && html !== this.htmlOf(editor)) editor.commands.setContent(html, { emitUpdate: false });
  }

  /** Gives the field focus, the caret at the end. */
  focus(): void {
    this.editor()?.commands.focus('end');
  }

  /** Puts plain `text` at the caret (an emoji). */
  insert(text: string): void {
    this.editor()?.chain().focus().insertContent({ type: 'text', text }).run();
  }

  /** Puts rich text at the caret (a template, a quote). */
  insertHtml(html: string): void {
    this.editor()?.chain().focus().insertContent(html).run();
  }

  /** Puts a picture at the caret; `src` may be a `data:` address. */
  insertImage(src: string, alt = ''): void {
    this.editor()?.chain().focus().setImage({ src, alt }).run();
  }

  /** Empties the field. */
  clear(): void {
    this.editor()?.commands.clearContent(true);
  }

  protected optionId(index: number): string {
    return `${this.listId}-${index}`;
  }

  protected raise(): void {
    const container = this.overlay()?.overlayRef?.hostElement?.parentElement;
    if (container) container.style.zIndex = OVERLAY_Z_INDEX;
  }

  /** The room under a short text belongs to the text. */
  protected toField(event: MouseEvent): void {
    if (event.target !== this.field().nativeElement || this.$disabled()) return;
    event.preventDefault();
    this.focus();
  }

  protected onFilesIn(event: Event, data: DataTransfer | null): void {
    const files = [...(data?.files ?? [])];
    // A copied table or text can bring a picture of itself: its words win.
    if (!files.length || data?.types.includes('text/html') || this.$disabled()) return;
    event.preventDefault();
    this.onFiles.emit(files);
  }

  private start(): void {
    const editor = new Editor({
      element: this.field().nativeElement,
      extensions: [
        ...richTextExtensions({
          placeholder: () => this.placeholder(),
          enter: (mod) => this.enter(mod),
          link: () => {
            this.linkAsked.update((count) => count + 1);
            return true;
          },
          suggestions: this.triggers().map((trigger) => this.suggestion(trigger)),
        }),
        ...this.extensions(),
      ],
      content: this.modelValue() ?? '',
      editable: !this.$disabled(),
      editorProps: { attributes: this.attributes() },
      onUpdate: ({ editor }) => {
        const value = this.htmlOf(editor);
        this.writeModelValue(value);
        this.onModelChange(value);
        this.onChange.emit({ value, text: editor.getText() });
      },
      onTransaction: () => this.moves.update((count) => count + 1),
      onBlur: () => this.onModelTouched(),
    });
    this.editor.set(editor);
    this.onReady.emit(this);
  }

  private htmlOf(editor: Editor): string {
    return editor.isEmpty ? '' : editor.getHTML();
  }

  private enter(mod: boolean): boolean {
    const editor = this.editor();
    if (this.suggesting() || !editor) return false;
    if (!mod && (!this.enterSends() || editor.isActive('listItem') || editor.isActive('taskItem') || editor.isActive('codeBlock'))) return false;
    this.onSubmit.emit();
    return true;
  }

  private readonly attributes = computed<Record<string, string>>(() => {
    const open = this.suggesting() !== null;
    const own: Record<string, string | undefined> = {
      class: 'ox-rich-text-content',
      role: 'textbox',
      'aria-multiline': 'true',
      'aria-label': this.ariaLabel() ?? (this.ariaLabelledBy() ? undefined : this.placeholder() || undefined),
      'aria-labelledby': this.ariaLabelledBy(),
      'aria-disabled': this.$disabled() ? 'true' : undefined,
      'aria-invalid': this.invalid() ? 'true' : undefined,
      'aria-autocomplete': this.triggers().length ? 'list' : undefined,
      'aria-controls': open ? this.listId : undefined,
      'aria-activedescendant': open ? this.optionId(this.active()) : undefined,
    };
    return Object.fromEntries(Object.entries(own).filter((entry): entry is [string, string] => entry[1] !== undefined));
  });

  private suggestion({ char, asText, run, limit }: RichTextTrigger): Omit<SuggestionOptions, 'editor'> {
    const show = (props: SuggestionProps<RichTextOption>) => {
      const box = props.clientRect?.();
      this.active.set(0);
      this.suggesting.set(
        props.items.length && box
          ? {
              options: props.items,
              grouped: !props.query,
              origin: { x: box.x, y: box.y, width: box.width, height: box.height },
              pick: (option) => {
                if (asText) return void props.editor.chain().focus().insertContentAt(props.range, `${option.value} `).run();
                if (!run) return props.command({ id: option.value, label: option.label });
                const { editor, range } = props;
                editor.chain().focus().deleteRange(range).run();
                if (run(option, editor) === false) editor.chain().focus().insertContent([{ type: 'mention', attrs: { id: option.value, label: option.label, mentionSuggestionChar: char } }, { type: 'text', text: ' ' }]).run();
              },
            }
          : null,
      );
    };
    return {
      char,
      items: ({ query }) => mentionSuggestions({ trigger: char, text: query.toLowerCase(), start: 0 }, this.triggers().find((trigger) => trigger.char === char)?.options ?? [], limit ?? this.limit()),
      render: () => ({
        onStart: show,
        onUpdate: show,
        onExit: () => this.suggesting.set(null),
        onKeyDown: ({ event }) => {
          const now = this.suggesting();
          if (!now) return false;
          const count = now.options.length;
          if (event.key === 'ArrowDown') this.active.update((i) => (i + 1) % count);
          else if (event.key === 'ArrowUp') this.active.update((i) => (i + count - 1) % count);
          else if ((event.key === 'Enter' && !event.isComposing) || event.key === 'Tab') now.pick(now.options[this.active()]);
          else if (event.key === 'Escape') {
            event.stopPropagation();
            this.suggesting.set(null);
          } else return false;
          return true;
        },
      }),
    };
  }

  private readTexts(): typeof DEFAULT_TEXTS {
    const aria = (this.config.translation as { aria?: Record<string, string | undefined> }).aria ?? {};
    return { suggestions: aria[RICH_TEXT_TRANSLATION_KEYS.suggestions] ?? DEFAULT_TEXTS.suggestions, results: aria[RICH_TEXT_TRANSLATION_KEYS.results] ?? DEFAULT_TEXTS.results };
  }
}
