import { Component, computed, inject, input, signal, viewChild } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { Message } from '@openng/optimus-ui/message';
import { OxInlineEdit } from 'optimus-ext/inline-edit';
import { Book, idOf, kindOf } from './book';
import { Composer, type Way } from './composer';
import { Desk } from './desk';
import { Facts } from './facts';
import { History } from './history';
import { LOOK } from './look';
import { MergeDialog } from './merge-dialog';
import type { Activity, Contact, Ref } from './model';
import { RECORDS } from './names';
import { Picture, StageTag } from './parts';
import { Related } from './related';
import { StageBar } from './stage-bar';
import { copyText, money, shortDay } from './words';

/** A deal, a person or a company: what you know, what you do, and what belongs to it. */
@Component({
  selector: 'ox-crm-record',
  imports: [Button, Composer, Facts, History, Menu, MergeDialog, Message, OxInlineEdit, Picture, Related, StageBar, StageTag],
  template: `
    @if (record(); as own) {
      <header class="line wrap">
        <ox-crm-picture class="large" [ref]="ref()" />
        <div class="grow name">
          <h2><ox-inline-edit ariaLabel="Name" [value]="title()" (onCommit)="rename('' + $event)" /></h2>
          <p class="line wrap muted small number">
            @if (deal(); as deal) { <span class="strong value">{{ euros(deal.value) }}</span>@if (deal.closed) { <ox-crm-stage [id]="deal.stage" /><span>{{ day(deal.closed) }}{{ deal.reason ? ', ' + deal.reason.toLowerCase() : '' }}</span> } @else if (deal.closes) { <span>expected {{ day(deal.closes) }}</span> } }
            @else { {{ subtitle() }} }
          </p>
        </div>
        <div class="line">
          @if (deal(); as deal) {
            @if (deal.closed) { <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-replay" label="Open again" (onClick)="reopen()" /> }
            @else {
              <p-button size="small" icon="pi pi-trophy" label="Won" (onClick)="desk.closing.set({ deal: deal.id, end: 'won' })" />
              <p-button size="small" severity="secondary" [outlined]="true" label="Lost" (onClick)="desk.closing.set({ deal: deal.id, end: 'lost' })" />
            }
          } @else {
            <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-envelope" label="Email" (onClick)="start('mail')" />
            <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-phone" label="Call" (onClick)="start('call')" />
          }
          <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-ellipsis-h" ariaLabel="More" title="More" (onClick)="more.toggle($event)" />
          <p-menu #more appendTo="body" [popup]="true" [model]="$any(items())" />
        </div>
      </header>
      @if (deal(); as deal) { <ox-crm-stages [deal]="deal" /> }
      @if (twin(); as twin) { <p-message severity="warn" icon="pi pi-users"><span class="line wrap"><span>{{ twin.name }} looks like the same person.</span><p-button size="small" severity="secondary" [outlined]="true" label="Compare them" (onClick)="merging.set(true)" /></span></p-message> }
      <div class="parts">
        <section class="facts" aria-label="What we know"><ox-crm-facts [ref]="ref()" [record]="own" /></section>
        <div class="main"><ox-crm-composer [ref]="ref()" /><ox-crm-history [ref]="ref()" (answer)="answer($event)" /></div>
        <aside class="side" aria-label="What belongs to it"><ox-crm-related [ref]="ref()" /></aside>
      </div>
      @if (twin(); as twin) { <ox-crm-merge [(visible)]="merging" [one]="person()!" [other]="twin" /> }
    }
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1.25rem; padding-bottom: 2rem; }
    header.line { gap: 0.75rem 1rem; }
    .name { flex-basis: 16rem; }
    .name > p { gap: 0.25rem 0.625rem; }
    .value { color: var(--p-text-color); }
    .parts { display: grid; grid-template: 'facts main side' auto / 17rem minmax(0, 1fr) 19rem; align-items: start; gap: 1.5rem; }
    .facts { grid-area: facts; }
    .main { grid-area: main; display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.5rem; }
    .side { grid-area: side; }
    @container (max-width: 72rem) { .parts { grid-template: 'main facts' auto 'main side' 1fr / minmax(0, 1fr) 18rem; } }
    @container (max-width: 48rem) { .parts { grid-template: 'facts' auto 'main' auto 'side' auto / minmax(0, 1fr); } }
  `],
})
export class RecordView {
  protected readonly desk = inject(Desk);
  protected readonly book = inject(Book);
  readonly ref = input.required<Ref>();
  protected readonly euros = money;
  protected readonly day = shortDay;
  protected readonly merging = signal(false);
  private readonly composer = viewChild(Composer);
  private readonly id = computed(() => idOf(this.ref()));
  private readonly kind = computed(() => kindOf(this.ref()));
  protected readonly deal = computed(() => (this.kind() === 'deal' ? this.book.deal(this.id()) : undefined));
  protected readonly person = computed(() => (this.kind() === 'person' ? this.book.person(this.id()) : undefined));
  protected readonly record = computed(() => this.deal() ?? this.person() ?? (this.kind() === 'company' ? this.book.company(this.id()) : undefined));
  protected readonly title = computed(() => this.book.nameOf(this.ref()));
  protected readonly subtitle = computed(() => {
    const [person, company] = [this.person(), this.book.company(this.id())];
    return (person ? [person.role, this.book.company(person.company)?.name] : [company?.industry, company?.city]).filter(Boolean).join(', ');
  });
  /** Somebody who is in the book twice. */
  protected readonly twin = computed<Contact | undefined>(() => (this.person() ? this.book.twins(this.person()!)[0] : undefined));
  protected readonly items = computed(() => [
    { label: 'Copy the link', icon: 'pi pi-link', command: () => void this.copy() },
    { separator: true },
    { label: `Delete this ${RECORDS[this.kind()].name.toLowerCase()}`, icon: 'pi pi-trash', command: () => this.book.remove([this.ref()]) },
  ]);

  start(way: Way): void {
    this.composer()?.start(way);
  }
  protected answer({ inbound, title }: Activity): void {
    if (inbound) this.composer()?.answer(inbound, title);
  }
  protected rename(name: string): void {
    if (name.trim()) this.book.change([this.ref()], this.kind() === 'deal' ? { title: name.trim() } : { name: name.trim() });
  }
  protected reopen(): void {
    const { id, reached, title } = this.deal()!;
    this.book.set([`deal/${id}`], { stage: reached }, `${title} is open again`);
  }
  private async copy(): Promise<void> {
    this.desk.say((await copyText(`${location.origin}/#/${this.ref()}`)) ? 'The link is copied' : 'The browser does not allow copying');
  }
}
