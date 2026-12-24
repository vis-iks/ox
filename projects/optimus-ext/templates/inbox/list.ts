import { Component, ElementRef, computed, inject, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import type { ContextMenu } from '@openng/optimus-ui/contextmenu';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { OX_CONTEXT_MENU_IMPORTS } from 'optimus-ext/context-menu';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { OxNameColor } from 'optimus-ext/name-color';
import { OxQueryInput } from 'optimus-ext/query-input';
import { richTextToPlain } from 'optimus-ext/rich-text';
import { OxSelectionBar } from 'optimus-ext/selection-bar';
import { LaterMenu } from './later-menu';
import { Mailbox } from './mailbox';
import { type Draft, type Item, KINDS, fullDate, periodOf, when } from './types';

const EMPTY: Readonly<Record<string, readonly [string, string, string]>> = {
  inbox: ['pi pi-check-circle', 'All done', 'Nothing left to look at.'],
  starred: ['pi pi-star', 'Nothing starred', 'Star what you want to find back quickly.'],
  later: ['pi pi-clock', 'Nothing put off', 'Press S on a mail to have it come back when it suits you.'],
  task: ['pi pi-check-square', 'No tasks', 'Press T on a mail to make a task of it.'],
  drafts: ['pi pi-file-edit', 'No drafts', 'What you begin and do not send is kept here.'],
  scheduled: ['pi pi-calendar-clock', 'Nothing waits', 'Send a mail at a time of your choice with the arrow beside Send.'],
  spam: ['pi pi-ban', 'No spam', 'What looks like spam comes here.'],
  trash: ['pi pi-trash', 'The bin is empty', 'What you delete stays here for thirty days.'],
};

/** The list of a box or a search: tick, star, sort out. */
@Component({
  selector: 'ox-inbox-list',
  imports: [Avatar, Button, Checkbox, FormsModule, LaterMenu, OX_CONTEXT_MENU_IMPORTS, OxEmptyState, OxItemPicker, OxNameColor, OxQueryInput, OxSelectionBar, Tooltip],
  template: `
    <header>
      <div class="search"><ox-query-input #search placeholder="Search mail" [fields]="mailbox.fields()" [(query)]="mailbox.query" /></div>
      <div class="title">
        <p-button class="menu" size="small" severity="secondary" [text]="true" icon="pi pi-bars" ariaLabel="Boxes" (onClick)="onMenu.emit()" />
        <h2>{{ mailbox.name() }}</h2>
        @if (mailbox.box() === 'task' && !mailbox.searching()) {
          <p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="New task" (onClick)="mailbox.addTask('New task'); onOpen.emit()" />
        } @else if (mailbox.box() === 'trash' && mailbox.shown().length) {
          <p-button size="small" severity="secondary" [text]="true" label="Empty the bin" (onClick)="mailbox.erase(ids())" />
        } @else {
          <p-button size="small" severity="secondary" [text]="!mailbox.unreadOnly()" label="Unread" [pt]="{ root: { 'aria-pressed': mailbox.unreadOnly() } }" (onClick)="mailbox.unreadOnly.set(!mailbox.unreadOnly())" />
        }
      </div>
    </header>
    @if (mailbox.picked().size; as count) {
      <ox-selection-bar [count]="count" [countLabel]="count + ' picked'" clearLabel="None" [selectAllVisible]="count < mailbox.shown().length" [total]="mailbox.shown().length" selectAllLabel="All" (onClear)="mailbox.picked.set(none)" (onSelectAll)="mailbox.picked.set(all())">
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-check" ariaLabel="Done" pTooltip="Done" (onClick)="mailbox.move(mailbox.target(), 'done')" />
        <ox-inbox-later iconOnly (onPick)="mailbox.move(mailbox.target(), 'inbox', $event)" />
        <ox-item-picker label="Labels" iconOnly multiple icon="pi pi-tag" [items]="labels()" [selected]="shared()" (selectedChange)="mailbox.setLabels(mailbox.target(), $event)" />
        <p-button size="small" severity="secondary" [text]="true" [icon]="anyUnread() ? 'pi pi-eye' : 'pi pi-envelope'" [ariaLabel]="anyUnread() ? 'Mark as read' : 'Mark as unread'" [pTooltip]="anyUnread() ? 'Mark as read' : 'Mark as unread'" (onClick)="mailbox.markUnread(mailbox.target(), !anyUnread())" />
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-trash" ariaLabel="Delete" pTooltip="Delete" (onClick)="remove(mailbox.target())" />
      </ox-selection-bar>
    }
    <p-contextmenu #menu [model]="actions()" appendTo="body" />
    <div class="rows" [class.compact]="mailbox.settings().compact" [oxContextMenuTrigger]="target">
      @for (draft of drafts(); track draft.id) {
        <div class="row">
          <span class="lead"><i class="pi pi-file-edit" aria-hidden="true"></i></span>
          <button type="button" class="open" (click)="mailbox.reopen(draft); onOpen.emit()">
            <span class="line"><span class="from">{{ draftTo(draft) }}</span><span class="when">{{ draft.sendAt ? short(draft.sendAt) : short(draft.at) }}</span></span>
            <span class="subject">{{ draft.subject || 'No subject' }}</span>
            <span class="start">{{ plain(draft.html) || 'Nothing written yet' }}</span>
          </button>
          <span class="over"><p-button size="small" severity="secondary" [text]="true" icon="pi pi-trash" ariaLabel="Throw away" (onClick)="mailbox.dropDraft(draft.id, true)" /></span>
        </div>
      }
      @for (group of groups(); track group.name) {
        @if (group.name) {
          <h3>{{ group.name }}</h3>
        }
        @for (item of group.items; track item.id) {
          @let picked = mailbox.picked().has(item.id);
          <div class="row" [attr.data-item]="item.id" [class.selected]="item.id === mailbox.openId()" [class.picked]="picked" [class.unread]="item.unread">
            <span class="lead" [class.picking]="mailbox.picked().size > 0">
              @if (item.kind === 'task') {
                <i class="pi pi-check-square" aria-hidden="true"></i>
              } @else {
                <p-avatar shape="circle" [label]="first(item).charAt(0)" [oxNameColor]="first(item)" aria-hidden="true" />
              }
              <p-checkbox [binary]="true" [ngModel]="picked" (onChange)="mailbox.toggle(item.id)" [ariaLabel]="'Pick ' + item.title" />
            </span>
            <button type="button" class="open" [attr.aria-current]="item.id === mailbox.openId() ? 'true' : null" (click)="mailbox.show(item.id); onOpen.emit()">
              <span class="line">
                <span class="from">{{ mailbox.who(item) }}@if (item.letters.length > 1) {<span class="many"> {{ item.letters.length }}</span>}</span>
                @if (mailbox.draftFor(item.id); as draft) {
                  @if (mailbox.isWritten(draft)) {<span class="draft">Draft</span>}
                }
                <span class="when" [title]="full(item.letters.at(-1)!.at)">{{ short(item.until ?? item.letters.at(-1)!.at) }}</span>
              </span>
              <span class="subject">
                @if (item.kind === 'mention') {<i [class]="kinds.mention.icon" role="img" aria-label="Mention"></i>}
                {{ item.title }}
              </span>
              <span class="start">{{ plain(item.letters.at(-1)!.html) }}</span>
              @if (item.labels.length || files(item)) {
                <span class="marks">
                  @if (files(item); as count) {<span><i class="pi pi-paperclip" aria-hidden="true"></i> {{ count }} {{ count === 1 ? 'file' : 'files' }}</span>}
                  @for (label of labelsOf(item); track label.id) {<span><i class="dot" [style.background]="label.color"></i>{{ label.name }}</span>}
                </span>
              }
            </button>
            <button type="button" class="star" [class.on]="item.starred" [attr.aria-pressed]="item.starred" [attr.aria-label]="'Star ' + item.title" (click)="mailbox.star(item.id)"><i [class]="item.starred ? 'pi pi-star-fill' : 'pi pi-star'" aria-hidden="true"></i></button>
            <span class="over">
              <p-button size="small" severity="secondary" [text]="true" icon="pi pi-check" ariaLabel="Done" pTooltip="Done" tooltipPosition="top" (onClick)="done(item)" />
              <ox-inbox-later iconOnly (onPick)="mailbox.move([item.id], 'inbox', $event)" />
              <p-button size="small" severity="secondary" [text]="true" icon="pi pi-trash" ariaLabel="Delete" pTooltip="Delete" tooltipPosition="top" (onClick)="remove([item.id])" />
            </span>
          </div>
        }
      } @empty {
        @if (!drafts().length) {
          <ox-empty-state compact [icon]="empty()[0]" [title]="empty()[1]" [text]="empty()[2]" />
        }
      }
    </div>
  `,
  styles: `
    :host { display: flex; flex: 1; flex-direction: column; min-height: 0; }
    header { display: grid; gap: 0.5rem; padding: 0.75rem 0.75rem 0.5rem 1rem; }
    .title { display: flex; align-items: center; gap: 0.25rem; min-height: 2.25rem; }
    h2 { flex: 1; min-width: 0; margin: 0; overflow: hidden; font-size: 1.125rem; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
    .menu { display: none; }
    h3 { position: sticky; z-index: 2; top: 0; margin: 0; padding: 0.5rem 1rem; border-top: 1px solid var(--p-content-border-color); background: var(--p-content-background); color: var(--p-text-muted-color); font-size: 0.875rem; font-weight: 600; }
    ox-selection-bar { margin: 0 0.5rem 0.5rem; }
    .rows { flex: 1; min-height: 0; overflow-y: auto; }
    .row { position: relative; display: grid; grid-template-columns: 2rem minmax(0, 1fr) auto; column-gap: 0.75rem; padding: 0.75rem 0.75rem 0.75rem 1rem; border-top: 1px solid var(--p-content-border-color); }
    .row:hover, .row:focus-within { background: var(--p-content-hover-background); }
    .row.picked { background: color-mix(in srgb, var(--p-primary-color), transparent 90%); }
    .row.selected { background: var(--p-highlight-background); color: var(--p-highlight-color); }
    .lead { position: relative; z-index: 1; display: grid; place-items: center; align-self: start; width: 2rem; height: 2rem; color: var(--p-text-muted-color); }
    .lead > * { grid-area: 1 / 1; }
    .lead .pi { font-size: 1.125rem; }
    .lead p-checkbox { opacity: 0; }
    .row:hover .lead p-checkbox, .lead:focus-within p-checkbox, .picking p-checkbox { opacity: 1; }
    .row:hover .lead > :not(p-checkbox), .lead:focus-within > :not(p-checkbox), .picking > :not(p-checkbox) { visibility: hidden; }
    .open { display: grid; gap: 0.125rem; min-width: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    .open::after { position: absolute; inset: 0; content: ''; }
    .open:focus-visible { outline: none; }
    .open:focus-visible::after { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    .open > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .line { display: flex; align-items: baseline; gap: 0.5rem; }
    .from { flex: 0 1 auto; overflow: hidden; text-overflow: ellipsis; }
    .many, .when, .start, .marks, .subject i { color: var(--p-text-muted-color); font-size: 0.875rem; }
    .draft { color: var(--p-red-500); font-size: 0.875rem; }
    .when { margin-inline-start: auto; }
    .open > .marks { display: flex; flex-wrap: wrap; gap: 0 0.75rem; margin-top: 0.25rem; }
    .marks .pi { font-size: 0.75rem; }
    .dot { display: inline-block; width: 0.5rem; height: 0.5rem; margin-inline-end: 0.375rem; border-radius: 50%; }
    .selected :is(.many, .when, .start, .marks, .subject i, .lead) { color: inherit; }
    .unread :is(.from, .subject) { font-weight: 600; }
    .unread .when { color: var(--p-primary-color); font-weight: 600; }
    .star { z-index: 1; align-self: start; width: 1.75rem; height: 1.75rem; padding: 0; border: 0; border-radius: 50%; background: none; color: var(--p-text-muted-color); font: inherit; cursor: pointer; }
    .star.on { color: var(--p-amber-500); }
    .star:focus-visible { outline: 2px solid var(--p-primary-color); }
    .over { position: absolute; z-index: 1; right: 0.625rem; bottom: 0.5rem; display: flex; border-radius: var(--p-content-border-radius); background: var(--p-content-background); box-shadow: 0 0 0 1px var(--p-content-border-color); opacity: 0; pointer-events: none; }
    .row:hover .over, .over:focus-within { opacity: 1; pointer-events: auto; }
    .compact .row { padding-block: 0.375rem; }
    .compact :is(.start, .open > .marks) { display: none; }
    ox-empty-state { margin: 3rem auto; }
    @media (hover: none) { .over { display: none; } }
    @media (max-width: 72rem) { .menu { display: block; margin-inline-start: -0.5rem; } }
  `,
})
export class InboxList {
  protected readonly mailbox = inject(Mailbox);
  /** Something was opened: a narrow window shows it now. */
  readonly onOpen = output<void>();
  /** The boxes were asked for, in a window without room for them. */
  readonly onMenu = output<void>();
  protected readonly kinds = KINDS;
  protected readonly none: ReadonlySet<string> = new Set();
  protected readonly short = when;
  protected readonly full = fullDate;
  protected readonly plain = richTextToPlain;
  private readonly menu = viewChild.required<ContextMenu>('menu');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly actions = signal<MenuItem[]>([]);

  protected readonly drafts = computed(() => (this.mailbox.searching() ? [] : this.mailbox.draftsIn(this.mailbox.box())));
  protected readonly ids = computed(() => this.mailbox.shown().map((item) => item.id));
  protected readonly all = computed<ReadonlySet<string>>(() => new Set(this.ids()));
  protected readonly labels = computed(() => this.mailbox.labels().map(({ id, name, color }) => ({ id, label: name, color })));
  /** The labels all picked items have. */
  protected readonly shared = computed(() => {
    const items = this.mailbox.items().filter((item) => this.mailbox.picked().has(item.id));
    return this.mailbox.labels().filter((label) => items.every((item) => item.labels.includes(label.id))).map((label) => label.id);
  });
  protected readonly anyUnread = computed(() => this.mailbox.items().some((item) => item.unread && this.mailbox.picked().has(item.id)));
  protected readonly empty = computed(() => (this.mailbox.searching() ? ['pi pi-search', 'Nothing found', 'Try fewer words, or another name.'] : this.mailbox.unreadOnly() ? ['pi pi-check-circle', 'Nothing unread', 'You have seen it all.'] : (EMPTY[this.mailbox.box()] ?? ['pi pi-inbox', 'Nothing here', ''])));
  protected readonly groups = computed(() => {
    const groups: { name: string; items: Item[] }[] = [];
    for (const item of this.mailbox.shown()) {
      const name = this.mailbox.box() === 'later' && !this.mailbox.searching() ? '' : periodOf(item.letters.at(-1)!.at);
      if (groups.at(-1)?.name !== name) groups.push({ name, items: [] });
      groups.at(-1)!.items.push(item);
    }
    return groups;
  });

  /** One menu for all rows: it looks which row was meant. */
  protected readonly target = {
    show: (event: MouseEvent): boolean => {
      const id = (event.target as HTMLElement).closest<HTMLElement>('[data-item]')?.dataset['item'];
      const item = this.mailbox.items().find((own) => own.id === id);
      if (!item) return false;
      this.actions.set(this.actionsOf(item));
      this.menu().show(event);
      return true;
    },
  };

  /** To the search field, for the `/` key. */
  focusSearch(): void {
    this.host.querySelector<HTMLInputElement>('ox-query-input input')?.focus();
  }

  protected first(item: Item): string {
    return this.mailbox.person((item.letters.filter((letter) => letter.from !== 'me').at(-1) ?? item.letters[0]).from).name;
  }

  protected files(item: Item): number {
    return item.letters.reduce((sum, letter) => sum + (letter.files?.length ?? 0), 0);
  }

  protected labelsOf(item: Item) {
    return this.mailbox.labels().filter((label) => item.labels.includes(label.id));
  }

  protected draftTo(draft: Draft): string {
    return draft.to.length ? `To ${draft.to.map((person) => person.name).join(', ')}` : 'To nobody yet';
  }

  protected done(item: Item): void {
    if (item.task) this.mailbox.finish(item);
    else this.mailbox.move([item.id], item.folder === 'done' ? 'inbox' : 'done');
  }

  protected remove(ids: readonly string[]): void {
    if (this.mailbox.box() === 'trash') this.mailbox.erase(ids);
    else this.mailbox.move(ids, 'trash');
  }

  private actionsOf(item: Item): MenuItem[] {
    const { mailbox } = this;
    const write = (kind: 'reply' | 'forward') => () => {
      mailbox.show(item.id);
      mailbox.write(kind, item);
      this.onOpen.emit();
    };
    return [
      ...(item.kind === 'task' ? [] : [{ label: 'Reply', icon: 'pi pi-reply', command: write('reply') }, { label: 'Forward', icon: 'pi pi-arrow-right', command: write('forward') }, { separator: true }]),
      { label: item.folder === 'done' ? 'Back to the inbox' : 'Done', icon: 'pi pi-check', command: () => this.done(item) },
      { label: item.unread ? 'Mark as read' : 'Mark as unread', icon: item.unread ? 'pi pi-eye' : 'pi pi-envelope', command: () => mailbox.markUnread([item.id], !item.unread) },
      { label: item.starred ? 'Take the star off' : 'Star', icon: 'pi pi-star', command: () => mailbox.star(item.id) },
      ...(item.kind === 'task' ? [] : [{ label: item.linkId ? 'Open its task' : 'Make a task', icon: 'pi pi-check-square', command: () => mailbox.toTask(item) }]),
      { label: 'Labels', icon: 'pi pi-tag', items: mailbox.labels().map((label) => ({ label: label.name, icon: item.labels.includes(label.id) ? 'pi pi-check' : 'pi pi-tag', command: () => mailbox.setLabels([item.id], item.labels.includes(label.id) ? item.labels.filter((id) => id !== label.id) : [...item.labels, label.id]) })) },
      { separator: true },
      { label: item.muted ? 'Stop muting' : 'Mute', icon: 'pi pi-bell-slash', command: () => mailbox.mute(item) },
      item.folder === 'spam' ? { label: 'Not spam', icon: 'pi pi-inbox', command: () => mailbox.move([item.id], 'inbox') } : { label: 'Spam', icon: 'pi pi-ban', command: () => mailbox.move([item.id], 'spam') },
      { label: 'Delete', icon: 'pi pi-trash', command: () => this.remove([item.id]) },
    ];
  }
}
