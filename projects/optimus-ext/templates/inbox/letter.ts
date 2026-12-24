import { Component, computed, inject, input, model, output, signal } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { FormsModule } from '@angular/forms';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { OxHoverCard } from 'optimus-ext/hover-card';
import { OxNameColor } from 'optimus-ext/name-color';
import { OxRichTextView, richTextToPlain } from 'optimus-ext/rich-text';
import { Mailbox } from './mailbox';
import { fromPerson } from './search';
import { type Attachment, type DraftKind, type Item, type Letter, fileIcon, fullDate, sizeOf, timeOf, when } from './types';

const DAY = new Intl.DateTimeFormat('en-GB', { weekday: 'short' });
const MONTH = new Intl.DateTimeFormat('en-GB', { month: 'short' });

/** One mail of a conversation: a line when folded, else who, to whom, the text, an invitation and the files. */
@Component({
  selector: 'ox-inbox-letter',
  imports: [Avatar, Button, FormsModule, Menu, OxHoverCard, OxNameColor, OxRichTextView, SelectButton, Tooltip],
  host: { '[class.folded]': '!open()' },
  template: `
    @let own = letter();
    @let sender = mailbox.person(own.from);
    <p-avatar shape="circle" [label]="sender.name.charAt(0)" [oxNameColor]="sender.name" aria-hidden="true" />
    @if (!open()) {
      <button type="button" class="line" aria-expanded="false" (click)="open.set(true)">
        <strong>{{ own.from === 'me' ? 'You' : sender.name }}</strong>
        <span class="start">{{ plain(own.html) }}</span>
        <span class="muted" [title]="full(own.at)">{{ short(own.at) }}</span>
      </button>
    } @else {
      <div class="body">
        <header>
          <div class="who">
            <button type="button" class="name" [oxHoverCard]="card" (click)="last() ? null : open.set(false)">{{ own.from === 'me' ? 'You' : sender.name }}</button>
            <button type="button" class="to" [attr.aria-expanded]="details()" (click)="details.set(!details())">{{ receivers() }} <i class="pi pi-chevron-down" [class.up]="details()" aria-hidden="true"></i></button>
          </div>
          <span class="muted" [title]="full(own.at)">{{ short(own.at) }}</span>
          @if (item().kind === 'mail') {
            <p-button size="small" severity="secondary" [text]="true" icon="pi pi-reply" ariaLabel="Reply" pTooltip="Reply" tooltipPosition="top" (onClick)="onWrite.emit('reply')" />
            <p-button size="small" severity="secondary" [text]="true" icon="pi pi-ellipsis-v" ariaLabel="More" (onClick)="more.toggle($event)" />
            <p-menu #more [popup]="true" [model]="actions()" appendTo="body" />
          }
        </header>
        @if (details()) {
          <dl>
            <dt>From</dt><dd>{{ sender.name }} &lt;{{ sender.email }}&gt;</dd>
            <dt>To</dt><dd>{{ named(own.to) }}</dd>
            @if (own.cc?.length) {<dt>Cc</dt><dd>{{ named(own.cc!) }}</dd>}
            <dt>Date</dt><dd>{{ full(own.at) }}</dd>
          </dl>
        }
        @if (own.invite; as invite) {
          <section class="invite" aria-label="Invitation">
            <div class="day" aria-hidden="true"><span>{{ month(invite.start) }}</span><strong>{{ date(invite.start) }}</strong><span>{{ day(invite.start) }}</span></div>
            <div class="what">
              <strong>{{ invite.title }}</strong>
              <span class="muted">{{ time(invite.start) }} to {{ time(invite.end) }}, {{ invite.place }}</span>
              <p-selectbutton size="small" [options]="answers" optionLabel="label" optionValue="id" [allowEmpty]="false" [ngModel]="invite.answer ?? null" (ngModelChange)="mailbox.respond(item(), own, $event)" aria-label="Do you go?" />
            </div>
          </section>
        }
        <ox-rich-text-view [html]="own.html" />
        @if (own.quoted) {
          <p-button size="small" severity="secondary" [text]="true" icon="pi pi-ellipsis-h" ariaLabel="What it answers" [pt]="{ root: { 'aria-expanded': quote() } }" (onClick)="quote.set(!quote())" />
          @if (quote()) {<ox-rich-text-view class="quoted" [html]="own.quoted" />}
        }
        @if (own.files?.length) {
          <ul class="files" aria-label="Files">
            @for (file of own.files; track $index) {
              <li>
                @if (file.picture) {
                  <button type="button" class="picture" [attr.aria-label]="'Look at ' + file.name" (click)="onLook.emit(file)"><img [src]="file.url" alt="" /></button>
                } @else {
                  <span class="picture"><i [class]="icon(file)" aria-hidden="true"></i></span>
                }
                <span class="file"><span class="title">{{ file.name }}</span><span class="muted">{{ size(file.size) }}</span></span>
                <a [href]="address(file)" [attr.download]="file.name" [attr.aria-label]="'Download ' + file.name"><i class="pi pi-download" aria-hidden="true"></i></a>
              </li>
            }
          </ul>
        }
      </div>
    }
    <ng-template #card>
      <div class="card">
        <strong>{{ sender.name }}</strong>
        <span class="muted">{{ sender.email }}</span>
        @if (sender.about) {<span>{{ sender.about }}</span>}
        <span class="links">
          @if (own.from !== 'me') {<p-button size="small" severity="secondary" icon="pi pi-pencil" label="Write" (onClick)="mailbox.write('new', undefined, undefined, { to: [sender] })" />}
          <p-button size="small" severity="secondary" [text]="true" label="All mail" (onClick)="mailbox.query.set(from())" />
        </span>
      </div>
    </ng-template>
  `,
  styles: `
    :host { display: flex; gap: 0.75rem; padding: 1rem 1.5rem; }
    :host(.folded) { align-items: center; padding-block: 0.5rem; }
    :host + :host { border-top: 1px solid var(--p-content-border-color); }
    p-avatar { flex: none; }
    .muted { color: var(--p-text-muted-color); font-size: 0.875rem; white-space: nowrap; }
    .line { display: flex; flex: 1; align-items: baseline; gap: 0.75rem; min-width: 0; padding: 0.375rem 0; border: 0; background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    .line strong { flex: none; font-weight: 500; }
    .start { flex: 1; min-width: 0; overflow: hidden; color: var(--p-text-muted-color); text-overflow: ellipsis; white-space: nowrap; }
    .body { flex: 1; min-width: 0; max-width: 48rem; }
    header { display: flex; align-items: center; gap: 0.25rem; margin-bottom: 0.75rem; }
    .who { display: grid; flex: 1; justify-items: start; min-width: 0; }
    .name, .to { max-width: 100%; padding: 0; overflow: hidden; border: 0; background: none; color: inherit; font: inherit; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; }
    .name { font-weight: 600; }
    .to { color: var(--p-text-muted-color); font-size: 0.875rem; }
    .to i { font-size: 0.625rem; }
    .up { transform: rotate(180deg); }
    :is(.name, .to, .line, .picture, a):focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; border-radius: var(--p-border-radius-sm); }
    dl { display: grid; grid-template-columns: auto 1fr; gap: 0.25rem 1rem; margin: 0 0 1rem; padding: 0.75rem 1rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); font-size: 0.875rem; }
    dt { color: var(--p-text-muted-color); }
    dd { margin: 0; overflow-wrap: anywhere; }
    .invite { display: flex; gap: 1rem; margin-bottom: 1rem; padding: 1rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    .day { display: grid; flex: none; align-content: center; justify-items: center; width: 4rem; color: var(--p-text-muted-color); font-size: 0.875rem; }
    .day strong { color: var(--p-text-color); font-size: 1.5rem; line-height: 1.2; }
    .what { display: grid; gap: 0.25rem; min-width: 0; }
    .what .muted { white-space: normal; }
    p-selectbutton { margin-top: 0.5rem; }
    .quoted { color: var(--p-text-muted-color); }
    .files { display: grid; grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr)); gap: 0.75rem; margin: 1rem 0 0; padding: 0; list-style: none; }
    .files li { display: flex; align-items: center; gap: 0.75rem; padding: 0.5rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    .picture { display: grid; flex: none; place-items: center; width: 3rem; height: 3rem; padding: 0; overflow: hidden; border: 0; border-radius: var(--p-border-radius-sm); background: var(--p-content-hover-background); color: var(--p-text-muted-color); }
    button.picture { cursor: zoom-in; }
    .picture img { width: 100%; height: 100%; object-fit: cover; }
    .picture i { font-size: 1.25rem; }
    .file { display: grid; flex: 1; min-width: 0; }
    .title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .files a { padding: 0.5rem; color: var(--p-text-muted-color); }
    .files a:hover { color: var(--p-text-color); }
    .card { display: grid; gap: 0.25rem; min-width: 14rem; }
    .links { display: flex; gap: 0.25rem; margin-top: 0.5rem; }
    @media (max-width: 48rem) { :host { padding-inline: 1rem; } .files { grid-template-columns: minmax(0, 1fr); } }
  `,
})
export class InboxLetter {
  protected readonly mailbox = inject(Mailbox);
  readonly item = input.required<Item>();
  readonly letter = input.required<Letter>();
  /** The last one stays open. */
  readonly last = input(false);
  readonly open = model(true);
  readonly onWrite = output<DraftKind>();
  readonly onLook = output<Attachment>();
  /** Show it as it came in. */
  readonly onSource = output<void>();
  protected readonly plain = richTextToPlain;
  protected readonly full = fullDate;
  protected readonly short = when;
  protected readonly time = timeOf;
  protected readonly icon = fileIcon;
  protected readonly size = sizeOf;
  protected readonly details = signal(false);
  protected readonly quote = signal(false);
  protected readonly answers = [{ id: 'yes', label: 'Yes' }, { id: 'maybe', label: 'Maybe' }, { id: 'no', label: 'No' }];
  protected readonly from = computed(() => fromPerson(this.mailbox.person(this.letter().from)));
  protected readonly receivers = computed(() => {
    const ids = [...this.letter().to, ...(this.letter().cc ?? [])];
    if (!ids.length) return 'A note';
    const names = ids.map((id) => (id === 'me' ? 'you' : this.mailbox.person(id).name.split(' ')[0]));
    return `to ${names.slice(0, 3).join(', ')}${names.length > 3 ? ` and ${names.length - 3} more` : ''}`;
  });
  protected readonly actions = computed<MenuItem[]>(() => [
    { label: 'Reply', icon: 'pi pi-reply', command: () => this.onWrite.emit('reply') },
    { label: 'Reply to all', icon: 'pi pi-users', command: () => this.onWrite.emit('replyAll') },
    { label: 'Forward', icon: 'pi pi-arrow-right', command: () => this.onWrite.emit('forward') },
    { separator: true },
    { label: 'Mark as unread', icon: 'pi pi-envelope', command: () => this.mailbox.markUnread([this.item().id], true) },
    { label: 'Show the source', icon: 'pi pi-code', command: () => this.onSource.emit() },
  ]);

  protected named(ids: readonly string[]): string {
    return ids.map((id) => this.mailbox.person(id)).map((person) => `${person.name} <${person.email}>`).join(', ');
  }

  protected month(at: number): string {
    return MONTH.format(at);
  }
  protected date(at: number): number {
    return new Date(at).getDate();
  }
  protected day(at: number): string {
    return DAY.format(at);
  }

  /** The made-up files have no address: they download as a line of text. */
  protected address(file: Attachment): string {
    return file.url ?? `data:text/plain;charset=utf-8,${encodeURIComponent(`${file.name} is a made-up file.`)}`;
  }
}
