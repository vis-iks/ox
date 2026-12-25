import { ChangeDetectionStrategy, Component, ElementRef, ViewEncapsulation, afterRenderEffect, booleanAttribute, computed, inject, input, output, signal, untracked } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { checkRichTextTask } from './rich-text-model';
import { RichTextStyle } from './rich-text-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface RichTextViewPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
}

/** Somebody or something named in the text: `{ char: '@', id: 'ada', label: 'Ada Vermeer' }`. */
export interface RichTextMention {
  readonly char: string;
  readonly id: string;
  readonly label: string;
}

/** A mention that was pressed, with its place on the page: a card can open beside it. */
export interface RichTextMentionPress extends RichTextMention {
  readonly element: HTMLElement;
}

/** A task that was ticked, and the text as it is now. */
export interface RichTextTaskEvent {
  /** Which task, from the top. */
  readonly index: number;
  readonly checked: boolean;
  readonly html: string;
}

/** The mentions of `html`, in the order they are written. */
export function richTextMentions(html: string): readonly RichTextMention[] {
  if (typeof DOMParser === 'undefined' || !html.includes('data-type="mention"')) return [];
  const { body } = new DOMParser().parseFromString(html, 'text/html');
  return [...body.querySelectorAll<HTMLElement>('[data-type="mention"]')].map(({ dataset }) => ({ char: dataset['mentionSuggestionChar'] ?? '@', id: dataset['id'] ?? '', label: dataset['label'] ?? dataset['id'] ?? '' }));
}

/** What the editor needs and a reader does not: Angular's sanitizer would take it out as well, with a warning each time. */
function readable(html: string): string {
  if (typeof DOMParser === 'undefined' || !/data-|<input|contenteditable/i.test(html)) return html;
  const { body } = new DOMParser().parseFromString(html, 'text/html');
  body.querySelectorAll('li > label').forEach((label) => label.remove());
  body.querySelectorAll('*').forEach((element) => {
    for (const { name } of [...element.attributes]) if (name.startsWith('data-') || name === 'contenteditable') element.removeAttribute(name);
  });
  return body.innerHTML;
}

/**
 * Shows what was written in `ox-rich-text`, with the same look, without loading Tiptap. Angular cleans the
 * HTML, so text of somebody else is safe to show.
 *
 * ```html
 * <ox-rich-text-view [html]="letter.body" />
 * ```
 *
 * With `mentionLinks` a mention can be pressed, by keyboard as well: `(onMention)` says who or what it is. With
 * `checkable` the tasks can be ticked: `(onTask)` gives the new text to keep.
 */
@Component({
  selector: 'ox-rich-text-view',
  template: '',
  providers: [RichTextStyle, { provide: PARENT_INSTANCE, useExisting: OxRichTextView }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('view')", '[innerHTML]': 'shown()', '(click)': 'press($event)', '(keydown.enter)': 'press($event)', '(keydown.space)': 'press($event)' },
  hostDirectives: [Bind],
})
export class OxRichTextView extends BaseComponent<RichTextViewPassThrough> {
  componentName = 'OxRichTextView';
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(RichTextStyle);

  /** The rich text, as `ox-rich-text` gave it. */
  readonly html = input.required<string>();
  /** Mentions are links: they take the focus, and `onMention` fires. */
  readonly mentionLinks = input(false, { transform: booleanAttribute });
  /** A mention was pressed. Fires only with `mentionLinks`. */
  readonly onMention = output<RichTextMentionPress>();
  /** Tasks can be ticked while reading: `onTask` fires, and you give the new `html`. */
  readonly checkable = input(false, { transform: booleanAttribute });
  /** A task was ticked. Fires only with `checkable`. */
  readonly onTask = output<RichTextTaskEvent>();
  protected readonly shown = computed(() => readable(this.html()));
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** The box that had the focus when its task was ticked: the text is drawn anew after that. */
  private readonly ticked = signal(-1);

  constructor() {
    super();
    afterRenderEffect(() => {
      this.shown();
      if (!this.checkable()) return this.boxes().forEach((box) => box.remove());
      for (const item of this.host.querySelectorAll<HTMLElement>('.ox-rich-text-tasks > li')) {
        if (item.querySelector(':scope > .ox-rich-text-box')) continue;
        const box = document.createElement('span');
        box.className = 'ox-rich-text-box';
        box.tabIndex = 0;
        box.setAttribute('role', 'checkbox');
        box.setAttribute('aria-checked', String(item.classList.contains('ox-rich-text-done')));
        box.setAttribute('aria-label', (item.textContent ?? '').trim());
        item.prepend(box);
      }
      const ticked = untracked(this.ticked);
      if (ticked >= 0) this.boxes()[ticked]?.focus({ preventScroll: true });
      this.ticked.set(-1);
    });
    afterRenderEffect(() => {
      this.shown();
      if (!this.mentionLinks()) return;
      for (const mention of this.mentions()) {
        mention.tabIndex = 0;
        mention.setAttribute('role', 'link');
      }
    });
  }

  protected press(event: Event): void {
    const index = this.boxes().indexOf(event.target as HTMLElement);
    if (index >= 0) return this.tick(index, event);
    // Space presses a box, not a link.
    if (event instanceof KeyboardEvent && event.key === ' ') return;
    if (!this.mentionLinks()) return;
    const element = (event.target as HTMLElement).closest<HTMLElement>('.ox-rich-text-mention');
    const mention = element && richTextMentions(this.html())[this.mentions().indexOf(element)];
    if (mention) this.onMention.emit({ ...mention, element });
  }

  private tick(index: number, event: Event): void {
    event.preventDefault();
    const checked = this.boxes()[index].getAttribute('aria-checked') !== 'true';
    this.ticked.set(index);
    this.onTask.emit({ index, checked, html: checkRichTextTask(this.html(), index, checked) });
  }

  private boxes(): HTMLElement[] {
    return [...this.host.querySelectorAll<HTMLElement>('.ox-rich-text-box')];
  }

  private mentions(): HTMLElement[] {
    return [...this.host.querySelectorAll<HTMLElement>('.ox-rich-text-mention')];
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}
