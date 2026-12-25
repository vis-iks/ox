import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxRichTextView } from 'optimus-ext/rich-text';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Book, kindOf } from './book';
import { Desk } from './desk';
import { Editor } from './editor';
import { Log } from './log';
import { LOOK } from './look';
import { type Activity, type ActivityKind, ME, type Ref } from './model';
import { ACTIVITIES } from './names';
import { RecordLink } from './parts';
import { Planner } from './planner';
import { TodoRow } from './todo-row';
import { since, spell } from './words';

type Shown = 'all' | 'note' | 'email' | 'talk' | 'event';
const KINDS: Readonly<Record<Shown, readonly ActivityKind[]>> = { all: ['note', 'email', 'call', 'meeting', 'task', 'event'], note: ['note'], email: ['email'], talk: ['call', 'meeting'], event: ['event', 'task'] };

/** What is planned for a record, and everything that happened with it. */
@Component({
  selector: 'ox-crm-history',
  imports: [Button, Editor, FormsModule, OxRichTextView, OxTimeAgo, RecordLink, SelectButton, TodoRow],
  template: `
    @if (planned().length) {
      <section class="stack tight" aria-label="To do">
        <h3>To do</h3>
        <ul class="box">@for (own of planned(); track own.id) { <li class="todo"><ox-crm-todo [bare]="own.about[0] === ref()" [activity]="own" /></li> }</ul>
      </section>
    }
    <section class="stack" aria-label="What happened">
      <div class="line wrap">
        <h3 class="grow">What happened</h3>
        <p-selectbutton size="small" ariaLabel="What to show" optionLabel="label" optionValue="value" [allowEmpty]="false" [options]="$any(ways)" [ngModel]="shown()" (ngModelChange)="shown.set($event)" />
      </div>
      <ol>
        @for (own of entries(); track own.id) {
          <li class="entry" [class.quiet]="own.kind === 'event' || own.kind === 'task'">
            <i class="dot" [class]="own.icon ?? kinds[own.kind].icon" aria-hidden="true"></i>
            @if (own.kind === 'event') { <p class="small">@if (own.about[0] !== ref() && book.has(own.about[0])) {<a class="link name" [oxRecord]="own.about[0]">{{ book.nameOf(own.about[0]) }}</a>: }<span class="name">{{ nameOf(own) }}</span> {{ own.title }}, <ox-time-ago [at]="own.done!" /></p> }
            @else if (own.kind === 'task') { <p class="small"><span class="name">{{ nameOf(own) }}</span> finished “{{ own.title }}”, <ox-time-ago [at]="own.done!" /></p> }
            @else {
              <article class="box" [class.pinned]="own.pinned">
                <header>
                  <div class="grow">
                    <p class="strong cut">{{ own.title || kinds[own.kind].name }}</p>
                    <p class="muted small">{{ about(own) }}, <ox-time-ago [at]="own.done!" />@if (own.kind === 'email' && !own.inbound) {, {{ own.opened ? 'opened ' + ago(own.opened) : 'not opened yet' }}}@if (elsewhere(own)) {, about <a class="link muted" [oxRecord]="own.about[0]">{{ book.nameOf(own.about[0]) }}</a>}</p>
                  </div>
                  @if (own.inbound) { <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-reply" label="Answer" (onClick)="answer.emit(own)" /> }
                  <span class="line acts">
                    @if (own.kind === 'note') { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-thumbtack" [ariaLabel]="own.pinned ? 'Take it off the top' : 'Keep it at the top'" [title]="own.pinned ? 'Take it off the top' : 'Keep it at the top'" (onClick)="log.change(own.id, { pinned: !own.pinned })" /> }
                    @if (own.author === me && own.kind !== 'email') {
                      <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-pencil" ariaLabel="Change the text" title="Change the text" (onClick)="editing.set(own.id)" />
                      <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" ariaLabel="Delete" title="Delete" (onClick)="planner.drop(own)" />
                    }
                  </span>
                </header>
                @if (editing() === own.id) { <div class="body"><ox-crm-editor closable focused label="Change the text" send="Save" [key]="'edit-' + own.id" [start]="own.html" (sent)="log.change(own.id, { html: $event }); editing.set(null)" (left)="editing.set(null)" /></div> }
                @else if (own.html) { <div class="body"><ox-rich-text-view [html]="own.html" /></div> }
              </article>
            }
          </li>
        } @empty { <li class="muted small">Nothing yet.</li> }
      </ol>
    </section>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.5rem; }
    .todo { padding: 0.5rem 0.5rem 0.5rem 1rem; }
    .todo + .todo { border-top: 1px solid var(--p-content-border-color); }
    ol { display: grid; grid-template-columns: minmax(0, 1fr); }
    .entry { position: relative; display: grid; grid-template-columns: 2rem minmax(0, 1fr); gap: 0.75rem; padding-bottom: 1rem; }
    /* The line between the dots stops at the last one. */
    .entry:not(:last-child)::before { content: ''; position: absolute; inset: 1rem auto 0 1rem; width: 1px; background: var(--p-content-border-color); }
    .dot { position: relative; display: grid; width: 2rem; height: 2rem; box-sizing: border-box; place-items: center; border: 1px solid var(--p-content-border-color); border-radius: 50%; background: var(--p-content-background); color: var(--p-text-muted-color); font-size: 0.8125rem; }
    .quiet { align-items: center; color: var(--p-text-muted-color); }
    .quiet .dot { border-color: transparent; }
    .name { color: var(--p-text-color); font-weight: 500; }
    article.box > header { border-bottom: 0; padding-block: 0.625rem; padding-inline-end: 0.5rem; }
    .pinned { background: color-mix(in srgb, var(--p-yellow-400) 8%, transparent); }
    .acts { gap: 0; }
    .body { padding: 0 1rem 0.875rem; }
    @media (max-width: 40rem) { .entry { grid-template-columns: 1.5rem minmax(0, 1fr); gap: 0.5rem; } .dot { width: 1.5rem; height: 1.5rem; font-size: 0.6875rem; } .entry:not(:last-child)::before { inset-inline-start: 0.75rem; } article.box > header { flex-wrap: wrap; } }
  `],
})
export class History {
  protected readonly log = inject(Log);
  protected readonly book = inject(Book);
  protected readonly planner = inject(Planner);
  private readonly desk = inject(Desk);
  readonly ref = input.required<Ref>();
  readonly answer = output<Activity>();
  protected readonly me = ME;
  protected readonly ago = since;
  protected readonly kinds = ACTIVITIES;
  protected readonly ways: readonly { readonly value: Shown; readonly label: string }[] = [{ value: 'all', label: 'All' }, { value: 'note', label: 'Notes' }, { value: 'email', label: 'Emails' }, { value: 'talk', label: 'Calls' }, { value: 'event', label: 'Changes' }];
  protected readonly shown = signal<Shown>('all');
  protected readonly editing = signal<string | null>(null);
  protected readonly planned = computed(() => this.log.planned().filter(({ about }) => about.includes(this.ref())));
  /** What is pinned stands on top, at the record it was written for. */
  protected readonly entries = computed(() => {
    const top = ({ pinned, about }: Activity) => Number(!!pinned && about[0] === this.ref());
    return this.log.of(this.ref()).filter(({ kind }) => KINDS[this.shown()].includes(kind)).sort((a, b) => top(b) - top(a));
  });

  /** It was about something else than this record; the name of a person is in a call or a mail already. */
  protected elsewhere({ about, kind }: Activity): boolean {
    return about[0] !== this.ref() && this.book.has(about[0]) && (kindOf(about[0]) === 'deal' || kind === 'note');
  }
  protected nameOf({ author }: Activity): string {
    return this.desk.seller(author).name;
  }
  /** Who, to whom, how long. */
  protected about(own: Activity): string {
    const name = (id: string): string => this.book.person(id)?.name ?? 'somebody';
    if (own.kind === 'email') return own.inbound ? `${name(own.inbound)} to ${this.nameOf(own)}` : `${this.nameOf(own)} to ${(own.to ?? []).map(name).join(' and ')}`;
    return [this.nameOf(own), own.outcome?.toLowerCase(), own.length ? spell(own.length) : '', own.place].filter(Boolean).join(', ');
  }
}
