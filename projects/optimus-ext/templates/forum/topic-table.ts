import { Component, ElementRef, booleanAttribute, computed, inject, input, model, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { ContextMenu } from '@openng/optimus-ui/contextmenu';
import { Badge } from '@openng/optimus-ui/badge';
import { OxContextMenuTrigger } from 'optimus-ext/context-menu';
import { isTypingTarget } from 'optimus-ext/shortcuts';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { type Topic, lastPost, postersOf, spoken } from './model';
import { Face, LEVELS, Labels } from './parts';
import { Forum } from './store';

/** Topics in rows: what it is about, who talks, how much, and when last. J and K go through it, Enter opens. */
@Component({
  selector: 'ox-forum-topics',
  imports: [Badge, Checkbox, ContextMenu, Face, FormsModule, Labels, OxContextMenuTrigger, OxTimeAgo],
  host: { '(document:keydown)': 'key($event)' },
  template: `
    <table>
      <thead>
        <tr>
          @if (selecting()) {
            <th class="pick"><p-checkbox [binary]="true" ariaLabel="Select all" [ngModel]="all()" (onChange)="picked.set($event.checked ? ids() : [])" /></th>
          }
          <th scope="col">Topic</th><th scope="col" class="people">People</th><th scope="col" class="number">Replies</th><th scope="col" class="number views">Views</th><th scope="col" class="number">Activity</th>
        </tr>
      </thead>
      <tbody>
        @for (topic of topics(); track topic.id; let i = $index) {
          @let unread = forum.unreadOf(topic);
          @let fresh = forum.isNew(topic);
          <tr [class.seen]="topic.read > 0 && !unread" [class.at]="i === cursor()" [attr.data-topic]="topic.id" [oxContextMenuTrigger]="menu" (contextmenu)="aimed.set(topic)" (focusin)="aimed.set(topic)">
            @if (selecting()) {
              <td class="pick"><p-checkbox [binary]="true" [ariaLabel]="'Select ' + topic.title" [ngModel]="picked().includes(topic.id)" (onChange)="pick(topic.id)" /></td>
            }
            <td class="what"><div>
              <span class="titles">
                @if (topic.pinned) { <i class="pi pi-thumbtack" role="img" aria-label="Pinned" title="Pinned"></i> }
                @if (topic.closed) { <i class="pi pi-lock" role="img" aria-label="Closed" title="Closed"></i> }
                <button type="button" class="title" (click)="open(topic)">{{ topic.title }}</button>
                @if (unread) { <p-badge [value]="unread" [attr.aria-label]="unread + ' new replies'" [title]="unread + ' new replies'" /> }
                @else if (fresh) { <span class="new" title="You did not read this yet">New</span> }
              </span>
              <span class="under">
                <ox-forum-labels [category]="topic.category" [tags]="topic.tags" [people]="topic.people ?? []" />
                @if (topic.solution) { <span class="solved"><i class="pi pi-check-circle" aria-hidden="true"></i> Solved</span> }
              </span>
            </div></td>
            <td class="people"><span class="faces">@for (name of posters(topic); track name) { <ox-forum-face [name]="name" /> }</span></td>
            <td class="number"><i class="pi pi-comment only-narrow" aria-hidden="true"></i> {{ count(topic) }}</td>
            <td class="number views">{{ topic.views.toLocaleString('en') }}</td>
            <td class="number"><button type="button" class="when" title="To the last reply" (click)="forum.go({ page: 'topic', id: topic.id, post: last(topic).id })"><ox-time-ago [at]="last(topic).at" format="narrow" /></button></td>
          </tr>
        }
      </tbody>
    </table>
    <p-contextmenu #menu [model]="acts()" appendTo="body" />
  `,
  styles: `
    :host { display: block; min-width: 0; }
    table { width: 100%; border-collapse: collapse; }
    th { padding: 0.5rem 0.75rem; color: var(--p-text-muted-color); font-size: 0.875rem; font-weight: 600; text-align: start; }
    td { padding: 0.625rem 0.75rem; border-top: 1px solid var(--p-content-border-color); }
    tr { position: relative; }
    tbody tr:hover { background: var(--p-content-hover-background); }
    .at td:first-child { box-shadow: inset 2px 0 var(--p-primary-color); }
    .pick { width: 1.25rem; padding-inline-end: 0; }
    .pick p-checkbox { position: relative; z-index: 1; }
    .what > div { display: grid; gap: 0.25rem; min-width: 0; }
    .titles { display: flex; align-items: baseline; gap: 0.5rem; }
    .titles i { color: var(--p-text-muted-color); font-size: 0.875rem; }
    .title { min-width: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; font-weight: 600; text-align: start; overflow-wrap: anywhere; cursor: pointer; }
    .title::after { position: absolute; inset: 0; content: ''; }
    .title:focus-visible { outline: none; }
    .title:focus-visible::after { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    .seen .title { color: var(--p-text-muted-color); font-weight: 500; }
    .new { color: var(--p-primary-color); font-size: 0.875rem; font-weight: 600; }
    .under { display: flex; flex-wrap: wrap; align-items: center; gap: 0.125rem 0.75rem; }
    .under > *, .faces, .when { position: relative; z-index: 1; }
    .solved { display: inline-flex; align-items: center; gap: 0.25rem; color: var(--p-green-600); font-size: 0.875rem; }
    :host-context(.app-dark) .solved { color: var(--p-green-400); }
    .people { width: 11rem; }
    .faces { display: flex; gap: 0.125rem; }
    .number { width: 1%; color: var(--p-text-muted-color); font-variant-numeric: tabular-nums; text-align: end; white-space: nowrap; }
    .when { padding: 0; border: 0; border-radius: var(--p-border-radius-sm); background: none; color: inherit; font: inherit; cursor: pointer; }
    .when:hover { color: var(--p-primary-color); }
    .when:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .only-narrow { display: none; }
    @media (max-width: 64rem) { .people { display: none; } }
    @media (max-width: 40rem) {
      thead, .views { display: none; }
      tbody tr:first-child td { border-top: 0; }
      td { padding-inline: 0.375rem; }
      .only-narrow { display: inline; font-size: 0.75rem; }
    }
  `,
})
export class TopicTable {
  protected readonly forum = inject(Forum);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly topics = input.required<readonly Topic[]>();
  /** Shows a box before every row. */
  readonly selecting = input(false, { transform: booleanAttribute });
  readonly picked = model<readonly string[]>([]);
  protected readonly cursor = signal(-1);
  protected readonly aimed = signal<Topic | null>(null);
  protected readonly ids = computed(() => this.topics().map((topic) => topic.id));
  protected readonly all = computed(() => this.topics().length > 0 && this.picked().length === this.topics().length);
  protected readonly posters = postersOf;
  protected readonly last = lastPost;
  protected readonly acts = computed<MenuItem[]>(() => {
    const topic = this.aimed();
    if (!topic) return [];
    return [
      { label: 'Open', icon: 'pi pi-arrow-right', command: () => this.open(topic) },
      { label: 'Go to the last reply', icon: 'pi pi-arrow-down', command: () => this.forum.go({ page: 'topic', id: topic.id, post: lastPost(topic).id }) },
      { label: 'Mark as read', icon: 'pi pi-check', disabled: topic.read >= topic.posts.length, command: () => this.forum.markRead([topic.id]) },
      { label: 'Copy the link', icon: 'pi pi-link', command: () => this.forum.copyLink(topic.id) },
      { separator: true },
      ...LEVELS.map((level) => ({ label: level.label, icon: this.forum.levelOf(topic) === level.id ? 'pi pi-check' : level.icon, command: () => this.forum.follow([topic.id], level.id) })),
    ];
  });

  protected count(topic: Topic): number {
    return Math.max(0, spoken(topic).length - 1);
  }

  /** Where you left off, or the start of one you never opened. */
  protected open(topic: Topic): void {
    const next = topic.read > 0 && topic.read < topic.posts.length ? topic.posts[topic.read] : undefined;
    this.forum.go({ page: 'topic', id: topic.id, post: next?.id });
  }

  protected pick(id: string): void {
    this.picked.update((ids) => (ids.includes(id) ? ids.filter((own) => own !== id) : [...ids, id]));
  }

  protected key(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target)) return;
    const topic = this.topics()[this.cursor()];
    if (event.key === 'j' || event.key === 'k') this.cursor.update((at) => Math.max(0, Math.min(at + (event.key === 'j' ? 1 : -1), this.topics().length - 1)));
    else if (event.key === 'o' && topic) this.open(topic);
    else if (event.key === 'x' && topic && this.selecting()) this.pick(topic.id);
    else return;
    event.preventDefault();
    const row = this.host.querySelector<HTMLElement>(`[data-topic="${this.topics()[this.cursor()]?.id}"]`);
    row?.querySelector<HTMLElement>('.title')?.focus({ preventScroll: true });
    row?.scrollIntoView?.({ block: 'nearest' });
  }
}
