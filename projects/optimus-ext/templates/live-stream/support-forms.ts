import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { RadioButton } from '@openng/optimus-ui/radiobutton';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Channels, type Subscription, TIERS } from './channels';
import { Chat } from './chat';
import { FORM_STYLES } from './form-styles';
import { ME } from './model';
import { EMOTES } from './pictures';
import { Timers } from './timers';
import { View } from './view';

const money = (price: number): string => new Intl.NumberFormat('en', { style: 'currency', currency: 'EUR' }).format(price);

/** Supports a channel every month, or changes and stops that. */
@Component({
  selector: 'ox-live-stream-subscribe',
  imports: [ButtonModule, FormsModule, InputText, RadioButton],
  template: `
    <form (ngSubmit)="save()">
      @if (own(); as now) { <p>You have been a subscriber for {{ now.months }} {{ now.months === 1 ? 'month' : 'months' }}. Change it, or stop: then it goes on until the end of the month.</p> } @else { <p>You support {{ channel().name }} with a fixed amount every month. You can stop whenever you want.</p> }
      <div class="tiers" role="radiogroup" aria-label="How much">
        @for (item of tiers; track item.tier) {
          <label [class.on]="tier() === item.tier"><p-radiobutton name="tier" [value]="item.tier" [ngModel]="tier()" (ngModelChange)="tier.set($event)" /><span class="gives"><strong>{{ item.tier === 1 ? 'Friend' : item.tier === 2 ? 'Good friend' : 'Best friend' }}</strong><span class="hint">{{ item.gives }}</span></span><span class="price">{{ price(item.price) }}</span></label>
        }
      </div>
      <div class="emotes"><span class="hint">Your emotes</span>@for (emote of emotes; track emote.name) { <img [src]="emote.picture" [alt]="emote.name" [attr.title]="emote.name" /> }</div>
      @if (!own()) { <div class="field"><label for="subscribe-words">Something to say in the chat</label><input pInputText id="subscribe-words" name="words" autocomplete="off" maxlength="120" placeholder="Not needed" [ngModel]="words()" (ngModelChange)="words.set($event)" /></div> }
      <div class="foot">
        @if (own()) { <p-button class="stop" severity="danger" [text]="true" label="Stop" (onClick)="stop()" /> }
        <p-button severity="secondary" [text]="true" icon="pi pi-gift" label="Give instead" (onClick)="view.dialog.set({ kind: 'gift', channelId: channelId() })" />
        <p-button type="submit" [loading]="busy()" [disabled]="own()?.tier === tier()" [label]="own() ? 'Change' : 'Subscribe'" />
      </div>
    </form>
  `,
  styles: `
    ${FORM_STYLES}
    p { line-height: 1.5; }
    .tiers { display: grid; gap: 0.5rem; }
    .tiers label { display: flex; align-items: center; gap: 0.875rem; padding: 0.75rem 1rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); font-weight: 400; cursor: pointer; }
    .tiers label:hover { background: var(--p-content-hover-background); }
    .tiers .on { border-color: var(--p-primary-color); background: var(--p-highlight-background); }
    .gives { display: grid; flex: 1; }
    .price { font-weight: 600; font-variant-numeric: tabular-nums; }
    .emotes { display: flex; align-items: center; gap: 0.5rem; }
    .emotes span { margin-inline-end: auto; }
    img { width: 1.75rem; height: 1.75rem; }
    .stop { margin-inline-end: auto; }
  `,
})
export class SubscribeForm {
  private readonly channels = inject(Channels);
  private readonly chat = inject(Chat);
  private readonly timers = inject(Timers);
  protected readonly view = inject(View);
  readonly channelId = input.required<string>();
  readonly done = output<void>();
  protected readonly tiers = TIERS;
  protected readonly emotes = EMOTES.filter((emote) => emote.subscribers);
  protected readonly price = money;
  protected readonly channel = computed(() => this.channels.of(this.channelId()));
  protected readonly own = computed<Subscription | undefined>(() => this.channels.subscriptions()[this.channelId()]);
  protected readonly tier = linkedSignal<1 | 2 | 3>(() => this.own()?.tier ?? 1);
  protected readonly words = signal('');
  protected readonly busy = signal(false);

  protected save(): void {
    if (this.busy()) return;
    const had = Boolean(this.own());
    this.busy.set(true);
    this.timers.after(900, () => {
      this.busy.set(false);
      this.channels.subscribe(this.channelId(), this.tier());
      if (!had && this.channel().viewers) this.chat.celebrate(this.channelId(), ME, 'subscribed for the first time', this.words().trim());
      this.view.say(had ? 'Your subscription is changed' : `You support ${this.channel().name} now. Thank you!`);
      this.done.emit();
    });
  }

  protected stop(): void {
    this.view.undo(`Your subscription to ${this.channel().name} stops`, this.channels.subscribe(this.channelId(), null));
    this.done.emit();
  }
}

/** Gives subscriptions to people in the chat, or to one person. */
@Component({
  selector: 'ox-live-stream-gift',
  imports: [ButtonModule, FormsModule, InputText, SelectButton],
  template: `
    <form (ngSubmit)="save()">
      <p>Somebody gets a month of {{ channel().name }} from you: no ads, the emotes and the badge.</p>
      <p-selectbutton ariaLabel="For whom" name="for" [allowEmpty]="false" [options]="ways" [ngModel]="way()" (ngModelChange)="way.set($event)" />
      @if (way() === ways[0]) {
        <div class="field"><span class="label">How many</span><p-selectbutton ariaLabel="How many" name="count" optionLabel="label" optionValue="value" [allowEmpty]="false" [options]="counts" [ngModel]="count()" (ngModelChange)="count.set($event)" /></div>
      } @else {
        <div class="field"><label for="gift-name">Name</label><input pInputText id="gift-name" name="name" autocomplete="off" list="gift-people" [ngModel]="name()" (ngModelChange)="name.set($event)" /><datalist id="gift-people">@for (person of chat.people(); track person.name) { <option [value]="person.name"></option> }</datalist></div>
      }
      <div class="foot"><strong>{{ total() }}</strong><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="done.emit()" /><p-button type="submit" icon="pi pi-gift" label="Give" [loading]="busy()" [disabled]="way() === ways[1] && !name().trim()" /></div>
    </form>
  `,
  styles: `${FORM_STYLES} p { line-height: 1.5; } .foot strong { margin-inline-end: auto; font-size: 1.125rem; font-variant-numeric: tabular-nums; }`,
})
export class GiftForm {
  private readonly channels = inject(Channels);
  protected readonly chat = inject(Chat);
  private readonly timers = inject(Timers);
  private readonly view = inject(View);
  readonly channelId = input.required<string>();
  readonly done = output<void>();
  protected readonly ways = ['People in the chat', 'Somebody you know'];
  protected readonly counts = [1, 5, 10, 25].map((value) => ({ value, label: String(value) }));
  protected readonly way = signal(this.ways[0]);
  protected readonly count = signal(5);
  protected readonly name = signal('');
  protected readonly busy = signal(false);
  protected readonly channel = computed(() => this.channels.of(this.channelId()));
  protected readonly total = computed(() => money((this.way() === this.ways[0] ? this.count() : 1) * TIERS[0].price));

  protected save(): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.timers.after(900, () => {
      const many = this.way() === this.ways[0];
      const what = many ? `${this.count()} ${this.count() === 1 ? 'subscription' : 'subscriptions'}` : 'a subscription';
      if (this.channel().viewers) this.chat.celebrate(this.channelId(), ME, `gave ${what} to ${many ? 'the chat' : this.name().trim()}`);
      this.view.say(`You gave ${what}. That is kind of you`);
      this.done.emit();
    });
  }
}
