import { Component, ElementRef, Injector, ViewEncapsulation, afterRenderEffect, booleanAttribute, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { Popover } from '@openng/optimus-ui/popover';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { type LightboxItem, OxLightbox } from 'optimus-ext/lightbox';
import { OxRichTextView, type RichTextMentionPress, type RichTextTaskEvent } from 'optimus-ext/rich-text';
import { Desk } from './desk';
import { type LiveKind, fresh, headings, markOf, pageOf, textsOf } from './html';
import { LIVE, LiveBlock, anchorOf, mounter } from './live-block';
import { Pages } from './pages';
import { PageRef, PersonCard } from './parts';
import { TEXT } from './text-style';
import { today } from './words';

/** A few words of the text that somebody chose; the places count letters. */
export interface Chosen {
  readonly from: number;
  readonly to: number;
  readonly text: string;
  /** Where the words are on the screen. */
  readonly box: DOMRect;
}

/**
 * The text of a page to read. What is only a name in the text comes alive here: links know the title of their page
 * and show what is on it, blocks fill themselves, tasks can be ticked, headings and code can be copied.
 */
@Component({
  selector: 'ox-wiki-text',
  imports: [OxFocusBack, OxLightbox, OxRichTextView, PersonCard, Popover],
  template: `
    <ox-rich-text-view mentionLinks [html]="shown()" [checkable]="checkable()" (onTask)="ticked.emit($event)" (onMention)="name($event)" />
    <p-popover #card appendTo="body" ariaLabel="Who this is">@if (named(); as id) { <ox-wiki-person-card [id]="id" /> }</p-popover>
    <ox-lightbox [items]="pictures()" [(index)]="at" [(open)]="open" [infoOpen]="false" />
  `,
  styles: TEXT,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'ox-wiki-text', '(click)': 'press($event)', '(mouseup)': 'choose()', '(keyup.shift)': 'choose()' },
})
export class PageText {
  private readonly desk = inject(Desk);
  private readonly pages = inject(Pages);
  private readonly mount = mounter(inject(Injector));
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly page = input.required<string>();
  readonly html = input.required<string>();
  readonly checkable = input(false, { transform: booleanAttribute });
  /** The remarks that are still open: their words are marked. */
  readonly remarks = input<readonly string[]>([]);
  readonly active = input<string | null>(null);
  readonly ticked = output<RichTextTaskEvent>();
  readonly remark = output<string>();
  /** Somebody chose words, or let them go. */
  readonly chosen = output<Chosen | null>();

  protected readonly shown = computed(() => fresh(this.html(), (id) => this.pages.titleIfSeen(id)));
  protected readonly named = signal<string | null>(null);
  protected readonly open = signal(false);
  protected readonly at = signal(0);
  protected readonly pictures = computed<readonly LightboxItem[]>(() => [...new DOMParser().parseFromString(this.html(), 'text/html').querySelectorAll('img')].map((own, at) => ({ id: String(at), src: own.src, alt: own.alt, title: own.alt || 'Picture', width: 1600, height: 1000 })));
  private readonly card = viewChild.required<Popover>('card');

  constructor() {
    afterRenderEffect((onCleanup) => {
      const text = this.shown();
      const root = this.root;
      const undo: (() => void)[] = [];
      const swap = (old: Element, now: HTMLElement) => {
        old.replaceWith(now);
        undo.push(() => now.replaceWith(old));
      };
      root.querySelectorAll<HTMLAnchorElement>('a.to-page').forEach((link) => {
        const place = document.createElement('span');
        undo.push(this.mount(PageRef, place, { id: pageOf(link) }));
        swap(link, place);
      });
      root.querySelectorAll<HTMLElement>('.live').forEach((place) => {
        const kind = (Object.keys(LIVE) as LiveKind[]).find((own) => place.classList.contains(own))!;
        undo.push(this.mount(LiveBlock, place, { kind, label: place.title, page: this.page(), html: text }));
        place.removeAttribute('title');
      });
      for (const { element, id } of headings(root)) {
        element.id = anchorOf(this.page(), id);
        const link = Object.assign(document.createElement('button'), { type: 'button', className: 'to-here extra', title: 'Copy a link to this heading', ariaLabel: 'Copy a link to this heading' });
        link.innerHTML = '<i class="pi pi-link"></i>';
        link.dataset['at'] = id;
        element.append(link);
        undo.push(() => link.remove());
      }
      const wrap = (inside: Element, name: string) => {
        const box = Object.assign(document.createElement('div'), { className: name });
        inside.replaceWith(box);
        box.append(inside);
        undo.push(() => box.replaceWith(inside));
        return box;
      };
      root.querySelectorAll('table').forEach((table) => {
        const box = wrap(table, 'scroll');
        // Wider than the screen: the arrow keys have to reach it.
        if (box.scrollWidth > box.clientWidth) Object.assign(box, { tabIndex: 0, role: 'region', ariaLabel: 'Table' });
      });
      root.querySelectorAll('pre').forEach((pre) => wrap(pre, 'code').append(Object.assign(document.createElement('button'), { type: 'button', className: 'take extra', textContent: 'Copy' })));
      root.querySelectorAll('details > div').forEach((inside) => inside.classList.add('inside'));
      root.querySelectorAll<HTMLTimeElement>('.ox-rich-text-tasks > li:not(.ox-rich-text-done) .day').forEach((day) => day.classList.toggle('late', day.dateTime < today()));
      onCleanup(() => undo.reverse().forEach((run) => run()));
    });
    afterRenderEffect(() => {
      this.shown();
      const [open, active] = [this.remarks(), this.active()];
      root(this.host).querySelectorAll('.remark').forEach((span) => {
        span.classList.toggle('here', open.includes(markOf(span)));
        span.classList.toggle('on', markOf(span) === active);
      });
    });
    // From the list of remarks to the words.
    afterRenderEffect(() => {
      const active = this.active();
      if (active) root(this.host).querySelector(`.r-${CSS.escape(active)}`)?.scrollIntoView({ block: 'center' });
    });
  }

  private get root(): HTMLElement {
    return root(this.host);
  }

  protected name({ id, element }: RichTextMentionPress): void {
    this.named.set(id);
    this.card().show(new MouseEvent('click'), element);
  }
  protected press(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    const here = target.closest<HTMLElement>('.to-here');
    if (here) return this.copy(`${location.href.split('#')[0]}#/page/${this.page()}/${here.dataset['at']}`, 'The link is copied.');
    const take = target.closest('.take');
    if (take) return this.copy(take.parentElement!.querySelector('pre')!.textContent!, 'Copied.');
    if (target instanceof HTMLImageElement && this.root.contains(target)) {
      this.at.set([...this.root.querySelectorAll('img')].indexOf(target));
      return this.open.set(true);
    }
    const remark = target.closest('.remark.here');
    if (remark && !target.closest('a') && getSelection()?.isCollapsed) this.remark.emit(markOf(remark));
  }
  private copy(text: string, done: string): void {
    void navigator.clipboard?.writeText(text).catch(() => undefined);
    this.desk.say(done);
  }

  /** After a mouse or Shift with the arrows: which words are chosen. */
  protected choose(): void {
    setTimeout(() => {
      const selection = getSelection();
      const range = selection?.rangeCount && !selection.isCollapsed ? selection.getRangeAt(0) : null;
      if (!range || !this.root.contains(range.commonAncestorContainer) || !range.toString().trim()) return this.chosen.emit(null);
      let [length, from, to] = [0, -1, -1];
      for (const text of textsOf(this.root)) {
        if (range.intersectsNode(text)) {
          const [start, end] = [text === range.startContainer ? range.startOffset : 0, text === range.endContainer ? range.endOffset : text.length];
          if (end > start) {
            if (from < 0) from = length + start;
            to = length + end;
          }
        }
        length += text.length;
      }
      this.chosen.emit(from < 0 ? null : { from, to, text: range.toString().replace(/\s+/g, ' ').trim(), box: range.getBoundingClientRect() });
    });
  }
}
const root = (host: HTMLElement): HTMLElement => host.querySelector('ox-rich-text-view')!;
