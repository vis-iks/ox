import { Component, ElementRef, afterRenderEffect, computed, inject, linkedSignal, output, signal, viewChild } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { Menu } from '@openng/optimus-ui/menu';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { type LightboxItem, OxLightbox } from 'optimus-ext/lightbox';
import { OX_PAGE_LAYOUT_IMPORTS } from 'optimus-ext/page-layout';
import { OxReferenceChip } from 'optimus-ext/reference-chip';
import { richTextToPlain } from 'optimus-ext/rich-text';
import { LaterMenu } from './later-menu';
import { InboxLetter } from './letter';
import { Mailbox } from './mailbox';
import { InboxNote } from './note';
import { InboxTask } from './task';
import { type Attachment, type DraftKind, type Item, KINDS, type Letter, fullDate, when } from './types';
import { InboxWriter } from './writer';

/** The open conversation or task, what you can do with it, and the answer. */
@Component({
  selector: 'ox-inbox-thread',
  imports: [Button, Dialog, InboxLetter, InboxNote, InboxTask, InboxWriter, LaterMenu, Menu, OX_PAGE_LAYOUT_IMPORTS, OxEmptyState, OxItemPicker, OxLightbox, OxReferenceChip, Tooltip],
  template: `
    @if (mailbox.open(); as item) {
      <header>
        <button type="button" oxPageBack aria-label="Back to the list" (click)="onBack.emit()"><i class="pi pi-arrow-left" aria-hidden="true"></i></button>
        <p-button size="small" severity="secondary" [text]="true" [icon]="item.folder === 'inbox' ? 'pi pi-check' : 'pi pi-inbox'" [label]="item.folder === 'inbox' ? 'Done' : 'To the inbox'" pTooltip="E" (onClick)="done(item)" />
        <ox-inbox-later #later (onPick)="mailbox.move([item.id], 'inbox', $event)" />
        <ox-item-picker label="Labels" iconOnly icon="pi pi-tag" multiple creatable [items]="labelItems()" [selected]="item.labels" (selectedChange)="mailbox.setLabels([item.id], $event)" (onCreate)="mailbox.setLabels([item.id], item.labels.concat(mailbox.addLabel($event)))" />
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-trash" ariaLabel="Delete" pTooltip="Delete" (onClick)="mailbox.move([item.id], 'trash')" />
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-ellipsis-v" ariaLabel="More" (onClick)="more.toggle($event)" />
        <p-menu #more [popup]="true" [model]="actions()" appendTo="body" />
        <span class="place muted">{{ place() }}</span>
        <p-button class="wide" size="small" severity="secondary" [text]="true" icon="pi pi-chevron-up" ariaLabel="The one before" pTooltip="K" [disabled]="at() <= 0" (onClick)="mailbox.step(-1)" />
        <p-button class="wide" size="small" severity="secondary" [text]="true" icon="pi pi-chevron-down" ariaLabel="Next" pTooltip="J" [disabled]="at() === mailbox.shown().length - 1" (onClick)="mailbox.step(1)" />
      </header>
      <div class="page" #page>
        @if (item.task) {
          <ox-inbox-task [item]="item" />
        } @else {
          <div class="top">
            <h1>{{ item.title }}</h1>
            <div class="marks">
              @if (item.until) {<span><i class="pi pi-clock" aria-hidden="true"></i> Back {{ short(item.until) }}</span>}
              @if (item.muted) {<span><i class="pi pi-bell-slash" aria-hidden="true"></i> Muted</span>}
              @for (label of labelsOf(item); track label.id) {<span><i class="dot" [style.background]="label.color"></i>{{ label.name }}</span>}
              @if (linked(); as task) {
                <button type="button" oxReferenceChip icon="pi pi-check-square" [severity]="task.task?.done ? 'success' : 'secondary'" [status]="task.task?.done ? 'Done' : 'Task'" [label]="task.title" (click)="mailbox.show(task.id)"></button>
              }
              @if (item.list) {<p-button size="small" severity="secondary" [text]="true" label="Unsubscribe" (onClick)="mailbox.unsubscribe(item)" />}
            </div>
          </div>
        }
        @for (letter of shownLetters(); track letter.id; let first = $first) {
          <ox-inbox-letter [item]="item" [letter]="letter" [last]="letter.id === item.letters.at(-1)!.id" [open]="letter.id === item.letters.at(-1)!.id || opened().has(letter.id)" (openChange)="setOpen(letter.id, $event)" (onWrite)="answer($event, letter)" (onLook)="look($event)" (onSource)="source.set(letter)" />
          @if (first && hidden(); as count) {
            <div class="hidden"><p-button size="small" severity="secondary" [text]="true" [label]="count + ' more in between'" (onClick)="all.set(true)" /></div>
          }
        }
        <div class="answer">
          @if (item.kind !== 'mail') {
            <ox-inbox-note #note [placeholder]="item.kind === 'task' ? 'Add a note' : 'Answer'" [key]="item.id" (onSend)="mailbox.comment(item, $event)" />
          } @else if (draft(); as draft) {
            <ox-inbox-writer class="frame" [draft]="draft" />
          } @else {
            <p-button severity="secondary" [outlined]="true" size="small" icon="pi pi-reply" label="Reply" (onClick)="answer('reply')" />
            @if (many()) {<p-button severity="secondary" [outlined]="true" size="small" icon="pi pi-users" label="Reply to all" (onClick)="answer('replyAll')" />}
            <p-button severity="secondary" [outlined]="true" size="small" icon="pi pi-arrow-right" label="Forward" (onClick)="answer('forward')" />
          }
        </div>
      </div>
      <ox-lightbox [(open)]="looking" [(index)]="picture" [items]="pictures()" [infoOpen]="false" />
      <p-dialog closeAriaLabel="Close" header="As it came in" [modal]="true" [dismissableMask]="true" [visible]="!!source()" (visibleChange)="source.set(null)" [style]="{ width: 'min(44rem, calc(100vw - 2rem))' }" appendTo="body">
        @if (source(); as letter) {
          <pre>{{ raw(item, letter) }}</pre>
        }
      </p-dialog>
    } @else {
      <ox-empty-state class="none" icon="pi pi-inbox" [title]="mailbox.shown().length ? 'Nothing open' : 'All done here'" [text]="mailbox.shown().length ? 'Pick something from the list, or press J.' : 'Have a cup of tea.'" />
    }
  `,
  styles: `
    :host { display: flex; flex: 1; flex-direction: column; min-width: 0; min-height: 0; }
    header { display: flex; flex: none; align-items: center; gap: 0.25rem; min-height: 3.5rem; box-sizing: border-box; padding: 0.5rem 1rem; border-bottom: 1px solid var(--p-content-border-color); }
    .place { margin-inline-start: auto; padding-inline: 0.5rem; white-space: nowrap; }
    .muted, .marks { color: var(--p-text-muted-color); font-size: 0.875rem; }
    .page { flex: 1; min-height: 0; overflow-y: auto; }
    .top { display: grid; gap: 0.5rem; padding: 1.5rem 1.5rem 0.5rem; }
    h1 { margin: 0; font-size: 1.375rem; font-weight: 600; line-height: 1.3; overflow-wrap: anywhere; }
    .marks { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem 1rem; }
    .marks:empty { display: none; }
    .dot { display: inline-block; width: 0.5rem; height: 0.5rem; margin-inline-end: 0.375rem; border-radius: 50%; }
    .hidden { padding: 0 1.5rem 0 3.75rem; }
    .answer { display: flex; flex-wrap: wrap; gap: 0.5rem; padding: 0.5rem 1.5rem 2rem 4.25rem; }
    .answer > :is(ox-inbox-writer, ox-inbox-note) { flex: 1; min-width: 0; max-width: 48rem; }
    .frame { border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    .none { margin: auto; }
    pre { margin: 0; font-size: 0.8125rem; white-space: pre-wrap; overflow-wrap: anywhere; }
    @media (max-width: 48rem) { .wide { display: none; } header { padding-inline: 0.5rem; } .top { padding-inline: 1rem; } .answer { padding-inline: 1rem; } }
  `,
})
export class InboxThread {
  protected readonly mailbox = inject(Mailbox);
  /** Back to the list, in a narrow window. */
  readonly onBack = output<void>();
  protected readonly kinds = KINDS;
  protected readonly short = when;
  private readonly openItem = this.mailbox.open;
  private readonly page = viewChild<ElementRef<HTMLElement>>('page');
  private readonly later = viewChild<LaterMenu>('later');
  private readonly note = viewChild<InboxNote>('note');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** Which letters are unfolded, beside the last. */
  protected readonly opened = linkedSignal<string | null, ReadonlySet<string>>({ source: this.mailbox.openId, computation: () => new Set() });
  protected readonly all = linkedSignal({ source: this.mailbox.openId, computation: () => false });
  protected readonly draft = computed(() => (this.openItem() ? this.mailbox.draftFor(this.openItem()!.id) : undefined));
  protected readonly source = signal<Letter | null>(null);
  protected readonly looking = signal(false);
  protected readonly picture = signal(0);

  protected readonly hidden = computed(() => (this.all() ? 0 : Math.max(0, (this.openItem()?.letters.length ?? 0) - 3)));
  protected readonly shownLetters = computed(() => {
    const letters = this.openItem()?.letters ?? [];
    const kept = this.openItem()?.task && !letters[0]?.html ? letters.slice(1) : letters;
    return this.hidden() ? [kept[0], ...kept.slice(-2)] : kept;
  });
  protected readonly many = computed(() => {
    const letter = this.openItem()?.letters.at(-1);
    return !!letter && new Set([letter.from, ...letter.to, ...(letter.cc ?? [])].filter((id) => id !== 'me')).size > 1;
  });
  protected readonly linked = computed(() => this.mailbox.items().find((item) => item.id === this.openItem()?.linkId));
  protected readonly labelItems = computed(() => this.mailbox.labels().map(({ id, name, color }) => ({ id, label: name, color })));
  protected readonly at = computed(() => this.mailbox.shown().findIndex((item) => item.id === this.mailbox.openId()));
  protected readonly place = computed(() => (this.at() === -1 ? '' : `${this.at() + 1} of ${this.mailbox.shown().length}`));
  protected readonly pictures = computed<readonly LightboxItem[]>(() => (this.openItem()?.letters ?? []).flatMap((letter) => (letter.files ?? []).filter((file) => file.picture).map((file) => ({ id: `${letter.id}/${file.name}`, title: file.name, width: 1280, height: 840, src: file.url }))));
  protected readonly actions = computed<MenuItem[]>(() => {
    const item = this.openItem();
    if (!item) return [];
    const { mailbox } = this;
    return [
      ...(item.kind === 'task' ? [] : [{ label: item.linkId ? 'Open its task' : 'Make a task', icon: 'pi pi-check-square', command: () => mailbox.toTask(item) }]),
      { label: item.starred ? 'Take the star off' : 'Star', icon: 'pi pi-star', command: () => mailbox.star(item.id) },
      { label: 'Mark as unread', icon: 'pi pi-envelope', command: () => mailbox.markUnread([item.id], true) },
      { label: item.muted ? 'Stop muting' : 'Mute', icon: 'pi pi-bell-slash', command: () => mailbox.mute(item) },
      item.folder === 'spam' ? { label: 'Not spam', icon: 'pi pi-inbox', command: () => mailbox.move([item.id], 'inbox') } : { label: 'Spam', icon: 'pi pi-ban', command: () => mailbox.move([item.id], 'spam') },
      { label: 'Print', icon: 'pi pi-print', command: () => window.print() },
    ];
  });

  constructor() {
    // Another conversation starts at its last letter, a new letter is brought into view.
    afterRenderEffect(() => {
      const item = this.mailbox.openId() && this.openItem();
      const page = this.page()?.nativeElement;
      if (!item || !page) return;
      const count = item.letters.length;
      const last = page.querySelector<HTMLElement>('ox-inbox-letter:last-of-type');
      page.scrollTop = count > 2 && last ? Math.max(0, last.offsetTop - page.offsetTop - 120) : 0;
    });
  }

  /** Starts an answer, or puts the caret in the one that was begun. */
  answer(kind: DraftKind, letter?: Letter): void {
    const item = this.openItem();
    if (!item) return;
    if (item.kind !== 'mail') return this.note()?.focus();
    this.mailbox.write(kind, item, letter);
    setTimeout(() => this.host.querySelector('ox-inbox-writer')?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }), 80);
  }

  /** For the S key. */
  putOff(event: Event): void {
    const target = this.host.querySelector<HTMLElement>('header ox-inbox-later');
    if (target) this.later()?.toggle(event, target);
  }

  /** For the L key. */
  pickLabels(): void {
    this.host.querySelector<HTMLElement>('header ox-item-picker button')?.click();
  }

  protected setOpen(id: string, open: boolean): void {
    this.opened.update((ids) => {
      const next = new Set(ids);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  protected done(item: Item): void {
    if (item.task) this.mailbox.finish(item);
    else this.mailbox.move([item.id], item.folder === 'inbox' ? 'done' : 'inbox');
  }

  protected labelsOf(item: Item) {
    return this.mailbox.labels().filter((label) => item.labels.includes(label.id));
  }

  protected look(file: Attachment): void {
    this.picture.set(Math.max(0, this.pictures().findIndex((picture) => picture.src === file.url)));
    this.looking.set(true);
  }

  protected raw(item: Item, letter: Letter): string {
    const { mailbox } = this;
    const address = (id: string) => `${mailbox.person(id).name} <${mailbox.person(id).email}>`;
    return [`From: ${address(letter.from)}`, `To: ${letter.to.map(address).join(', ')}`, ...(letter.cc?.length ? [`Cc: ${letter.cc.map(address).join(', ')}`] : []), `Date: ${fullDate(letter.at)}`, `Subject: ${item.title}`, `Message-ID: <${letter.id}@canalstreet.example>`, 'Content-Type: text/plain; charset=utf-8', '', richTextToPlain(letter.html)].join('\n');
  }
}
