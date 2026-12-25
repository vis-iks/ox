import { Component, computed, inject, input, linkedSignal, viewChild } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { Message } from '@openng/optimus-ui/message';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Acts } from './acts';
import { CardPicture, daysToEnd } from './card-picture';
import { Clip } from './clip';
import { CodeView } from './code-view';
import { FactRow } from './fact-row';
import { Frame } from './frame';
import { ItemFiles } from './item-files';
import { ItemOld } from './item-old';
import { ItemSites } from './item-sites';
import { ItemTrouble } from './item-trouble';
import { LOOK } from './look';
import type { FactId, Item, OwnField } from './model';
import { type Fact, KINDS } from './names';
import { Act, Picture, PlaceLink } from './parts';
import { Safe } from './safe';
import { Sharing } from './sharing';
import { StrengthBar } from './strength-bar';
import { count, firstName, shortDay } from './words';

/** One thing you keep, with all of it. The keys: `s` shows the password, `p`, `u` and `o` copy. */
@Component({
  selector: 'ox-passwords-item',
  imports: [Act, Button, CardPicture, CodeView, FactRow, ItemFiles, ItemOld, ItemSites, ItemTrouble, Menu, Message, OxTimeAgo, Picture, PlaceLink, StrengthBar],
  template: `
    @let own = item();
    <header class="head">
      <ox-passwords-act class="back" icon="pi pi-arrow-left" label="Back to the list" (press)="frame.close()" />
      <ox-passwords-picture class="large" [item]="own" />
      <div class="grow name">
        <h2>{{ own.name }}</h2>
        <p class="line wrap small muted"><span class="line"><i [class]="kind().icon" aria-hidden="true"></i>{{ kind().name }}</span><a class="link line" [oxPlace]="{ page: 'vault', view: $any('vault:' + own.vault), item: own.id }"><i [class]="vault().icon" aria-hidden="true"></i>{{ vault().name }}</a>@if (folder(); as folder) { <a class="link line" [oxPlace]="{ page: 'vault', view: $any('folder:' + folder.id), item: own.id }"><i class="pi pi-folder" aria-hidden="true"></i>{{ folder.name }}</a> }</p>
      </div>
      <div class="line buttons">
        @if (!own.removed) {
          <ox-passwords-act [icon]="own.favourite ? 'pi pi-star-fill' : 'pi pi-star'" [label]="own.favourite ? 'Take off favourites' : 'Add to favourites'" (press)="safe.star([own.id], !own.favourite)" />
          @if (may()) { <p-button size="small" icon="pi pi-pencil" label="Change" (onClick)="acts.edit(own)" /> }
        }
        <ox-passwords-act icon="pi pi-ellipsis-h" label="More" (press)="more.toggle($event)" />
        <p-menu #more appendTo="body" [popup]="true" [model]="items()" />
      </div>
    </header>

    @if (own.removed) { <p-message severity="secondary" icon="pi pi-trash"><span class="line wrap"><span>In the bin. Gone for good in {{ days() }}.</span>@if (may()) { <p-button size="small" severity="secondary" [outlined]="true" label="Put back" (onClick)="safe.restore([own.id])" /> }</span></p-message> }
    @else { <ox-passwords-trouble [item]="own" /> }
    @if (ending(); as text) { <p-message severity="warn" icon="pi pi-calendar-times">{{ text }}</p-message> }

    @if (own.kind === 'card') { <ox-passwords-card [name]="own.name" [facts]="own.facts" [shown]="open('number')" /> }
    @if (facts().length) {
      <section class="box facts" [attr.aria-label]="kind().name">
        @for (fact of facts(); track fact.id) {
          @if (fact.id === 'code') {
            <ox-passwords-fact label="Code that changes" [blocked]="blocked()" (copy)="acts.copyCode(own)" [value]="''">@if (!blocked()) { <ox-passwords-code [secret]="own.facts.code!" /> }</ox-passwords-fact>
          } @else {
            <ox-passwords-fact [label]="fact.name" [value]="own.facts[fact.id]!" [secret]="!!fact.secret" [mono]="!!fact.mono" [area]="!!fact.area" [blocked]="fact.secret ? blocked() : null" [shown]="open(fact.id)" (show)="show(fact.id, $event)" (enlarge)="enlarge(fact)" (copy)="acts.copy(own, fact.id)">
              @if (fact.id === 'password' && !blocked()) { <ox-passwords-strength [password]="own.facts.password!" /> }
            </ox-passwords-fact>
          }
        }
      </section>
    }
    @if (address(); as lines) { <p-button class="address" size="small" severity="secondary" [outlined]="true" icon="pi pi-map-marker" label="Copy the whole address" (onClick)="clip.copy(lines, 'Address')" /> }
    @if (own.kind === 'passkey') { <p class="muted small">A passkey signs you in without a password. The key itself never leaves the vault, so there is nothing to copy or to steal.</p> }

    @if (own.sites.length) { <ox-passwords-sites [item]="own" /> }
    @if (own.own.length) {
      <section class="box facts" aria-label="Your own fields">
        <header><h3 class="grow">Your own fields</h3></header>
        @for (field of own.own; track $index) {
          @if (field.type === 'check') { <div class="row"><span class="two-lines"><span class="muted small">{{ field.name }}</span><span class="line"><i [class]="field.value === 'yes' ? 'pi pi-check' : 'pi pi-minus'" aria-hidden="true"></i>{{ field.value === 'yes' ? 'Yes' : 'No' }}</span></span></div> }
          @else { <ox-passwords-fact [label]="field.name" [value]="field.value" [secret]="field.type === 'secret'" [mono]="field.type === 'secret'" [blocked]="field.type === 'secret' ? blocked() : null" [shown]="open('own-' + $index)" (show)="show('own-' + $index, $event)" (enlarge)="enlargeOwn(field)" (copy)="copyOwn(field)" /> }
        }
      </section>
    }
    @if (own.notes) {
      <section class="box" aria-label="Notes">
        <header><h3 class="grow">Notes</h3>@if (!closed()) { <ox-passwords-act icon="pi pi-copy" label="Copy the notes" (press)="clip.copy(own.notes, 'Note')" /> }</header>
        @if (closed()) { <p class="note line wrap"><span class="muted grow">Asks for your main password.</span><p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-eye" label="Show" (onClick)="show('notes', true)" /></p> }
        @else { <p class="note">{{ own.notes }}</p> }
      </section>
    }
    @if (own.files.length || (may() && !own.removed)) { <ox-passwords-files [item]="own" /> }
    @if (own.old.length && acts.sees(own)) { <ox-passwords-old [item]="own" /> }
    <dl class="muted small">
      <div><dt>Added</dt><dd><ox-time-ago [at]="own.made" /></dd></div>
      <div><dt>Changed</dt><dd><ox-time-ago [at]="own.changed" />@if (vault().circle) { by {{ who() }} }</dd></div>
      @if (own.facts.password) { <div><dt>Password since</dt><dd>{{ day(own.since) }}</dd></div> }
      <div><dt>Used</dt><dd>@if (own.used; as at) { <ox-time-ago [at]="at" /> } @else { Never }</dd></div>
    </dl>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1rem; box-sizing: border-box; width: 100%; max-width: 46rem; margin-inline: auto; padding: 1.25rem 1.5rem 5rem; }
    .head { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }
    .name { flex-basis: 9rem; }
    .name p { gap: 0.125rem 0.875rem; }
    .name i { font-size: 0.8125rem; }
    .buttons { gap: 0.25rem; }
    .back { display: none; }
    .facts > * + *:not(header) { border-top: 1px solid var(--p-content-border-color); }
    .facts > header + * { border-top: 0; }
    ox-passwords-strength { max-width: 18rem; margin-top: 0.375rem; }
    .note { padding: 0.875rem 1rem; line-height: 1.6; overflow-wrap: anywhere; white-space: pre-wrap; }
    .address { justify-self: start; }
    dl { display: flex; flex-wrap: wrap; gap: 0.5rem 2rem; }
    dt { display: inline; margin-inline-end: 0.375rem; }
    dd { display: inline; color: var(--p-text-color); }
    @container ox-passwords (max-width: 44rem) { .back { display: inline-flex; margin-inline-start: -0.5rem; } }
    @media (max-width: 40rem) { :host { padding: 1rem 1rem 5rem; } }
  `],
})
export class ItemView {
  protected readonly acts = inject(Acts);
  protected readonly clip = inject(Clip);
  protected readonly frame = inject(Frame);
  protected readonly safe = inject(Safe);
  private readonly sharing = inject(Sharing);
  readonly item = input.required<Item>();
  protected readonly more = viewChild.required(Menu);
  protected readonly day = shortDay;
  protected readonly kind = computed(() => KINDS[this.item().kind]);
  protected readonly facts = computed(() => this.kind().facts.filter(({ id }) => this.item().facts[id]));
  protected readonly vault = computed(() => this.sharing.vault(this.item().vault));
  protected readonly folder = computed(() => this.safe.folder(this.item().folder));
  protected readonly may = computed(() => this.sharing.may(this.item(), 'change'));
  protected readonly who = computed(() => firstName(this.sharing.nameOf(this.item().by)));
  protected readonly items = computed<MenuItem[]>(() => this.acts.menu(this.item(), true));
  protected readonly days = computed(() => count(this.safe.daysLeft(this.item()), 'day'));
  /** Why the hidden parts stay hidden for you. */
  protected readonly blocked = computed(() => (this.acts.sees(this.item()) ? null : `Only to fill in. ${firstName(this.sharing.keeper(this.item().vault))} can see it`));
  /** Apart, so that a change of the item itself does not cover everything again. */
  private readonly id = computed(() => this.item().id);
  /** What is shown now; another item begins with everything covered. */
  private readonly shown = linkedSignal<string, ReadonlySet<string>>({ source: this.id, computation: () => new Set() });
  /** A note that asks for the main password first. */
  protected readonly closed = computed(() => this.item().again && !this.open('notes'));
  protected readonly ending = computed(() => {
    const left = this.item().removed ? null : daysToEnd(this.item().facts.ends ?? '');
    return left === null || left > 60 ? null : left < 0 ? 'This card has ended.' : `This card ends in ${count(left, 'day')}.`;
  });
  protected readonly address = computed(() => {
    const { person, street, postcode, city, country } = this.item().facts;
    return street ? [person, street, [postcode, city].filter(Boolean).join(' '), country].filter(Boolean).join('\n') : null;
  });

  protected open(id: string): boolean {
    return this.shown().has(id);
  }
  protected show(id: string, on: boolean): void {
    const set = () => this.shown.update((all) => new Set(on ? [...all, id] : [...all].filter((own) => own !== id)));
    if (on) this.acts.secretly(this.item(), set);
    else set();
  }
  /** Shows or hides what matters most in it, for the `s` key. */
  toggle(): void {
    const id = this.item().kind === 'note' ? 'notes' : (this.facts().find(({ secret, id }) => secret && id !== 'code')?.id ?? '');
    if (id) this.show(id, !this.open(id));
  }
  protected enlarge({ id, name, secret }: Fact): void {
    const large = () => this.frame.large.set({ title: `${name} of ${this.item().name}`, text: this.item().facts[id as FactId]! });
    if (secret) this.acts.secretly(this.item(), large);
    else large();
  }
  protected enlargeOwn({ name, value }: OwnField): void {
    this.acts.secretly(this.item(), () => this.frame.large.set({ title: name, text: value }));
  }
  protected copyOwn({ name, value, type }: OwnField): void {
    if (type === 'secret') this.acts.secretly(this.item(), () => void this.clip.copy(value, name, true));
    else void this.clip.copy(value, name);
  }
}
