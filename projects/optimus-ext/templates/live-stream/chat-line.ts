import { Component, computed, inject, input } from '@angular/core';
import { Channels } from './channels';
import { Chat } from './chat';
import { ChatText } from './chat-text';
import { Menus } from './menus';
import { BADGES, type Line, ME } from './model';
import { Tool, fullDate, timeOf } from './parts';
import { Prefs } from './prefs';
import { View } from './view';

/** The colours of names in the chat; a name always gets the same one. */
const COLORS = ['red', 'orange', 'green', 'teal', 'sky', 'violet', 'pink', 'indigo'];
export function colorOf(name: string): string {
  const sum = [...name].reduce((total, letter) => total + letter.charCodeAt(0), 0);
  return `var(--p-${COLORS[sum % COLORS.length]}-500)`;
}

/** One line of the chat: somebody talking, or the page telling what happened. */
@Component({
  selector: 'ox-live-stream-line',
  imports: [ChatText, Tool],
  template: `
    @if (line().kind === 'notice') {
      <span class="notice">{{ line().text }}</span>
    } @else {
      @if (line().kind === 'celebration') {
        <div class="headline"><i class="pi pi-star-fill" aria-hidden="true"></i><span><button type="button" class="name" (click)="open($event)">{{ line().author }}</button> {{ line().headline }}</span></div>
      } @else if (line().kind === 'reward') {
        <div class="headline"><i class="pi pi-bolt" aria-hidden="true"></i><span><strong>{{ line().author }}</strong> took “{{ line().headline }}”</span></div>
      }
      @if (line().replyTo; as reply) {
        <div class="reply"><i class="pi pi-reply" aria-hidden="true"></i><span>&#64;{{ reply.author }}: {{ reply.text }}</span></div>
      }
      @if (line().kind === 'message' || line().text) {
        <p>
          @if (prefs.times()) { <time [attr.title]="date()">{{ time() }}</time> }
          @if (prefs.badges()) {
            @for (badge of badges(); track badge.label) { <i class="badge" [class]="badge.icon" [style.background]="'var(--p-' + badge.color + '-500)'" role="img" [attr.aria-label]="badge.label" [attr.title]="badge.label"></i> }
          }
          <button type="button" class="name" [style.color]="color()" (click)="open($event)">{{ line().author }}</button>:&ngsp;
          @if (line().deleted) {
            <span class="gone">message deleted</span>@if (moderates()) {&ngsp;<button type="button" class="back" (click)="chat.restore(line())">Show</button>}
          } @else {
            <ox-live-stream-text [text]="line().text" />
          }
        </p>
      }
      @if (line().kind === 'message' && !line().deleted) {
        <div class="tools">
          @if (!chat.closed()) { <ox-live-stream-tool icon="pi pi-reply" label="Reply" (click)="menus.reply(line())" /> }
          @if (menus.may(line().author)) {
            <ox-live-stream-tool icon="pi pi-clock" label="Time out for 10 minutes" (click)="menus.silence(line().author, 600, '10 minutes')" />
          }
          @if (moderates() || mine()) { <ox-live-stream-tool icon="pi pi-trash" label="Delete" (click)="menus.remove(line())" /> }
          <ox-live-stream-tool icon="pi pi-ellipsis-v" label="More" (click)="more($event)" />
        </div>
      }
    }
  `,
  host: { '[class]': 'line().kind', '[class.me]': 'named()', '[class.striped]': 'prefs.stripes() && line().id % 2 === 0', '(contextmenu)': 'menu($event)' },
  styles: `
    :host { position: relative; display: block; padding: 0.25rem 1rem; line-height: 1.5; overflow-wrap: anywhere; }
    :host(.striped) { background: color-mix(in srgb, var(--p-content-hover-background) 60%, transparent); }
    :host(.message:hover), :host(:focus-within) { background: var(--p-content-hover-background); }
    :host(.me) { background: var(--p-highlight-background); box-shadow: inset 3px 0 var(--p-primary-color); }
    :host(.celebration), :host(.reward) { margin: 0.375rem 0; padding-block: 0.5rem; border-inline-start: 3px solid var(--p-violet-500); background: color-mix(in srgb, var(--p-violet-500) 10%, transparent); }
    :host(.reward) { border-color: var(--p-primary-color); background: var(--p-highlight-background); }
    p { margin: 0; }
    .headline { display: flex; align-items: baseline; gap: 0.5rem; }
    .headline > i { color: var(--p-violet-500); font-size: 0.875em; }
    :host(.reward) .headline > i { color: var(--p-primary-color); }
    .headline .name { color: inherit; }
    .notice, .gone { color: var(--p-text-muted-color); font-style: normal; }
    .gone { font-style: italic; }
    .reply { display: flex; align-items: center; gap: 0.375rem; color: var(--p-text-muted-color); font-size: 0.875em; }
    .reply i { font-size: 0.75em; transform: scaleX(-1); }
    .reply span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    time { margin-inline-end: 0.375rem; color: var(--p-text-muted-color); font-size: 0.8125em; font-variant-numeric: tabular-nums; }
    .badge { display: inline-grid; place-content: center; width: 1.125rem; height: 1.125rem; margin-inline-end: 0.25rem; border-radius: 4px; color: #fff; font-size: 0.625rem; vertical-align: 0.0625rem; }
    button { padding: 0; border: 0; background: none; font: inherit; cursor: pointer; }
    .name { font-weight: 600; }
    .name:hover, .back:hover { text-decoration: underline; }
    .name:focus-visible, .back:focus-visible { border-radius: 2px; outline: 2px solid var(--p-primary-color); }
    .back { color: var(--p-primary-color); font-size: 0.875em; }
    .tools { position: absolute; z-index: 1; top: -1rem; right: 0.5rem; display: flex; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-content-background); opacity: 0; pointer-events: none; }
    :host(:hover) .tools, .tools:focus-within { opacity: 1; pointer-events: auto; }
    @media (hover: none) { .tools { display: none; } }
  `,
})
export class ChatLine {
  protected readonly chat = inject(Chat);
  protected readonly menus = inject(Menus);
  protected readonly prefs = inject(Prefs);
  private readonly channels = inject(Channels);
  private readonly view = inject(View);
  readonly line = input.required<Line>();
  protected readonly badges = computed(() => this.line().badges.map((badge) => BADGES[badge]));
  protected readonly color = computed(() => colorOf(this.line().author));
  protected readonly time = computed(() => timeOf(this.line().at));
  protected readonly date = computed(() => fullDate(this.line().at));
  protected readonly mine = computed(() => this.line().author === ME);
  protected readonly named = computed(() => !this.line().deleted && (this.line().replyTo?.author === ME || new RegExp(`@${ME}\\b`, 'i').test(this.line().text)) && !this.mine());
  protected readonly moderates = computed(() => this.channels.moderates(this.chat.channelId() ?? ''));

  protected open(event: Event): void {
    this.view.person.set({ name: this.line().author, at: event.currentTarget as HTMLElement });
  }

  protected more(event: Event): void {
    const at = event.currentTarget as HTMLElement;
    this.view.menu.set({ items: this.menus.line(this.line(), at), at });
  }

  protected menu(event: MouseEvent): void {
    if (this.line().kind !== 'message' || this.line().deleted) return;
    event.preventDefault();
    this.view.menu.set({ items: this.menus.line(this.line(), event.currentTarget as HTMLElement), at: event });
  }
}
