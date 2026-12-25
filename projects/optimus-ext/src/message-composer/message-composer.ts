import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { OxMention, type OxMentionOption } from 'optimus-ext/mention';
import { map } from 'rxjs';
import {
  type OxComposerEdit,
  type OxComposerFile,
  type OxComposerRefusal,
  type OxComposerReply,
  type OxComposerSubmit,
  canSendMessage,
  composerFileIcon,
  insertAtSelection,
  prefixLines,
  wrapSelection,
} from './message-composer-model';
import { MessageComposerStyle } from './message-composer-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MessageComposerPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  reply?: Record<string, unknown>;
  replyIcon?: Record<string, unknown>;
  replyText?: Record<string, unknown>;
  replyAuthor?: Record<string, unknown>;
  replyQuote?: Record<string, unknown>;
  files?: Record<string, unknown>;
  file?: Record<string, unknown>;
  filePreview?: Record<string, unknown>;
  fileIcon?: Record<string, unknown>;
  fileName?: Record<string, unknown>;
  tools?: Record<string, unknown>;
  bar?: Record<string, unknown>;
  slot?: Record<string, unknown>;
  field?: Record<string, unknown>;
  button?: Record<string, unknown>;
  send?: Record<string, unknown>;
  drop?: Record<string, unknown>;
}

/**
 * The texts it shows. Top-level keys of Optimus's `translation`, the words on screen: `placeholder`,
 * `photo`, `file` (the attach menu), `replyTo` (`{name}`) and `drop`. Keys of `translation.aria`, the
 * spoken names: `label` (the field), `attach`, `send`, `cancelReply`, `remove` (`{name}`) and `pending` (the files' list).
 */
export const MESSAGE_COMPOSER_TRANSLATION_KEYS = {
  placeholder: 'oxMessageComposerPlaceholder',
  photo: 'oxMessageComposerPhoto',
  file: 'oxMessageComposerFile',
  replyTo: 'oxMessageComposerReplyTo',
  drop: 'oxMessageComposerDrop',
  label: 'oxMessageComposerLabel',
  attach: 'oxMessageComposerAttach',
  send: 'oxMessageComposerSend',
  cancelReply: 'oxMessageComposerCancelReply',
  remove: 'oxMessageComposerRemove',
  pending: 'oxMessageComposerPending',
} as const;
type TextKey = keyof typeof MESSAGE_COMPOSER_TRANSLATION_KEYS;
const SPOKEN: readonly TextKey[] = ['label', 'attach', 'send', 'cancelReply', 'remove', 'pending'];
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  placeholder: 'Write a message',
  photo: 'Photo',
  file: 'File',
  replyTo: 'Replying to {name}',
  drop: 'Drop files to attach',
  label: 'Message',
  attach: 'Attach',
  send: 'Send',
  cancelReply: 'Cancel reply',
  remove: 'Remove {name}',
  pending: 'Attached files',
};

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/** What the composer lets a slot do to the text at the cursor. */
export interface OxComposerEditor {
  /** The text now. */
  readonly value: string;
  readonly disabled: boolean;
  /** Puts `text` in place of the selection and the caret after it (an emoji, a link). */
  insert(text: string): void;
  /** Wraps the selection in `before` and `after` (`**` for bold); with nothing selected the pair goes in and the caret between; wrapped text is unwrapped. */
  wrap(before: string, after?: string): void;
  /** Puts `prefix` (`- `, `> `) before each selected line, or takes it away. */
  prefixLines(prefix: string): void;
  /** Gives the field focus. */
  focus(): void;
}

/** What the slots get. */
export interface ComposerSlotContext {
  readonly $implicit: OxComposerEditor;
}

/** Draws a row above the field, for a formatting toolbar. The row shows only with this slot. */
@Directive({ selector: 'ng-template[oxComposerTools]' })
export class OxComposerTools {
  readonly template = inject<TemplateRef<ComposerSlotContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxComposerTools, context: unknown): context is ComposerSlotContext {
    void context;
    return true;
  }
}

/** Draws buttons at the start of the bar, after the attach button (a toggle for the formatting row). */
@Directive({ selector: 'ng-template[oxComposerStart]' })
export class OxComposerStart {
  readonly template = inject<TemplateRef<ComposerSlotContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxComposerStart, context: unknown): context is ComposerSlotContext {
    void context;
    return true;
  }
}

/** Draws buttons at the end of the bar, before Send (an emoji picker). */
@Directive({ selector: 'ng-template[oxComposerEnd]' })
export class OxComposerEnd {
  readonly template = inject<TemplateRef<ComposerSlotContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxComposerEnd, context: unknown): context is ComposerSlotContext {
    void context;
    return true;
  }
}

/** The editor of a field of your own, registered with the composer so the slots and `focus()` work on it. Every method is optional. */
export interface OxComposerFieldEditor {
  /** Puts `text` at the cursor. */
  insert?(text: string): void;
  /** Wraps the selection (see `OxComposerEditor.wrap`). */
  wrap?(before: string, after?: string): void;
  /** Prefixes the selected lines (see `OxComposerEditor.prefixLines`). */
  prefixLines?(prefix: string): void;
  /** Gives the field focus. */
  focus?(): void;
  /** Empties the field after a send. */
  clear?(): void;
}

/** What a field template gets: all a field needs, and a way to hand the composer its own editor. */
export interface OxComposerFieldApi {
  /** The text now. */
  readonly value: string;
  /** Tells the composer the text changed (it reports typing and keeps `value`). */
  setValue(text: string): void;
  /** Sends, as Enter does; call it from the field's own send key. */
  send(): void;
  readonly disabled: boolean;
  /** The hint of the empty field, already resolved. */
  readonly placeholder: string;
  /** The field's accessible name. */
  readonly label: string;
  readonly people: readonly OxMentionOption[];
  readonly enterSends: boolean;
  readonly maxRows: number;
  /** Registers the field's editor; returns a function that takes it back (call it when the field is destroyed). */
  register(editor: OxComposerFieldEditor): () => void;
}

/** What the field template gets. */
export interface ComposerFieldContext {
  readonly $implicit: OxComposerFieldApi;
}

/** Draws the field in place of the plain text area (a rich-text editor). Paste, drop, files, the reply banner and sending stay the composer's. */
@Directive({ selector: 'ng-template[oxComposerField]' })
export class OxComposerField {
  readonly template = inject<TemplateRef<ComposerFieldContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxComposerField, context: unknown): context is ComposerFieldContext {
    void context;
    return true;
  }
}

const MESSAGE_COMPOSER_INSTANCE = new InjectionToken<OxMessageComposer>('MESSAGE_COMPOSER_INSTANCE');

/**
 * A field for writing a message: it grows to `maxRows` lines, Enter sends (Shift+Enter is a new line)
 * or, with `enterSends` off, Ctrl or Command with Enter; files are attached by the button, a paste or
 * a drop, each with a preview (a picture shows a thumbnail) and a remove button, refused above
 * `maxFileBytes`; a reply banner shows the message answered (Escape cancels it); `@` completes
 * `people`. The text is a two-way `value`, so a page can keep a draft per conversation. Sending is
 * local: `onSend` carries the text and the `File`s and the caller uploads them. Formatting buttons and
 * an emoji picker are slots, given what they need to edit the text at the cursor.
 *
 * ```html
 * <ox-message-composer [(value)]="draft" [people]="people" (onSend)="send($event)" />
 * ```
 */
@Component({
  selector: 'ox-message-composer',
  imports: [Bind, ButtonModule, FormsModule, Menu, NgTemplateOutlet, OxMention, Tooltip],
  template: `
    @if (replyTo(); as quote) {
      <div [class]="cx('reply')" [pBind]="ptm('reply')">
        <i [class]="cx('replyIcon') + ' pi pi-reply'" [pBind]="ptm('replyIcon')" aria-hidden="true"></i>
        <span [class]="cx('replyText')" [pBind]="ptm('replyText')">
          <span [class]="cx('replyAuthor')" [pBind]="ptm('replyAuthor')">{{ fill('replyTo', { name: quote.author }) }}</span>
          <span [class]="cx('replyQuote')" [pBind]="ptm('replyQuote')">{{ quote.text }}</span>
        </span>
        <p-button type="button" icon="pi pi-times" severity="secondary" [text]="true" [rounded]="true" size="small" [ariaLabel]="texts().cancelReply" (onClick)="onCancelReply.emit()" />
      </div>
    }
    @if (files().length) {
      <ul [class]="cx('files')" [pBind]="ptm('files')" [attr.aria-label]="texts().pending">
        @for (entry of files(); track entry.key) {
          <li [class]="cx('file')" [pBind]="ptm('file')">
            @if (entry.preview) {
              <img [class]="cx('filePreview')" [pBind]="ptm('filePreview')" [src]="entry.preview" alt="" />
            } @else {
              <i [class]="cx('fileIcon') + ' ' + iconOf(entry.file)" [pBind]="ptm('fileIcon')" aria-hidden="true"></i>
            }
            <span [class]="cx('fileName')" [pBind]="ptm('fileName')">{{ entry.file.name }}</span>
            <p-button type="button" icon="pi pi-times" severity="secondary" [text]="true" [rounded]="true" size="small" [ariaLabel]="fill('remove', { name: entry.file.name })" (onClick)="removeFile(entry.key)" />
          </li>
        }
      </ul>
    }
    @if (tools(); as own) {
      <div [class]="cx('tools')" [pBind]="ptm('tools')"><ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: editor }" /></div>
    }
    <form [class]="cx('bar')" [pBind]="ptm('bar')" (submit)="$event.preventDefault(); submit()">
      @if (attachments()) {
        <p-button type="button" icon="pi pi-plus" severity="secondary" [text]="true" [rounded]="true" size="small" [styleClass]="cx('button')" [pt]="attachPt()" [disabled]="disabled()" [ariaLabel]="texts().attach" [pTooltip]="texts().attach" (onClick)="attach.toggle($event)" />
        <p-menu #attach [model]="attachItems()" [popup]="true" appendTo="body" />
      }
      @if (start(); as own) {
        <div [class]="cx('slot')" [pBind]="ptm('slot')"><ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: editor }" /></div>
      }
      <div [class]="cx('field')" [pBind]="ptm('field')">
        @if (ownField(); as own) {
          <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: fieldApi }" />
        } @else {
          <ox-mention
            [autoResize]="true"
            [rows]="1"
            [maxRows]="maxRows()"
            [enterSends]="enterSends()"
            [triggers]="triggers()"
            [placeholder]="placeholder() || texts().placeholder"
            [ariaLabel]="texts().label"
            [disabled]="disabled()"
            [ngModel]="value()"
            [ngModelOptions]="{ standalone: true }"
            (ngModelChange)="onText($event)"
            (onSubmit)="submit()"
          />
        }
      </div>
      @if (end(); as own) {
        <div [class]="cx('slot')" [pBind]="ptm('slot')"><ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: editor }" /></div>
      }
      <p-button type="submit" icon="pi pi-send" [rounded]="true" [styleClass]="cx('send')" [pt]="{ root: ptm('send') }" [disabled]="!canSend()" [ariaLabel]="texts().send" [pTooltip]="texts().send" />
      <input #picker type="file" multiple hidden tabindex="-1" aria-hidden="true" (change)="onPicked($event)" />
    </form>
    @if (dragging()) {
      <div [class]="cx('drop')" [pBind]="ptm('drop')" aria-hidden="true"><i class="pi pi-upload"></i>{{ texts().drop }}</div>
    }
  `,
  providers: [MessageComposerStyle, { provide: MESSAGE_COMPOSER_INSTANCE, useExisting: OxMessageComposer }, { provide: PARENT_INSTANCE, useExisting: OxMessageComposer }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': "cx('root')",
    '(paste)': 'onPaste($event)',
    '(keydown)': 'onKey($event)',
    '(dragover)': 'onDragOver($event)',
    '(dragleave)': 'onDragLeave($event)',
    '(drop)': 'onDrop($event)',
  },
  hostDirectives: [Bind],
})
export class OxMessageComposer extends BaseComponent<MessageComposerPassThrough> {
  componentName = 'OxMessageComposer';
  $pcOxMessageComposer: OxMessageComposer | undefined = inject(MESSAGE_COMPOSER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MessageComposerStyle);

  /** The unsent text, two-way. */
  readonly value = model('');
  /** Takes the field, the buttons and drops away. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Greyed hint of the empty field (already translated); by default `translation.oxMessageComposerPlaceholder`. */
  readonly placeholder = input('');
  /** Who `@` completes. `value` is what is inserted after the `@`, `label` the name. */
  readonly people = input<readonly OxMentionOption[]>([]);
  /** The message being answered: shows the banner. Escape in the field cancels it. */
  readonly replyTo = input<OxComposerReply | null>(null);
  /** Enter sends (Shift+Enter is a new line); off, Ctrl or Command with Enter sends. */
  readonly enterSends = input(true, { transform: booleanAttribute });
  /** Offers attaching files, by the button, a paste or a drop. */
  readonly attachments = input(true, { transform: booleanAttribute });
  /** Files larger than this many bytes are refused (`onRefuse`). */
  readonly maxFileBytes = input(10 * 1024 * 1024, { transform: (value: unknown) => numberAttribute(value, 10 * 1024 * 1024) });
  /** The most lines the field grows to before it scrolls. */
  readonly maxRows = input(8, { transform: (value: unknown) => numberAttribute(value, 8) });
  /** `oxComposerField` as an input, for a wrapper that passes its own field on. */
  readonly fieldTemplate = input<TemplateRef<ComposerFieldContext> | null>(null);
  /** `oxComposerTools` as an input, for a wrapper that passes its own content on. */
  readonly toolsTemplate = input<TemplateRef<ComposerSlotContext> | null>(null);
  /** `oxComposerStart` as an input. */
  readonly startTemplate = input<TemplateRef<ComposerSlotContext> | null>(null);
  /** `oxComposerEnd` as an input. */
  readonly endTemplate = input<TemplateRef<ComposerSlotContext> | null>(null);

  /** Send was pressed, or its key. The text and files are cleared after it; keep them from the event. */
  readonly onSend = output<OxComposerSubmit>();
  /** Cancel on the reply banner, or Escape in the field. */
  readonly onCancelReply = output<void>();
  /** The viewer is typing: each change that leaves text in the field. */
  readonly onTyping = output<void>();
  /** A file was not taken, and why. */
  readonly onRefuse = output<OxComposerRefusal>();

  private readonly fieldSlot = contentChild(OxComposerField);
  protected readonly ownField = computed(() => this.fieldTemplate() ?? this.fieldSlot()?.template ?? null);
  private readonly toolsSlot = contentChild(OxComposerTools);
  private readonly startSlot = contentChild(OxComposerStart);
  private readonly endSlot = contentChild(OxComposerEnd);
  protected readonly tools = computed(() => this.toolsTemplate() ?? this.toolsSlot()?.template ?? null);
  protected readonly start = computed(() => this.startTemplate() ?? this.startSlot()?.template ?? null);
  protected readonly end = computed(() => this.endTemplate() ?? this.endSlot()?.template ?? null);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly picker = viewChild.required<ElementRef<HTMLInputElement>>('picker');
  private readonly mention = viewChild(OxMention);
  private readonly nextKey = signal(0);
  private readonly registered = signal<OxComposerFieldEditor | null>(null);

  protected readonly files = signal<readonly OxComposerFile[]>([]);
  protected readonly dragging = signal(false);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly triggers = computed(() => [{ char: '@', options: this.people() }]);
  protected readonly canSend = computed(() => canSendMessage(this.value(), this.files().length, this.disabled()));
  protected readonly attachItems = computed(() => [
    { label: this.texts().photo, icon: 'pi pi-image', command: () => this.pick('image/*') },
    { label: this.texts().file, icon: 'pi pi-paperclip', command: () => this.pick('') },
  ]);

  /** What the slots use to edit the text. One object, so a slot may keep it. */
  protected readonly editor: OxComposerEditor = this.makeEditor();
  /** What a field template gets. */
  protected readonly fieldApi: OxComposerFieldApi = this.makeFieldApi();

  constructor() {
    super();
    inject(DestroyRef).onDestroy(() => this.clearFiles());
  }

  /** Gives the field focus, the caret at the end. */
  focus(): void {
    const registered = this.registered();
    if (registered) registered.focus?.();
    else this.mention()?.focus();
  }

  protected fill(key: TextKey, params: Readonly<Record<string, string | number>>): string {
    return fill(this.texts()[key], params);
  }

  protected iconOf(file: File): string {
    return composerFileIcon(file);
  }

  protected onText(text: string | null): void {
    const value = text ?? '';
    this.value.set(value);
    if (value.trim()) this.onTyping.emit();
  }

  protected submit(): void {
    if (!this.canSend()) return;
    this.onSend.emit({ text: this.value().trim(), files: this.files().map((entry) => entry.file), replyTo: this.replyTo()?.id ?? null });
    this.value.set('');
    this.registered()?.clear?.();
    this.clearFiles();
  }

  /** Escape in the text: cancel the reply, else leave the field. An open `@` list takes its own Escape first. */
  protected onKey(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;
    if (event.key !== 'Escape' || !(target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
    if (this.replyTo()) {
      event.preventDefault();
      this.onCancelReply.emit();
    } else {
      target.blur();
    }
  }

  protected onPaste(event: ClipboardEvent): void {
    const files = [...(event.clipboardData?.files ?? [])];
    if (!files.length || !this.attachments() || this.disabled()) return;
    event.preventDefault();
    this.add(files);
  }

  protected onDragOver(event: DragEvent): void {
    if (!this.attachments() || this.disabled() || !event.dataTransfer?.types.includes('Files')) return;
    event.preventDefault();
    this.dragging.set(true);
  }

  protected onDragLeave(event: DragEvent): void {
    if (!this.host.nativeElement.contains(event.relatedTarget as Node | null)) this.dragging.set(false);
  }

  protected onDrop(event: DragEvent): void {
    this.dragging.set(false);
    const files = [...(event.dataTransfer?.files ?? [])];
    if (!files.length || !this.attachments() || this.disabled()) return;
    event.preventDefault();
    this.add(files);
  }

  protected onPicked(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.add([...(input.files ?? [])]);
    input.value = '';
  }

  protected removeFile(key: number): void {
    const gone = this.files().find((entry) => entry.key === key);
    if (gone?.preview) URL.revokeObjectURL(gone.preview);
    this.files.update((files) => files.filter((entry) => entry.key !== key));
  }

  protected attachPt(): Record<string, unknown> {
    return { root: { ...(this.ptm('button') as Record<string, unknown> | undefined), 'aria-haspopup': 'menu' } };
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private makeFieldApi(): OxComposerFieldApi {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const self = this;
    return {
      get value() {
        return self.value();
      },
      get disabled() {
        return self.disabled();
      },
      get placeholder() {
        return self.placeholder() || self.texts().placeholder;
      },
      get label() {
        return self.texts().label;
      },
      get people() {
        return self.people();
      },
      get enterSends() {
        return self.enterSends();
      },
      get maxRows() {
        return self.maxRows();
      },
      setValue: (text) => this.onText(text),
      send: () => this.submit(),
      register: (editor) => {
        this.registered.set(editor);
        return () => {
          if (this.registered() === editor) this.registered.set(null);
        };
      },
    };
  }

  private makeEditor(): OxComposerEditor {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const self = this;
    return {
      get value() {
        return self.value();
      },
      get disabled() {
        return self.disabled();
      },
      insert: (text) => (this.registered() ? this.registered()?.insert?.(text) : this.edit((value, start, end) => insertAtSelection(value, start, end, text))),
      wrap: (before, after) => (this.registered() ? this.registered()?.wrap?.(before, after) : this.edit((value, start, end) => wrapSelection(value, start, end, before, after))),
      prefixLines: (prefix) => (this.registered() ? this.registered()?.prefixLines?.(prefix) : this.edit((value, start, end) => prefixLines(value, start, end, prefix))),
      focus: () => this.focus(),
    };
  }

  private pick(accept: string): void {
    const picker = this.picker().nativeElement;
    picker.accept = accept;
    picker.click();
  }

  private add(files: readonly File[]): void {
    for (const file of files) {
      if (file.size > this.maxFileBytes()) {
        this.onRefuse.emit({ reason: 'tooLarge', name: file.name });
        continue;
      }
      const key = this.next();
      this.files.update((list) => [...list, { key, file, preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : null }]);
    }
    this.focus();
  }

  private clearFiles(): void {
    for (const entry of this.files()) if (entry.preview) URL.revokeObjectURL(entry.preview);
    this.files.set([]);
  }

  /** Applies an edit to the text area's selection, then puts the selection where the edit says. */
  private edit(change: (value: string, start: number, end: number) => OxComposerEdit): void {
    if (this.disabled()) return;
    const area = this.host.nativeElement.querySelector<HTMLTextAreaElement>('textarea');
    const value = area?.value ?? this.value();
    const result = change(value, area?.selectionStart ?? value.length, area?.selectionEnd ?? value.length);
    this.onText(result.value);
    // Once the text area has the new text.
    setTimeout(() => {
      area?.focus();
      area?.setSelectionRange(result.start, result.end);
    });
  }

  private readTexts(): Readonly<Record<TextKey, string>> {
    const top = (this.config.translation ?? {}) as Readonly<Record<string, unknown>>;
    const aria = (top['aria'] ?? {}) as Readonly<Record<string, unknown>>;
    return Object.fromEntries(
      (Object.keys(MESSAGE_COMPOSER_TRANSLATION_KEYS) as TextKey[]).map((name) => {
        const value = (SPOKEN.includes(name) ? aria : top)[MESSAGE_COMPOSER_TRANSLATION_KEYS[name]];
        return [name, typeof value === 'string' ? value : DEFAULT_TEXTS[name]];
      }),
    ) as Record<TextKey, string>;
  }

  private next(): number {
    this.nextKey.update((own) => own + 1);
    return this.nextKey();
  }
}

/** Everything of `ox-message-composer`, for a standalone component's `imports`. */
export const OX_MESSAGE_COMPOSER_IMPORTS = [OxMessageComposer, OxComposerField, OxComposerTools, OxComposerStart, OxComposerEnd] as const;
