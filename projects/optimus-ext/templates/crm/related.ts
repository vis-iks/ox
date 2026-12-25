import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxInspectorSection } from 'optimus-ext/inspector-section';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { Book, idOf, kindOf } from './book';
import { Desk } from './desk';
import { Lines } from './lines';
import { LOOK } from './look';
import type { Contact, Deal, Ref } from './model';
import { Picture, RecordLink, StageTag } from './parts';
import { money, sum } from './words';

/** What belongs to a record: the products and people of a deal, the deals of a person, both for a company. */
@Component({
  selector: 'ox-crm-related',
  imports: [Button, Lines, OxInspectorSection, OxItemPicker, Picture, RecordLink, StageTag],
  template: `
    @if (deal(); as own) {
      <ox-inspector-section heading="What they buy" [count]="own.lines.length || null"><ox-crm-lines [deal]="own" /></ox-inspector-section>
      <ox-inspector-section heading="People" [count]="own.people.length || null">
        <ul>@for (person of people(); track person.id) { <li><ox-crm-picture class="small" [ref]="$any('person/' + person.id)" /><span class="grow"><a class="link cut block" [oxRecord]="$any('person/' + person.id)">{{ person.name }}</a><span class="muted small cut block">{{ person.role }}</span></span><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Take ' + person.name + ' off this deal'" title="Take off this deal" (onClick)="setPeople(own, without(own.people, person.id))" /></li> } @empty { <li class="muted small">Nobody yet. Who decides about it?</li> }</ul>
        <ox-item-picker label="Add somebody" icon="pi pi-plus" multiple creatable [items]="everybody()" [selected]="own.people" (selectedChange)="setPeople(own, $event)" (onCreate)="create(own, $event)" />
      </ox-inspector-section>
    } @else {
      <ox-inspector-section heading="Deals" [count]="deals().length || null">
        <ul>@for (own of deals(); track own.id) { <li><span class="grow"><a class="link cut block" [oxRecord]="$any('deal/' + own.id)">{{ own.title }}</a><span class="muted small number">{{ euros(own.value) }}</span></span><ox-crm-stage [id]="own.stage" /></li> } @empty { <li class="muted small">No deals yet.</li> }</ul>
        @if (worth(); as worth) { <p class="muted small">Bought for {{ euros(worth) }} so far.</p> }
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="New deal" (onClick)="desk.creating.set(company() ? { kind: 'deal', company: company() } : { kind: 'deal', person: id() })" />
      </ox-inspector-section>
      @if (company() || colleagues().length) {
        <ox-inspector-section [heading]="company() ? 'People' : 'At the same company'" [count]="colleagues().length || null">
          <ul>@for (person of colleagues(); track person.id) { <li><ox-crm-picture class="small" [ref]="$any('person/' + person.id)" /><span class="grow"><a class="link cut block" [oxRecord]="$any('person/' + person.id)">{{ person.name }}</a><span class="muted small cut block">{{ person.role }}</span></span></li> } @empty { <li class="muted small">Nobody yet.</li> }</ul>
          @if (company()) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="New person" (onClick)="desk.creating.set({ kind: 'person', company: company() })" /> }
        </ox-inspector-section>
      }
    }
  `,
  styles: [LOOK, `:host { display: block; --p-oxinspectorsection-heading-padding-x: 0; --p-oxinspectorsection-body-padding: 0 0 0.75rem; } ul { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.5rem; margin-bottom: 0.5rem; } li { display: flex; align-items: center; gap: 0.625rem; min-width: 0; } .block { display: block; }`],
})
export class Related {
  protected readonly desk = inject(Desk);
  private readonly book = inject(Book);
  readonly ref = input.required<Ref>();
  protected readonly euros = money;
  protected readonly id = computed(() => idOf(this.ref()));
  protected readonly deal = computed(() => (kindOf(this.ref()) === 'deal' ? this.book.deal(this.id()) : undefined));
  protected readonly company = computed(() => (kindOf(this.ref()) === 'company' ? this.id() : null));
  protected readonly people = computed(() => (this.deal()?.people ?? []).map((id) => this.book.person(id)).filter((own): own is Contact => !!own));
  /** The open ones first. */
  protected readonly deals = computed(() => [...this.book.dealsOf(this.ref())].sort((a, b) => Number(!!a.closed) - Number(!!b.closed) || b.made.localeCompare(a.made)));
  protected readonly worth = computed(() => sum(this.deals().filter(({ stage }) => this.desk.stage(stage).end === 'won').map(({ value }) => value)));
  protected readonly colleagues = computed(() => {
    const company = this.company() ?? this.book.person(this.id())?.company;
    return company ? this.book.peopleOf(company).filter(({ id }) => id !== this.id()) : [];
  });
  /** Those of the same company first. */
  protected readonly everybody = computed(() => {
    const own = this.deal()?.company;
    return [...this.book.people()].sort((a, b) => Number(b.company === own) - Number(a.company === own)).map(({ id, name, company }) => ({ id, label: name, detail: this.book.company(company)?.name }));
  });

  protected without(all: readonly string[], id: string): readonly string[] {
    return all.filter((own) => own !== id);
  }
  protected setPeople({ id }: Deal, people: readonly string[]): void {
    this.book.change([`deal/${id}`], { people });
  }
  protected create(deal: Deal, name: string): void {
    this.setPeople(deal, [...deal.people, this.book.addPerson({ name, company: deal.company })]);
  }
}
