import { Component, ElementRef, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { InputText } from '@openng/optimus-ui/inputtext';
import { FormsModule } from '@angular/forms';
import { OxNewItemsPill } from 'optimus-ext/new-items-pill';
import { Channels } from './channels';
import { Chat } from './chat';
import { ChatField } from './chat-field';
import { ChatLine, colorOf } from './chat-line';
import { ChatSettings } from './chat-settings';
import { ChatText } from './chat-text';
import { BADGES, type Badge } from './model';
import { Tool } from './parts';
import { Playback } from './playback';
import { Points } from './points';
import { PointsButton } from './points-button';
import { PollCard } from './poll-card';
import { PredictionCard } from './prediction-card';
import { Prefs } from './prefs';
import { View } from './view';

const GROUPS: readonly { readonly name: string; readonly badge: Badge | null }[] = [{ name: 'Moderators', badge: 'moderator' }, { name: 'Guests of honour', badge: 'vip' }, { name: 'Subscribers', badge: 'subscriber' }, { name: 'Others', badge: null }];

/** The chat beside a stream: what runs above it, the lines, who is there, and where you write. It waits while you read back. */
@Component({
  selector: 'ox-live-stream-chat',
  imports: [ChatField, ChatLine, ChatSettings, ChatText, FormsModule, InputText, OxNewItemsPill, PointsButton, PollCard, PredictionCard, Tool],
  template: `
    <header [class.people-only]="people()">
      @if (folds()) { <ox-live-stream-tool side="bottom" class="hide" icon="pi pi-angle-double-right" label="Hide the chat" (click)="playback.chat.set(false)" /> }
      <h2>{{ people() ? 'In the chat' : 'Chat' }}</h2>
      <ox-live-stream-tool side="bottom" icon="pi pi-users" [label]="people() ? 'Back to the chat' : 'Who is in the chat'" [on]="people()" (click)="people.set(!people())" />
    </header>
    @if (people()) {
      <div class="people">
        <input pInputText pSize="small" type="search" placeholder="Find somebody" aria-label="Find somebody" [ngModel]="words()" (ngModelChange)="words.set($event)" />
        @for (group of groups(); track group.name) {
          <h3>{{ group.name }} <span>{{ group.people.length }}</span></h3>
          @for (person of group.people; track person.name) {
            <button type="button" (click)="view.person.set({ name: person.name, at: $any($event.currentTarget) })"><i class="badge" [class]="icon(group.badge)" aria-hidden="true"></i><span [style.color]="color(person.name)">{{ person.name }}</span></button>
          }
        } @empty { <p>Nobody here has that name.</p> }
      </div>
    } @else {
      @if (points.poll() || points.prediction() || chat.pinned()) {
        <div class="above">
          @if (chat.pinned(); as pinned) {
            <div class="pinned"><i class="pi pi-thumbtack" aria-hidden="true"></i><ox-live-stream-text [text]="pinned" /><ox-live-stream-tool icon="pi pi-times" [label]="moderates() ? 'Unpin' : 'Hide'" (click)="unpin(pinned)" /></div>
          }
          @if (runs(); as text) {
            <button type="button" class="fold" [attr.aria-expanded]="!folded()" (click)="folded.set(!folded())"><span>{{ text }}</span><i [class]="folded() ? 'pi pi-chevron-down' : 'pi pi-chevron-up'" aria-hidden="true"></i></button>
          }
          @if (points.poll() && !folded()) { <ox-live-stream-poll /> }
          @if (points.prediction() && !folded()) { <ox-live-stream-prediction /> }
        </div>
      }
      <div class="lines">
        <ol #list tabindex="0" aria-label="Messages" [class]="prefs.size()" (scroll)="reading()">
          @for (line of shown(); track line.id) { <li><ox-live-stream-line [line]="line" /></li> } @empty { <li class="empty">Nobody has said anything yet.</li> }
        </ol>
        @if (chat.paused()) {
          <div class="pill">
            <ox-new-items-pill icon="pi pi-arrow-down" [count]="chat.missed() || 1" [label]="chat.missed() ? null : 'The chat waits for you'" (onShow)="toEnd()" />
          </div>
        }
      </div>
      <ox-live-stream-field />
      <footer><ox-live-stream-points /><span class="mode">{{ mode() }}</span><ox-live-stream-tool class="narrow" icon="pi pi-users" label="Who is in the chat" (click)="people.set(true)" /><ox-live-stream-chat-settings /></footer>
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; min-height: 0; background: var(--p-content-background); }
    header { display: flex; flex: none; align-items: center; justify-content: space-between; gap: 0.5rem; min-height: 3rem; box-sizing: border-box; padding: 0.375rem 0.5rem 0.375rem 1rem; border-bottom: 1px solid var(--p-content-border-color); }
    header:has(> :nth-child(3)) { padding-inline-start: 0.5rem; }
    h2 { margin: 0; font-size: 1rem; font-weight: 600; }
    .above { display: grid; flex: none; gap: 0.875rem; max-height: 60%; padding: 0.75rem 1rem; border-bottom: 1px solid var(--p-content-border-color); overflow-y: auto; }
    .fold { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; min-height: 1.75rem; margin: -0.25rem -0.5rem; padding: 0 0.5rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: var(--p-text-muted-color); font: inherit; font-size: 0.875rem; text-align: start; cursor: pointer; }
    .fold:hover { color: var(--p-text-color); }
    .fold:focus-visible { outline: 2px solid var(--p-primary-color); }
    .fold span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .fold i { font-size: 0.75rem; }
    .fold[aria-expanded='false'] span { color: var(--p-text-color); font-weight: 500; }
    .pinned { display: flex; align-items: flex-start; gap: 0.625rem; line-height: 1.45; }
    .pinned > i { margin-top: 0.25rem; color: var(--p-text-muted-color); font-size: 0.875rem; }
    .pinned ox-live-stream-text { flex: 1; min-width: 0; font-size: 0.875rem; }
    .pinned ox-live-stream-tool { margin: -0.25rem -0.5rem 0 0; }
    .lines { position: relative; display: flex; flex: 1; min-height: 0; }
    ol { flex: 1; min-width: 0; margin: 0; padding: 0.75rem 0; overflow-y: auto; overscroll-behavior: contain; list-style: none; }
    ol:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    .small { font-size: 0.875rem; }
    .large { font-size: 1.1875rem; }
    .empty { padding: 0.25rem 1rem; color: var(--p-text-muted-color); }
    .pill { position: absolute; z-index: 2; bottom: 3rem; left: 50%; transform: translateX(-50%); }
    footer { display: flex; flex: none; align-items: center; gap: 0.5rem; min-height: 2.5rem; padding: 0 0.5rem 0.375rem; }
    .mode { flex: 1; overflow: hidden; color: var(--p-text-muted-color); font-size: 0.8125rem; text-align: end; text-overflow: ellipsis; white-space: nowrap; }
    .people { display: grid; flex: 1; align-content: start; gap: 0.125rem; min-height: 0; padding: 0.75rem 1rem; overflow-y: auto; }
    h3 { margin: 1rem 0 0.25rem; font-size: 0.875rem; font-weight: 600; }
    h3 span, .people p { color: var(--p-text-muted-color); font-weight: 400; }
    .people button { display: flex; align-items: center; gap: 0.625rem; margin: 0 -0.5rem; padding: 0.375rem 0.5rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; font-weight: 500; text-align: start; cursor: pointer; }
    .people button:hover, .people button:focus-visible { background: var(--p-content-hover-background); outline: none; }
    .narrow { display: none; }
    .badge { width: 1rem; color: var(--p-text-muted-color); font-size: 0.875rem; }
    @media (max-width: 62rem) { .narrow { display: inline-flex; } .hide, header:not(.people-only) { display: none; } header { padding-inline-start: 1rem; } }
  `,
})
export class ChatPanel {
  protected readonly chat = inject(Chat);
  protected readonly points = inject(Points);
  protected readonly prefs = inject(Prefs);
  protected readonly playback = inject(Playback);
  protected readonly view = inject(View);
  private readonly channels = inject(Channels);
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');
  /** Has a button that hides it, for a chat beside a player. */
  readonly folds = input(false);
  protected readonly people = signal(false);
  /** Only a line for what runs, where there is little room. */
  protected readonly folded = signal(typeof matchMedia === 'function' && matchMedia('(max-width: 62rem), (max-height: 42rem)').matches);
  protected readonly runs = computed(() => {
    const names = [this.points.poll() ? 'Poll' : null, this.points.prediction() ? 'Prediction' : null].filter(Boolean).join(' and ');
    return names && this.folded() ? `${names}: ${this.points.poll()?.question ?? this.points.prediction()?.question}` : names;
  });
  protected readonly words = signal('');
  protected readonly color = colorOf;
  protected readonly moderates = computed(() => this.channels.moderates(this.chat.channelId() ?? ''));
  protected readonly shown = computed(() => this.chat.lines().filter((line) => !this.chat.blocked().has(line.author)));
  protected readonly mode = computed(() => {
    const { slow, followers, subscribers, emotes } = this.chat.modes();
    return [subscribers ? 'Subscribers only' : followers ? 'Followers only' : null, slow ? `Slow, ${slow} s` : null, emotes ? 'Emotes only' : null].filter(Boolean).join(' · ');
  });
  protected readonly groups = computed(() => {
    const words = this.words().trim().toLowerCase();
    const found = this.chat.people().filter((person) => person.name.toLowerCase().includes(words));
    const rank = (badges: readonly Badge[]): number => {
      const place = GROUPS.findIndex(({ badge }) => badge && badges.includes(badge));
      return place < 0 ? GROUPS.length - 1 : place;
    };
    return GROUPS.map((group, i) => ({ ...group, people: found.filter((person) => rank(person.badges) === i) })).filter((group) => group.people.length);
  });

  constructor() {
    effect(() => {
      this.shown();
      this.points.poll();
      this.points.prediction();
      if (!this.list() || this.chat.paused()) return;
      // After the new line is drawn.
      untracked(() => setTimeout(() => this.chat.paused() || this.down()));
    });
  }

  protected icon(badge: Badge | null): string {
    return badge ? BADGES[badge].icon : 'pi pi-user';
  }

  /** Whether you went back in the chat: then it stops moving. */
  protected reading(): void {
    const list = this.list()?.nativeElement;
    if (!list) return;
    const back = list.scrollHeight - list.scrollTop - list.clientHeight > 60;
    if (back) this.chat.paused.set(true);
    else if (this.chat.paused()) this.chat.resume();
  }

  protected toEnd(): void {
    this.chat.resume();
    this.down();
    this.list()?.nativeElement.focus({ preventScroll: true });
  }

  protected unpin(text: string): void {
    this.chat.pin(null);
    this.view.undo(this.moderates() ? 'Message unpinned' : 'Pinned message hidden', () => this.chat.pin(text));
  }

  private down(): void {
    const list = this.list()?.nativeElement;
    if (list) list.scrollTop = list.scrollHeight;
  }
}
