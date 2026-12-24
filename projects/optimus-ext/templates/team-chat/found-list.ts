import { Component, computed, inject, input } from '@angular/core';
import { highlightParts } from 'optimus-ext/command-palette';
import { type Found, Messages, gist } from './messages';
import { Face, fullDate, when } from './parts';
import { Places } from './places';
import { View } from './view';

/** Messages from anywhere, as search hits, pins and mentions show them; a press goes there. */
@Component({
  selector: 'ox-team-chat-found',
  imports: [Face],
  template: `
    @for (row of rows(); track row.found.message.id) {
      <li>
        <button type="button" [class.new]="messages.isNew(row.found)" (click)="view.jump(row.found)">
          <ox-team-chat-face [id]="row.found.message.authorId" />
          <span class="words">
            <span class="head"><strong>{{ row.name }}</strong><time [attr.datetime]="row.found.message.sentAt" [attr.title]="full(row.found.message.sentAt)">{{ row.when }}</time></span>
            @if (row.place) {
              <span class="place">{{ row.place }}</span>
            }
            <span class="text">@for (part of row.parts; track $index) {@if (part.match) {<mark>{{ part.text }}</mark>} @else {{{ part.text }}}}</span>
          </span>
        </button>
      </li>
    }
  `,
  host: { role: 'list' },
  styles: `
    :host { display: block; }
    li { list-style: none; }
    button { display: flex; gap: 0.75rem; box-sizing: border-box; width: 100%; padding: 0.75rem 1rem; border: 0; border-bottom: 1px solid var(--p-content-border-color); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    button:hover { background: var(--p-content-hover-background); }
    button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    .new { box-shadow: inset 3px 0 0 var(--p-primary-color); }
    .words { display: grid; flex: 1; gap: 0.125rem; min-width: 0; }
    .head { display: flex; align-items: baseline; justify-content: space-between; gap: 0.5rem; }
    strong { overflow: hidden; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
    time, .place { flex: none; color: var(--p-text-muted-color); font-size: 0.8125rem; }
    .text { display: -webkit-box; overflow: hidden; font-size: 0.9375rem; line-height: 1.5; overflow-wrap: anywhere; -webkit-box-orient: vertical; -webkit-line-clamp: 3; }
    mark { border-radius: 2px; background: color-mix(in srgb, var(--p-yellow-400), transparent 55%); color: inherit; }
  `,
})
export class FoundList {
  protected readonly messages = inject(Messages);
  private readonly places = inject(Places);
  protected readonly view = inject(View);
  readonly found = input.required<readonly Found[]>();
  /** Says in which channel each was. */
  readonly showPlace = input(true);
  /** Words to mark in the text. */
  readonly words = input('');
  protected readonly full = fullDate;
  protected readonly rows = computed(() =>
    this.found().map((found) => ({
      found,
      name: this.places.person(found.message.authorId).name,
      when: when(found.message.sentAt),
      place: this.showPlace() ? `${this.places.nameOf(found.roomId)}${found.rootId ? ', in a thread' : ''}` : '',
      parts: highlightParts(gist(found.message), this.words()),
    })),
  );
}
