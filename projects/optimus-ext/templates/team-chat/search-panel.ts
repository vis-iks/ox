import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { type QueryField, addToQuery, compileQuery, condition, EMPTY_QUERY, type QueryNode } from 'optimus-ext/query';
import { OxQueryInput } from 'optimus-ext/query-input';
import { FoundList } from './found-list';
import { type Found, Messages, gist } from './messages';
import { ME } from './model';
import { Places } from './places';
import { Timers } from './timers';
import { View } from './view';

/** What a message has, for `has:`. */
function things({ message }: Found): readonly string[] {
  const { files = [], html, poll, pinned } = message;
  return [html.includes('<a ') && 'link', files.some((file) => file.picture) && 'picture', files.some((file) => !file.picture) && 'file', poll && 'poll', pinned && 'pin'].filter((thing): thing is string => Boolean(thing));
}
const wordsOf = (node: QueryNode): readonly string[] => (node.kind === 'group' ? node.children.flatMap(wordsOf) : node.field || node.negate ? [] : [node.value]);

/** Looks through everything that was said, everywhere: words, and `from:`, `in:` and `has:`. */
@Component({
  selector: 'ox-team-chat-search',
  imports: [ButtonModule, FormsModule, FoundList, OxEmptyState, OxQueryInput, SelectButton, Skeleton],
  template: `
    <div class="field"><ox-query-input ariaLabel="Search messages" placeholder="Search" [fields]="fields()" [(query)]="view.query" /></div>
    @if (view.query().children.length) {
      <div class="bar">
        <span role="status">{{ busy() ? 'Searching …' : hits().length === 1 ? '1 message' : hits().length + ' messages' }}</span>
        <p-selectbutton size="small" ariaLabel="Order" [allowEmpty]="false" [options]="orders" [ngModel]="order()" (ngModelChange)="order.set($event)" />
      </div>
      <div class="list" [attr.aria-busy]="busy()">
        @if (busy()) {
          @for (width of ['90%', '70%', '80%', '60%']; track $index) {
            <div class="wait"><p-skeleton shape="circle" size="2rem" /><span><p-skeleton width="40%" /><p-skeleton [width]="width" /></span></div>
          }
        } @else if (hits().length) {
          <ox-team-chat-found [found]="hits()" [words]="words()" />
        } @else {
          <ox-empty-state icon="pi pi-search" title="Nothing found" text="Try fewer words, or take a filter away."><p-button size="small" severity="secondary" label="Clear the search" (onClick)="view.query.set(empty)" /></ox-empty-state>
        }
      </div>
    } @else {
      <div class="tips">
        <h3>Narrow it down</h3>
        @for (tip of tips(); track tip.text) {
          <button type="button" (click)="add(tip.key, tip.value)"><code>{{ tip.text }}</code><span>{{ tip.says }}</span></button>
        }
      </div>
    }
  `,
  styles: `
    :host { display: flex; flex: 1; flex-direction: column; min-height: 0; }
    .field { padding: 0.75rem 1rem; }
    .bar { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; padding: 0 1rem 0.75rem; border-bottom: 1px solid var(--p-content-border-color); color: var(--p-text-muted-color); font-size: 0.875rem; }
    .list { flex: 1; overflow-y: auto; }
    .wait { display: flex; gap: 0.75rem; padding: 0.75rem 1rem; }
    .wait span { display: grid; flex: 1; gap: 0.5rem; }
    .tips { display: grid; padding: 0 0.5rem; }
    h3 { margin: 0.25rem 0.5rem; color: var(--p-text-muted-color); font-size: 0.875rem; font-weight: 600; }
    button { display: flex; align-items: baseline; gap: 0.75rem; padding: 0.5rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    button:hover { background: var(--p-content-hover-background); }
    button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    code { flex: none; color: var(--p-primary-color); font-size: 0.875rem; }
    button span { color: var(--p-text-muted-color); font-size: 0.875rem; }
  `,
})
export class SearchPanel {
  protected readonly view = inject(View);
  private readonly places = inject(Places);
  private readonly messages = inject(Messages);
  protected readonly empty = EMPTY_QUERY;
  protected readonly orders = ['Newest', 'Oldest'];
  protected readonly order = signal('Newest');
  protected readonly busy = signal(false);
  protected readonly fields = computed<readonly QueryField<Found>[]>(() => [
    { key: 'from', label: 'Who wrote it', type: 'text', values: this.places.people().map((person) => person.name), value: ({ message }) => [message.authorId, this.places.person(message.authorId).name] },
    { key: 'in', label: 'Channel', type: 'text', values: this.places.rooms().filter((room) => room.kind === 'text').map((room) => room.name), value: ({ roomId }) => this.places.roomOf(roomId)?.name },
    { key: 'has', label: 'What is in it', type: 'enum', options: ['link', 'picture', 'file', 'poll', 'pin'], value: things },
    { key: 'words', label: 'Words', type: 'text', value: ({ message }) => gist(message) },
  ]);
  protected readonly words = computed(() => wordsOf(this.view.query()).join(' '));
  protected readonly hits = computed(() => {
    const matches = compileQuery(this.view.query(), this.fields());
    const hits = this.messages.everything().filter(matches);
    return this.order() === 'Oldest' ? [...hits].reverse() : hits;
  });
  protected readonly tips = computed(() => {
    const room = this.places.room();
    return [
      { key: 'from', value: 'Ada Vermeer', text: 'from:', says: 'What one person wrote' },
      { key: 'in', value: room?.kind === 'text' ? room.name : 'general', text: 'in:', says: 'One channel' },
      { key: 'has', value: 'picture', text: 'has:picture', says: 'With a picture' },
      { key: 'has', value: 'link', text: 'has:link', says: 'With a link' },
      { key: 'has', value: 'poll', text: 'has:poll', says: 'With a poll' },
      { key: 'from', value: ME, text: 'from:me', says: 'What you wrote' },
    ];
  });

  constructor() {
    const timers = inject(Timers);
    let stop: (() => void) | undefined;
    // Here your server answers; the short wait is made up.
    effect(() => {
      const asked = this.view.query().children.length > 0;
      untracked(() => {
        stop?.();
        this.busy.set(asked);
        if (asked) stop = timers.after(280, () => this.busy.set(false));
      });
    });
  }

  protected add(field: string, value: string): void {
    this.view.query.update((query) => addToQuery(query, condition(field, value)));
  }
}
