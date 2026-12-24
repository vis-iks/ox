import { ChangeDetectionStrategy, Component, ElementRef, ViewEncapsulation, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Menu } from '@openng/optimus-ui/menu';
import { Popover } from '@openng/optimus-ui/popover';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import type { ChainedCommands, Editor } from '@tiptap/core';
import { map } from 'rxjs';
import { OxRichText } from './rich-text';
import { RICH_TEXT_TOOLS, type RichTextTool, linkAddress } from './rich-text-model';
import { RichTextStyle } from './rich-text-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface RichTextToolbarPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  tool?: Record<string, unknown>;
  separator?: Record<string, unknown>;
  link?: Record<string, unknown>;
}

type Command = Exclude<RichTextTool, '|' | 'style' | 'link'>;
interface Tool {
  /** An outline on a grid of 24 by 24. */
  readonly path: string;
  readonly keys?: string;
  /** The mark or block it shows as on. */
  readonly on?: string;
  run?(chain: ChainedCommands): ChainedCommands;
}

const TOOLS: Readonly<Record<Command | 'link', Tool>> = {
  bold: { path: 'M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z', keys: 'Mod+B', on: 'bold', run: (chain) => chain.toggleBold() },
  italic: { path: 'M11 5h6M7 19h6M14 5l-4 14', keys: 'Mod+I', on: 'italic', run: (chain) => chain.toggleItalic() },
  underline: { path: 'M7 4v7a5 5 0 0 0 10 0V4M5 20h14', keys: 'Mod+U', on: 'underline', run: (chain) => chain.toggleUnderline() },
  strike: { path: 'M4 12h16M16 7.5C15.5 6 14 5 12 5c-2.2 0-4 1.2-4 3 0 1 .5 1.8 1.5 2.4M8 16c.4 1.8 2 3 4.2 3 2.3 0 4-1.2 4-3 0-.6-.1-1.1-.4-1.5', keys: 'Mod+Shift+S', on: 'strike', run: (chain) => chain.toggleStrike() },
  code: { path: 'M9 7l-5 5 5 5M15 7l5 5-5 5', keys: 'Mod+E', on: 'code', run: (chain) => chain.toggleCode() },
  link: { path: 'M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1.4 1.4M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1.4-1.4', keys: 'Mod+K', on: 'link' },
  bulletList: { path: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01', keys: 'Mod+Shift+8', on: 'bulletList', run: (chain) => chain.toggleBulletList() },
  orderedList: { path: 'M10 6h10M10 12h10M10 18h10M4 4.8L5.5 4v5M4 14.3c.2-1.7 3-1.7 3 0 0 1.2-3 2-3 3.7h3', keys: 'Mod+Shift+7', on: 'orderedList', run: (chain) => chain.toggleOrderedList() },
  taskList: { path: 'M12 6h8M12 12h8M12 18h8M4 6l1.5 1.5L8.5 4.5M4 17.5L5.5 19l3-3', keys: 'Mod+Shift+9', on: 'taskList', run: (chain) => chain.toggleTaskList() },
  blockquote: { path: 'M5 5v14M10 7h10M10 12h10M10 17h6', keys: 'Mod+Shift+B', on: 'blockquote', run: (chain) => chain.toggleBlockquote() },
  codeBlock: { path: 'M4 5h16v14H4zM10 9.5L7.5 12l2.5 2.5M14 9.5l2.5 2.5-2.5 2.5', keys: 'Mod+Alt+C', on: 'codeBlock', run: (chain) => chain.toggleCodeBlock() },
  rule: { path: 'M4 12h16', run: (chain) => chain.setHorizontalRule() },
  clear: { path: 'M6 5h12M12 5L9 19M15 15l5 5M20 15l-5 5', run: (chain) => chain.unsetAllMarks().clearNodes() },
  undo: { path: 'M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10h-4', keys: 'Mod+Z', run: (chain) => chain.undo() },
  redo: { path: 'M16 5l4 4-4 4M20 9H10a5 5 0 0 0 0 10h4', keys: 'Mod+Shift+Z', run: (chain) => chain.redo() },
};

const DEFAULT_TEXTS = {
  toolbar: 'Formatting',
  style: 'Text style',
  paragraph: 'Normal text',
  heading1: 'Heading 1',
  heading2: 'Heading 2',
  heading3: 'Heading 3',
  bold: 'Bold',
  italic: 'Italic',
  underline: 'Underline',
  strike: 'Strikethrough',
  code: 'Code',
  link: 'Link',
  bulletList: 'Bulleted list',
  orderedList: 'Numbered list',
  taskList: 'Tasks',
  blockquote: 'Quote',
  codeBlock: 'Code block',
  rule: 'Line',
  clear: 'Clear formatting',
  undo: 'Undo',
  redo: 'Redo',
  address: 'Address of the link',
  apply: 'Apply',
  remove: 'Remove',
};
type TextKey = keyof typeof DEFAULT_TEXTS;

/** The names of the tools and what is in the link and style menus, as keys of Optimus's `translation.aria`: `oxRichText` and the name (`oxRichTextBold`). */
export const RICH_TEXT_TOOLBAR_TRANSLATION_KEYS = Object.fromEntries(Object.keys(DEFAULT_TEXTS).map((key) => [key, `oxRichText${key[0].toUpperCase()}${key.slice(1)}`])) as Readonly<Record<TextKey, string>>;

const APPLE = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent);
const shown = (keys: string) => (APPLE ? keys.replace('Mod', '⌘').replace('Shift', '⇧').replace('Alt', '⌥').replaceAll('+', '') : keys.replace('Mod', 'Ctrl'));

/**
 * The buttons of `ox-rich-text`: put it inside the field, or anywhere else with `for`. `tools` says which
 * buttons, and `|` puts a line between two groups. One Tab stop, the arrow keys go through it.
 *
 * ```html
 * <ox-rich-text-toolbar [for]="field" [tools]="['bold', 'italic', '|', 'link']" />
 * ```
 */
@Component({
  selector: 'ox-rich-text-toolbar',
  imports: [Bind, Button, InputText, Menu, Popover, Tooltip],
  template: `
    @for (tool of tools(); track $index) {
      @if (tool === '|') {
        <span [class]="cx('separator')" [pBind]="ptm('separator')" aria-hidden="true"></span>
      } @else if (tool === 'style') {
        <button type="button" [class]="cx('tool', { wide: true })" [pBind]="ptm('tool')" [tabindex]="$index === stop() ? 0 : -1" [disabled]="disabled()" aria-haspopup="menu" [attr.aria-label]="texts().style + ': ' + styleName()" (mousedown)="$event.preventDefault()" (focus)="stop.set($index)" (click)="styles.toggle($event)">{{ styleName() }}<i class="pi pi-chevron-down" aria-hidden="true"></i></button>
        <p-menu #styles [popup]="true" [model]="styleItems()" appendTo="body" />
      } @else {
        <button
          type="button"
          [class]="cx('tool', { active: on().has(tool) })"
          [pBind]="ptm('tool')"
          [attr.data-tool]="tool"
          [tabindex]="$index === stop() ? 0 : -1"
          [disabled]="disabled() || (tool === 'undo' && !can().undo) || (tool === 'redo' && !can().redo)"
          [attr.aria-label]="texts()[tool]"
          [attr.aria-pressed]="icons[tool].on ? on().has(tool) : null"
          [attr.aria-haspopup]="tool === 'link' ? 'dialog' : null"
          [pTooltip]="tipOf(tool)"
          tooltipPosition="top"
          (mousedown)="$event.preventDefault()"
          (focus)="stop.set($index)"
          (click)="tool === 'link' ? openLink() : run(tool)"
        ><svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="icons[tool].path" /></svg></button>
      }
    }
    <ng-content />
    <p-popover #panel appendTo="body" [ariaLabel]="texts().link" (onHide)="editor()?.commands?.focus()">
      <form [class]="cx('link')" [pBind]="ptm('link')" (submit)="$event.preventDefault(); setLink(address.value)">
        <input #address pInputText pSize="small" type="text" inputmode="url" placeholder="https://" [attr.aria-label]="texts().address" [value]="href()" [attr.aria-invalid]="refused() ? 'true' : null" [class.p-invalid]="refused()" (input)="refused.set(false)" />
        <p-button type="submit" size="small" [label]="texts().apply" />
        @if (href()) {
          <p-button size="small" severity="secondary" [text]="true" icon="pi pi-trash" [ariaLabel]="texts().remove" (onClick)="setLink('')" />
        }
      </form>
    </p-popover>
  `,
  providers: [RichTextStyle, { provide: PARENT_INSTANCE, useExisting: OxRichTextToolbar }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('toolbar')", role: 'toolbar', '[attr.aria-label]': 'texts().toolbar', '(keydown)': 'onKey($event)' },
  hostDirectives: [Bind],
})
export class OxRichTextToolbar extends BaseComponent<RichTextToolbarPassThrough> {
  componentName = 'OxRichTextToolbar';
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(RichTextStyle);

  /** The field it works on; by default the one it is in. */
  readonly for = input<OxRichText | null>(null);
  /** Which buttons, in their order; `RICH_TEXT_CHAT_TOOLS` is a short set. */
  readonly tools = input<readonly RichTextTool[]>(RICH_TEXT_TOOLS);

  protected readonly icons = TOOLS;
  /** Which button Tab reaches. */
  protected readonly stop = signal(0);
  protected readonly refused = signal(false);
  protected readonly href = signal('');
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  private readonly around = inject(OxRichText, { optional: true });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly panel = viewChild.required<Popover>('panel');
  private readonly address = viewChild<ElementRef<HTMLInputElement>>('address');
  private readonly field = computed(() => this.for() ?? this.around);
  protected readonly editor = computed(() => this.field()?.editor() ?? null);
  protected readonly disabled = computed(() => !this.editor() || this.field()!.$disabled());
  protected readonly on = computed(() => this.ask((editor) => new Set(Object.entries(TOOLS).filter(([, tool]) => tool.on && editor.isActive(tool.on)).map(([name]) => name)), new Set<string>()));
  protected readonly can = computed(() => this.ask((editor) => ({ undo: editor.can().undo(), redo: editor.can().redo() }), { undo: false, redo: false }));
  private readonly level = computed(() => this.ask((editor) => [1, 2, 3].find((level) => editor.isActive('heading', { level })) ?? 0, 0));
  protected readonly styleName = computed(() => this.nameOf(this.level()));
  protected readonly styleItems = computed(() =>
    [0, 1, 2, 3].map((level) => ({
      label: this.nameOf(level),
      command: () => {
        const chain = this.editor()?.chain().focus();
        (level ? chain?.setHeading({ level: level as 1 | 2 | 3 }) : chain?.setParagraph())?.run();
      },
    })),
  );

  constructor() {
    super();
    let asked = 0;
    effect(() => {
      const count = this.field()?.linkAsked() ?? 0;
      if (count > asked) untracked(() => this.openLink());
      asked = count;
    });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected tipOf(tool: Command | 'link'): string {
    const keys = TOOLS[tool].keys;
    return keys ? `${this.texts()[tool]} (${shown(keys)})` : this.texts()[tool];
  }

  protected run(tool: Command): void {
    const chain = this.editor()?.chain().focus();
    if (chain) TOOLS[tool].run?.(chain).run();
  }

  protected openLink(): void {
    const target = this.host.querySelector<HTMLElement>('[data-tool="link"]') ?? this.host;
    this.href.set((this.editor()?.getAttributes('link')['href'] as string | undefined) ?? '');
    this.refused.set(false);
    this.panel().show(null, target);
    setTimeout(() => this.address()?.nativeElement.select(), 50);
  }

  protected setLink(typed: string): void {
    const editor = this.editor();
    if (!editor) return;
    const href = linkAddress(typed);
    if (typed.trim() && !href) return this.refused.set(true);
    const chain = editor.chain().focus().extendMarkRange('link');
    if (!href) chain.unsetLink().run();
    // Without a selection the address itself becomes the text.
    else if (editor.state.selection.empty && !editor.isActive('link')) chain.insertContent({ type: 'text', text: typed.trim(), marks: [{ type: 'link', attrs: { href } }] }).run();
    else chain.setLink({ href }).run();
    this.panel().hide();
  }

  protected onKey(event: KeyboardEvent): void {
    const step = { ArrowRight: 1, ArrowLeft: -1, Home: -Infinity, End: Infinity }[event.key];
    const buttons = [...this.host.querySelectorAll<HTMLButtonElement>(':scope > .ox-rich-text-tool:not(:disabled)')];
    const at = buttons.indexOf(event.target as HTMLButtonElement);
    if (step === undefined || at === -1) return;
    event.preventDefault();
    const next = Number.isFinite(step) ? (at + step + buttons.length) % buttons.length : step < 0 ? 0 : buttons.length - 1;
    buttons[next].focus();
  }

  private ask<T>(read: (editor: Editor) => T, none: T): T {
    const editor = this.editor();
    this.field()?.moves();
    return editor && !editor.isDestroyed ? read(editor) : none;
  }

  private nameOf(level: number): string {
    const texts = this.texts();
    return [texts.paragraph, texts.heading1, texts.heading2, texts.heading3][level];
  }

  private readTexts(): typeof DEFAULT_TEXTS {
    const aria = (this.config.translation as { aria?: Record<string, string | undefined> }).aria ?? {};
    return Object.fromEntries((Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => [key, aria[RICH_TEXT_TOOLBAR_TRANSLATION_KEYS[key]] ?? DEFAULT_TEXTS[key]])) as typeof DEFAULT_TEXTS;
  }
}
