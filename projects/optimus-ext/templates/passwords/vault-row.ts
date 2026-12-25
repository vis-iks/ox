import { Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Acts } from './acts';
import { Checks } from './checks';
import { Filters } from './filters';
import { LOOK } from './look';
import type { Item } from './model';
import { KINDS } from './names';
import { Act, Picture, PlaceLink } from './parts';
import { Safe } from './safe';
import { count } from './words';

/** One line of the list: its picture (or a box to tick it), what it is, and the quickest things to copy. */
@Component({
  selector: 'ox-passwords-row',
  imports: [Act, Checkbox, FormsModule, Picture, PlaceLink],
  template: `
    @let own = item();
    <span class="start">
      <ox-passwords-picture [item]="own" />
      <p-checkbox [binary]="true" [ariaLabel]="'Pick ' + own.name" [ngModel]="picked()" [ngModelOptions]="{ standalone: true }" (click)="pick($event)" />
    </span>
    <a class="two-lines" [oxPlace]="{ page: 'vault', view: filters.view(), item: own.id }" [attr.aria-current]="open() ? 'true' : null">
      <span class="line top"><span class="cut name">{{ own.name }}</span>@if (own.favourite) { <i class="pi pi-star-fill" role="img" aria-label="Favourite"></i> }@if (leaked()) { <i class="pi pi-exclamation-triangle bad" role="img" aria-label="Leaked"></i> }@if (own.files.length) { <i class="pi pi-paperclip" role="img" aria-label="With a file"></i> }@if (own.again) { <i class="pi pi-lock" role="img" aria-label="Asks for the main password"></i> }</span>
      <span class="cut detail">{{ detail() }}</span>
    </a>
    <span class="acts">
      @if (own.removed) { <ox-passwords-act icon="pi pi-undo" [label]="'Put ' + own.name + ' back'" (press)="safe.restore([own.id])" /> }
      @else {
        @if (own.facts.user) { <ox-passwords-act icon="pi pi-user" [label]="'Copy the user name of ' + own.name" (press)="acts.copy(own, 'user')" /> }
        @if (own.facts.password && acts.sees(own)) { <ox-passwords-act icon="pi pi-key" [label]="'Copy the password of ' + own.name" (press)="acts.copy(own, 'password')" /> }
        @if (own.facts.number) { <ox-passwords-act icon="pi pi-copy" [label]="'Copy the number of ' + own.name" (press)="acts.copy(own, 'number')" /> }
      }
    </span>
  `,
  styles: [LOOK, `
    :host { position: relative; display: flex; align-items: center; gap: 0.75rem; box-sizing: border-box; min-height: 3.5rem; padding: 0.375rem 0.75rem; border-radius: var(--p-content-border-radius); }
    :host(:hover) { background: var(--p-content-hover-background); }
    :host(.open), :host(.picked) { background: var(--p-highlight-background); color: var(--p-highlight-color); }
    .start { position: relative; display: grid; place-items: center; }
    .start > * { grid-area: 1 / 1; }
    p-checkbox { z-index: 1; opacity: 0; }
    :host(:is(:hover, .picking)) p-checkbox, .start:focus-within p-checkbox { opacity: 1; }
    :host(:is(:hover, .picking)) ox-passwords-picture, .start:focus-within ox-passwords-picture { opacity: 0; }
    a { align-self: stretch; align-content: center; color: inherit; text-decoration: none; outline: none; }
    /* The whole line opens it; what can be pressed on its own lies on top. */
    a::after { content: ''; position: absolute; inset: 0; border-radius: inherit; }
    :host(:has(a:focus-visible)) { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: -1px; box-shadow: var(--p-focus-ring-shadow); }
    .name { font-weight: 500; }
    .top { gap: 0.375rem; }
    .top .pi { flex: none; color: var(--p-text-muted-color); font-size: 0.75rem; }
    .top .bad { color: var(--p-red-500); }
    .detail { color: var(--p-text-muted-color); font-size: 0.875rem; }
    :host(:is(.open, .picked)) :is(.detail, .top .pi:not(.bad)) { color: inherit; }
    .acts { position: absolute; z-index: 1; inset-inline-end: 0.5rem; display: flex; border-radius: var(--p-content-border-radius); background: var(--p-content-background); box-shadow: 0 0 0 1px var(--p-content-border-color); opacity: 0; pointer-events: none; }
    .acts:empty { display: none; }
    :host(:hover) .acts, .acts:focus-within { opacity: 1; pointer-events: auto; }
    @media (hover: none) { p-checkbox { opacity: 0; } .acts { display: none; } :host(.picking) p-checkbox { opacity: 1; } }
  `],
  host: { '[class.open]': 'open()', '[class.picked]': 'picked()', '[class.picking]': 'filters.picked().length > 0' },
})
export class VaultRow {
  protected readonly acts = inject(Acts);
  protected readonly filters = inject(Filters);
  protected readonly safe = inject(Safe);
  private readonly checks = inject(Checks);
  readonly item = input.required<Item>();
  readonly open = input(false);
  protected readonly picked = computed(() => this.filters.picked().includes(this.item().id));
  protected readonly leaked = computed(() => this.checks.of(this.item().id).includes('leaked'));
  protected readonly detail = computed(() => {
    const { kind, facts, sites, notes, removed, again } = this.item();
    if (removed) return `Gone for good in ${count(this.safe.daysLeft(this.item()), 'day')}`;
    const first = {
      login: facts.user || sites[0]?.address,
      card: [facts.brand, facts.number && `ends in ${facts.number.slice(-4)}`].filter(Boolean).join(', '),
      identity: facts.person,
      note: again ? 'Locked note' : notes.split('\n')[0],
      key: facts.print,
      passkey: facts.user,
    }[kind];
    return first || KINDS[kind].name;
  });

  protected pick(event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.filters.pick(this.item().id, event.shiftKey);
  }
}
