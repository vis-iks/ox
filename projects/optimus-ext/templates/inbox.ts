import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Drawer } from '@openng/optimus-ui/drawer';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { OxCommandPalette, type PaletteGroup, type PalettePick } from 'optimus-ext/command-palette';
import { OX_PAGE_LAYOUT_IMPORTS } from 'optimus-ext/page-layout';
import { OxShortcuts, type Shortcut, isTypingTarget } from 'optimus-ext/shortcuts';
import { InboxList } from './inbox/list';
import { Mailbox } from './inbox/mailbox';
import { InboxSettings } from './inbox/settings';
import { InboxSidebar } from './inbox/sidebar';
import { InboxThread } from './inbox/thread';
import { KINDS } from './inbox/types';
import { InboxWriter } from './inbox/writer';

const SHORTCUTS: readonly Shortcut[] = [
  { group: 'Go', keys: ['J'], label: 'Next' },
  { group: 'Go', keys: ['K'], label: 'The one before' },
  { group: 'Go', keys: ['/'], label: 'Search' },
  { group: 'Go', keys: ['Mod', 'K'], label: 'Go to anything' },
  { group: 'Go', keys: ['G', 'I'], label: 'Inbox' },
  { group: 'Go', keys: ['G', 'T'], label: 'Tasks' },
  { group: 'Go', keys: ['G', 'S'], label: 'Starred' },
  { group: 'Go', keys: ['G', 'D'], label: 'Drafts' },
  { group: 'Do', keys: ['E'], label: 'Done' },
  { group: 'Do', keys: ['S'], label: 'Later' },
  { group: 'Do', keys: ['T'], label: 'Make a task of it' },
  { group: 'Do', keys: ['L'], label: 'Labels' },
  { group: 'Do', keys: ['X'], label: 'Pick' },
  { group: 'Do', keys: ['U'], label: 'Mark as unread' },
  { group: 'Do', keys: ['*'], label: 'Star' },
  { group: 'Do', keys: ['#'], label: 'Delete' },
  { group: 'Do', keys: ['Z'], label: 'Undo' },
  { group: 'Write', keys: ['C'], label: 'New mail' },
  { group: 'Write', keys: ['R'], label: 'Reply' },
  { group: 'Write', keys: ['A'], label: 'Reply to all' },
  { group: 'Write', keys: ['F'], label: 'Forward' },
  { group: 'Write', keys: ['Mod', 'Enter'], label: 'Send' },
];
const PLACES: Readonly<Record<string, string>> = { i: 'inbox', t: 'task', s: 'starred', d: 'drafts', l: 'later', a: 'done' };

/**
 * A mail app with mentions and tasks in the same list: read, answer, put off, label, search, and write
 * with files, a signature and a time to send. Everything can be done by keyboard and taken back. The mail
 * is in `inbox/data.ts`; what happens to it is in `inbox/mailbox.ts`, the place for your own server.
 */
@Component({
  selector: 'ox-inbox-page',
  imports: [Button, Drawer, InboxList, InboxSettings, InboxSidebar, InboxThread, InboxWriter, OX_PAGE_LAYOUT_IMPORTS, OxCommandPalette, OxShortcuts, Tooltip],
  providers: [Mailbox],
  host: { '(document:keydown)': 'key($event)' },
  template: `
    <nav aria-label="Mail">
      <ox-inbox-sidebar />
      <div class="foot">
        <ox-shortcuts [shortcuts]="shortcuts" />
        <p-button severity="secondary" [text]="true" [rounded]="true" icon="pi pi-cog" ariaLabel="Settings" pTooltip="Settings" (onClick)="settings.set(true)" />
      </div>
    </nav>
    <p-drawer [(visible)]="menu" header="Mail" appendTo="body" [style]="{ width: '17rem' }">
      <ox-inbox-sidebar (onGo)="menu.set(false); view.set('side')" />
      <p-button severity="secondary" [text]="true" icon="pi pi-cog" label="Settings" (onClick)="menu.set(false); settings.set(true)" />
    </p-drawer>
    <ox-page-layout side="wide" narrow="one" [(view)]="view">
      <div oxPageSide class="list"><ox-inbox-list (onOpen)="view.set('main')" (onMenu)="menu.set(true)" /></div>
      <section oxPageMain flush [attr.aria-label]="mailbox.open()?.title ?? 'Nothing open'"><ox-inbox-thread (onBack)="view.set('side')" /></section>
    </ox-page-layout>
    @if (view() === 'side') {
      <p-button class="fab" icon="pi pi-pencil" [rounded]="true" ariaLabel="Write" (onClick)="mailbox.write('new')" />
    }
    @if (writing(); as draft) {
      <section class="window" [class.small]="size() === 'small'" [class.large]="size() === 'large'" role="dialog" aria-label="New mail">
        <header>
          <button type="button" (click)="size.set(size() === 'small' ? 'normal' : 'small')">{{ draft.subject || 'New mail' }}</button>
          <p-button size="small" severity="secondary" [text]="true" [icon]="size() === 'small' ? 'pi pi-window-maximize' : 'pi pi-minus'" [ariaLabel]="size() === 'small' ? 'Open' : 'Make small'" (onClick)="size.set(size() === 'small' ? 'normal' : 'small')" />
          <p-button class="grow" size="small" severity="secondary" [text]="true" [icon]="size() === 'large' ? 'pi pi-arrow-down-left-and-arrow-up-right-to-center' : 'pi pi-arrow-up-right-and-arrow-down-left-from-center'" [ariaLabel]="size() === 'large' ? 'Make smaller' : 'Make larger'" (onClick)="size.set(size() === 'large' ? 'normal' : 'large')" />
          <p-button size="small" severity="secondary" [text]="true" icon="pi pi-times" ariaLabel="Keep and close" (onClick)="mailbox.closeWriter()" />
        </header>
        @for (one of [draft]; track one.id) {
          <ox-inbox-writer [draft]="one" />
        }
      </section>
    }
    @if (mailbox.notice(); as notice) {
      <div class="notice" role="status">
        {{ notice.text }}
        @if (notice.undo) {<p-button size="small" [text]="true" [label]="mailbox.noticeButton()" (onClick)="undo()" />}
      </div>
    }
    <ox-inbox-settings [(visible)]="settings" />
    <ox-command-palette [(visible)]="palette" [groups]="places()" placeholder="Go to a mail, a box or a label" (onPick)="go($event)" />
  `,
  styles: `
    :host { position: relative; display: flex; height: 100%; min-height: 0; overflow: hidden; }
    nav { display: flex; flex: none; flex-direction: column; justify-content: space-between; box-sizing: border-box; width: 14rem; padding: 0.75rem; border-inline-end: 1px solid var(--p-content-border-color); overflow-y: auto; }
    .foot { display: flex; align-items: center; gap: 0.25rem; padding-top: 0.75rem; }
    .list { overflow: hidden; }
    .fab { position: absolute; z-index: 3; right: 1rem; bottom: 1rem; display: none; }
    .window { position: absolute; z-index: 5; right: 1.5rem; bottom: 0; display: flex; flex-direction: column; box-sizing: border-box; width: min(36rem, calc(100% - 3rem)); height: min(38rem, calc(100% - 3rem)); border: 1px solid var(--p-content-border-color); border-bottom: 0; border-start-start-radius: var(--p-border-radius-lg); border-start-end-radius: var(--p-border-radius-lg); background: var(--p-content-background); box-shadow: var(--p-overlay-modal-shadow); }
    .window.large { inset: 1.5rem; width: auto; height: auto; border-bottom: 1px solid var(--p-content-border-color); border-radius: var(--p-border-radius-lg); }
    .window.small { height: auto; width: 20rem; }
    .window.small ox-inbox-writer { display: none; }
    .window header { display: flex; flex: none; align-items: center; padding: 0.375rem 0.375rem 0.375rem 0.75rem; border-bottom: 1px solid var(--p-content-border-color); }
    .window header button:first-child { flex: 1; min-width: 0; padding: 0; overflow: hidden; border: 0; background: none; color: inherit; font: inherit; font-weight: 600; text-align: start; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; }
    .window ox-inbox-writer { flex: 1; }
    .notice { position: absolute; z-index: 6; bottom: 1.5rem; left: 1.5rem; display: flex; align-items: center; gap: 0.5rem; min-height: 2.75rem; box-sizing: border-box; padding: 0.25rem 1rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-overlay-popover-background); box-shadow: var(--p-overlay-popover-shadow); }
    .notice:has(p-button) { padding-inline-end: 0.375rem; }
    @media (max-width: 72rem) { nav { display: none; } }
    @media (max-width: 48rem) {
      .fab { display: block; }
      .window, .window.large { inset: 0; width: auto; height: auto; border: 0; border-radius: 0; }
      .window.small { inset: auto 0 0; }
      .grow { display: none; }
      .notice { right: 1rem; bottom: 4.75rem; left: 1rem; justify-content: space-between; }
    }
  `,
})
export class InboxPage {
  readonly mailbox = inject(Mailbox);
  protected readonly shortcuts = SHORTCUTS;
  readonly view = signal<'side' | 'main'>('side');
  protected readonly menu = signal(false);
  protected readonly settings = signal(false);
  readonly palette = signal(false);
  protected readonly size = signal<'small' | 'normal' | 'large'>('normal');
  protected readonly writing = computed(() => this.mailbox.drafts().find((draft) => draft.id === this.mailbox.writingId()) ?? null);
  protected readonly places = computed<readonly PaletteGroup[]>(() => [
    { id: 'do', label: 'Do', items: [{ id: 'write', label: 'Write a mail', icon: 'pi pi-pencil', shortcut: ['C'] }, { id: 'settings', label: 'Settings', icon: 'pi pi-cog', keywords: ['signature', 'away'] }] },
    { id: 'boxes', label: 'Boxes', items: ['inbox', 'starred', 'later', 'task', 'sent', 'drafts', 'scheduled', 'done', 'spam', 'trash', ...this.mailbox.labels().map((label) => `label:${label.id}`)].map((id) => ({ id: `box/${id}`, label: this.mailbox.nameOf(id), icon: id.startsWith('label:') ? 'pi pi-tag' : 'pi pi-folder' })) },
    { id: 'mail', label: 'Mail', items: this.mailbox.items().map((item) => ({ id: `item/${item.id}`, label: item.title, detail: this.mailbox.who(item), icon: KINDS[item.kind].icon })) },
  ]);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly list = viewChild.required(InboxList);
  private readonly thread = viewChild.required(InboxThread);
  /** G was pressed: the next key says where to. */
  private going = false;

  constructor() {
    this.mailbox.show('contract');
  }

  undo(): void {
    this.mailbox.notice()?.undo?.();
    this.mailbox.notice.set(null);
  }

  protected go({ item }: PalettePick): void {
    const [kind, id] = item.id.split(/\/(.*)/s);
    if (kind === 'write') this.mailbox.write('new');
    else if (kind === 'settings') this.settings.set(true);
    else if (kind === 'box') this.mailbox.go(id);
    else {
      this.mailbox.show(id);
      this.view.set('main');
    }
  }

  key(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !(event.target as HTMLElement).closest?.('ox-rich-text')) {
      event.preventDefault();
      this.palette.set(true);
      return;
    }
    // A key in a field, a menu or a dialog is not for the list.
    if (this.palette() || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target) || document.querySelector('.p-dialog, .p-popover, .p-menu-overlay, .p-contextmenu')) return;
    const { mailbox } = this;
    const item = mailbox.open();
    const target = mailbox.target();
    if (this.going) {
      this.going = false;
      const place = PLACES[event.key];
      if (place) mailbox.go(place);
      return;
    }
    const run: Readonly<Record<string, () => void>> = {
      j: () => this.step(1),
      k: () => this.step(-1),
      g: () => (this.going = true),
      '/': () => this.list().focusSearch(),
      e: () => (item?.task && target.length === 1 ? mailbox.finish(item) : mailbox.move(target, 'done')),
      s: () => this.thread().putOff(event),
      t: () => item && item.kind !== 'task' && mailbox.toTask(item),
      l: () => this.thread().pickLabels(),
      x: () => item && mailbox.toggle(item.id),
      u: () => mailbox.markUnread(target, true),
      '*': () => item && mailbox.star(item.id),
      '#': () => mailbox.move(target, 'trash'),
      z: () => this.undo(),
      c: () => mailbox.write('new'),
      r: () => this.thread().answer('reply'),
      a: () => this.thread().answer('replyAll'),
      f: () => this.thread().answer('forward'),
    };
    if (!run[event.key]) return;
    event.preventDefault();
    run[event.key]();
  }

  private step(by: 1 | -1): void {
    this.mailbox.step(by);
    this.host.querySelector(`[data-item="${this.mailbox.openId()}"]`)?.scrollIntoView?.({ block: 'nearest' });
  }
}
