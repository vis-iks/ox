import { Component, computed, effect, inject, linkedSignal, untracked, viewChild } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { Chat } from './chat';
import { ChatText } from './chat-text';
import { Menus } from './menus';
import { BADGES, ME } from './model';
import { Face, Tool, timeOf } from './parts';
import { View } from './view';
import { Whispers } from './whispers';

/** Who somebody in the chat is, beside the name you pressed: what they said, and what you can do. */
@Component({
  selector: 'ox-live-stream-person',
  imports: [ButtonModule, ChatText, Face, OxFocusBack, Popover, Tool],
  template: `
    <p-popover #panel [ariaLabel]="'About ' + name()" (onHide)="hidden()">
      <div class="card">
        <div class="top"><ox-live-stream-face [name]="name()" size="3.25rem" /><span class="words"><strong>{{ name() }}</strong><span class="muted">{{ since() }}</span></span></div>
        @if (badges().length) {
          <div class="badges">@for (badge of badges(); track badge.label) { <span><i [class]="badge.icon" [style.color]="'var(--p-' + badge.color + '-500)'" aria-hidden="true"></i>{{ badge.label }}{{ badge === subscriber && voice().months ? ', ' + voice().months + (voice().months === 1 ? ' month' : ' months') : '' }}</span> }</div>
        }
        @if (silenced()) { <span class="quiet"><i class="pi pi-ban" aria-hidden="true"></i>May not write in this chat now</span> }
        @if (name() !== me) {
          <div class="buttons">
            <p-button size="small" icon="pi pi-envelope" label="Whisper" (onClick)="whispers.open(name())" />
            <p-button size="small" severity="secondary" icon="pi pi-at" label="Mention" [disabled]="chat.closed() !== null" (onClick)="menus.mention(name())" />
            <ox-live-stream-tool [icon]="followed() ? 'pi pi-heart-fill' : 'pi pi-heart'" [label]="followed() ? 'Stop following' : 'Follow'" [on]="followed()" (click)="follow()" />
            <ox-live-stream-tool icon="pi pi-ellipsis-v" label="More" (click)="more($event)" />
          </div>
          @if (menus.may(name())) {
            <div class="buttons">
              @if (silenced()) {
                <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-check" label="Let them write again" (onClick)="menus.release(name())" />
              } @else {
                <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-clock" label="Time out, 10 min" (onClick)="menus.silence(name(), 600, '10 minutes')" />
                <p-button size="small" severity="danger" [outlined]="true" icon="pi pi-ban" label="Ban" (onClick)="menus.silence(name(), never)" />
              }
            </div>
          }
        } @else {
          <p-button size="small" severity="secondary" icon="pi pi-user" label="Your channel" (onClick)="view.channel(me)" />
        }
        <div class="said">
          <span class="muted">{{ lines().length ? 'Said here' : 'Said nothing here yet' }}</span>
          @if (lines().length) {
            <ol>@for (line of lines(); track line.id) { <li><time>{{ time(line.at) }}</time>@if (line.deleted) { <em>message deleted</em> } @else { <ox-live-stream-text [text]="line.text" /> }</li> }</ol>
          }
        </div>
      </div>
    </p-popover>
  `,
  styles: `
    .card { display: grid; gap: 0.75rem; width: min(19rem, 80vw); }
    .top { display: flex; align-items: center; gap: 0.875rem; }
    .words { display: grid; min-width: 0; }
    strong { font-size: 1.125rem; overflow-wrap: anywhere; }
    .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }
    .badges { display: flex; flex-wrap: wrap; gap: 0.25rem 0.875rem; font-size: 0.875rem; }
    .badges span, .quiet { display: inline-flex; align-items: center; gap: 0.375rem; }
    .badges i, .quiet i { font-size: 0.8125rem; }
    .quiet { color: var(--p-orange-500); font-size: 0.875rem; }
    .buttons { display: flex; align-items: center; gap: 0.5rem; }
    .said { display: grid; gap: 0.375rem; padding-top: 0.75rem; border-top: 1px solid var(--p-content-border-color); }
    ol { display: grid; gap: 0.25rem; max-height: 9rem; margin: 0; padding: 0; overflow-y: auto; font-size: 0.875rem; line-height: 1.5; list-style: none; }
    time { margin-inline-end: 0.5rem; color: var(--p-text-muted-color); font-variant-numeric: tabular-nums; }
    em { color: var(--p-text-muted-color); }
  `,
})
export class UserCard {
  protected readonly chat = inject(Chat);
  protected readonly view = inject(View);
  protected readonly menus = inject(Menus);
  protected readonly whispers = inject(Whispers);
  private readonly panel = viewChild.required(Popover);
  protected readonly me = ME;
  protected readonly never = Infinity;
  protected readonly time = timeOf;
  protected readonly subscriber = BADGES.subscriber;
  protected readonly name = linkedSignal<string | undefined, string>({ source: () => this.view.person()?.name, computation: (name, last) => name ?? last?.value ?? ME });
  protected readonly voice = computed(() => this.chat.voice(this.name()));
  protected readonly badges = computed(() => this.voice().badges.map((badge) => BADGES[badge]));
  protected readonly lines = computed(() => this.chat.linesOf(this.name()).slice(-20).reverse());
  protected readonly silenced = computed(() => this.chat.silenced()[this.name()] !== undefined && this.chat.isSilenced(this.name()));
  protected readonly followed = computed(() => this.whispers.friends().has(this.name()));
  /** Your server knows this; here it comes from the name. */
  protected readonly since = computed(() => (this.name() === ME ? 'This is you' : `Follows since ${2019 + (this.name().length % 7)}`));

  constructor() {
    effect(() => {
      const person = this.view.person();
      untracked(() => {
        const panel = this.panel();
        panel.hide();
        // After the click that asked for it, which would close it again.
        if (person) setTimeout(() => panel.show(null, person.at));
      });
    });
  }

  protected hidden(): void {
    if (!this.panel().overlayVisible) this.view.person.set(null);
  }

  protected follow(): void {
    const name = this.name();
    const on = !this.followed();
    this.whispers.befriend(name);
    this.view.undo(on ? `You follow ${name}` : `You no longer follow ${name}`, () => this.whispers.befriend(name));
  }

  protected more(event: Event): void {
    this.view.menu.set({ items: [...this.menus.moderation(this.name()), { label: 'Report', icon: 'pi pi-flag', command: () => this.view.dialog.set({ kind: 'report', name: this.name() }) }], at: event.currentTarget as HTMLElement });
  }
}
