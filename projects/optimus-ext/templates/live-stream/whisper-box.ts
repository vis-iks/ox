import { Component, ElementRef, computed, effect, inject, untracked, viewChild } from '@angular/core';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxMessageComposer } from 'optimus-ext/message-composer';
import { ChatText } from './chat-text';
import { ME } from './model';
import { Face, Tool, fullDate, when } from './parts';
import { View } from './view';
import { Whispers } from './whispers';

/** Whispers in the corner: the list, or one conversation. */
@Component({
  selector: 'ox-live-stream-whispers',
  imports: [ChatText, Face, OxEmptyState, OxMessageComposer, Tool],
  template: `
    <header>
      @if (name()) { <ox-live-stream-tool icon="pi pi-arrow-left" label="All whispers" (click)="view.whisper.set('')" /> }
      <h2>{{ name() || 'Whispers' }}</h2>
      <ox-live-stream-tool icon="pi pi-times" label="Close" (click)="view.whisper.set(null)" />
    </header>
    @if (name()) {
      <ol #list tabindex="0" aria-label="Messages">
        @for (message of messages(); track message.id) {
          <li [class.mine]="message.from === me" [attr.title]="date(message.at)"><ox-live-stream-text [text]="message.text" /></li>
        } @empty { <li class="none">Say hello to {{ name() }}.</li> }
        @if (whispers.typing() === name()) { <li class="none" role="status">{{ name() }} is writing</li> }
      </ol>
      <ox-message-composer [attachments]="false" [placeholder]="'Whisper to ' + name()" [value]="whispers.drafts()[name()] ?? ''" (valueChange)="whispers.draft(name(), $event)" (onSend)="whispers.send(name(), $event.text)" />
    } @else {
      <div class="people">
        @for (person of whispers.names(); track person) {
          <button type="button" [class.new]="whispers.unread().has(person)" (click)="whispers.open(person)"><ox-live-stream-face [name]="person" size="2.25rem" /><span class="words"><strong>{{ person }}</strong><span>{{ last(person) }}</span></span><time>{{ ago(person) }}</time></button>
        } @empty {
          <ox-empty-state compact icon="pi pi-envelope" title="No whispers yet" text="Press a name in the chat to write to somebody." />
        }
      </div>
    }
  `,
  host: { role: 'region', '[class.talk]': 'name()', 'aria-label': 'Whispers', '(keydown.escape)': 'view.whisper.set(null)' },
  styles: `
    :host { display: flex; flex-direction: column; min-height: 14rem; max-height: calc(100% - 5rem); border: 1px solid var(--p-overlay-popover-border-color); border-radius: var(--p-overlay-popover-border-radius); background: var(--p-overlay-popover-background); box-shadow: var(--p-overlay-popover-shadow); overflow: hidden; }
    :host(.talk) { height: 26rem; }
    header { display: flex; flex: none; align-items: center; gap: 0.25rem; min-height: 3rem; padding: 0 0.5rem 0 1rem; border-bottom: 1px solid var(--p-content-border-color); }
    header:has(> :nth-child(3)) { padding-inline-start: 0.5rem; }
    h2 { flex: 1; margin: 0; overflow: hidden; font-size: 1rem; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
    ol { display: flex; flex: 1; flex-direction: column; gap: 0.375rem; min-height: 0; margin: 0; padding: 1rem; overflow-y: auto; list-style: none; }
    ol:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    li { align-self: flex-start; max-width: 85%; padding: 0.5rem 0.75rem; border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); line-height: 1.4; overflow-wrap: anywhere; }
    .mine { align-self: flex-end; background: var(--p-highlight-background); color: var(--p-highlight-color); }
    .none { padding: 0; background: none; color: var(--p-text-muted-color); font-size: 0.875rem; }
    .people { flex: 1; padding: 0.5rem; overflow-y: auto; }
    .people button { display: flex; align-items: center; gap: 0.75rem; width: 100%; padding: 0.5rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    .people button:hover, .people button:focus-visible { background: var(--p-content-hover-background); outline: none; }
    .words { display: grid; flex: 1; min-width: 0; }
    .words strong { font-weight: 500; }
    .words > * { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .words span, time { color: var(--p-text-muted-color); font-size: 0.875rem; }
    .new strong, .new .words span { color: var(--p-text-color); font-weight: 600; }
    time { flex: none; align-self: flex-start; font-size: 0.8125rem; line-height: 1.5rem; }
  `,
})
export class WhisperBox {
  protected readonly whispers = inject(Whispers);
  protected readonly view = inject(View);
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');
  private readonly composer = viewChild(OxMessageComposer);
  protected readonly me = ME;
  protected readonly date = fullDate;
  protected readonly name = computed(() => this.view.whisper() ?? '');
  protected readonly messages = computed(() => this.whispers.all()[this.name()] ?? []);

  constructor() {
    effect(() => {
      this.messages();
      this.whispers.typing();
      const list = this.list()?.nativeElement;
      if (list) setTimeout(() => (list.scrollTop = list.scrollHeight));
    });
    effect(() => {
      if (this.name()) untracked(() => setTimeout(() => this.composer()?.focus()));
    });
  }

  protected last(name: string): string {
    const message = this.whispers.all()[name].at(-1);
    return message ? `${message.from === ME ? 'You: ' : ''}${message.text}` : 'Nothing said yet';
  }

  protected ago(name: string): string {
    const message = this.whispers.all()[name].at(-1);
    return message ? when(message.at) : '';
  }
}
