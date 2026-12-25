import { Component, Directive, booleanAttribute, computed, inject, input } from '@angular/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Tag } from '@openng/optimus-ui/tag';
import { OxNameColor } from 'optimus-ext/name-color';
import { OxPersonAvatar, type PersonAvatarSize } from 'optimus-ext/person-avatar';
import { Book, kindOf } from './book';
import { Desk } from './desk';
import { Log } from './log';
import type { Deal, Ref, Standing } from './model';
import { ACTIVITIES, STANDINGS } from './names';
import { dayWord, today } from './words';

/** A link that opens a record. With a router this is your `routerLink`. */
@Directive({ selector: 'a[oxRecord]', host: { '[attr.href]': "'#/' + oxRecord()", '(click)': 'go($event)' } })
export class RecordLink {
  private readonly desk = inject(Desk);
  readonly oxRecord = input.required<Ref>();

  protected go(event: MouseEvent): void {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    this.desk.open(this.oxRecord());
  }
}

/** Who of the team it belongs to, or an empty place. */
@Component({
  selector: 'ox-crm-seller',
  imports: [OxPersonAvatar],
  template: `<ox-person-avatar [decorative]="!alone()" [name]="name()" [size]="size()" />`,
  styles: `:host { display: inline-flex; flex: none; }`,
})
export class SellerFace {
  private readonly desk = inject(Desk);
  readonly id = input.required<string | null>();
  readonly size = input<PersonAvatarSize>('normal');
  /** Without the name beside it: a screen reader says it, and it shows on hover. */
  readonly alone = input(false, { transform: booleanAttribute });
  protected readonly name = computed(() => (this.id() ? this.desk.seller(this.id()).name : null));
}

/** The picture of a record: round for a person, square for a company, a bag for a deal. */
@Component({
  selector: 'ox-crm-picture',
  imports: [Avatar, OxNameColor],
  template: `
    @if (kind() === 'deal') { <p-avatar class="deal" icon="pi pi-briefcase" /> }
    @else { <p-avatar [shape]="kind() === 'person' ? 'circle' : 'square'" [label]="letters()" [oxNameColor]="name()" /> }
  `,
  styles: `
    :host { display: inline-flex; flex: none; --p-avatar-font-size: 0.8125rem; }
    :host(.small) { --p-avatar-width: 1.5rem; --p-avatar-height: 1.5rem; --p-avatar-font-size: 0.6875rem; --p-avatar-icon-size: 0.75rem; }
    :host(.large) { --p-avatar-width: 3rem; --p-avatar-height: 3rem; --p-avatar-font-size: 1.125rem; --p-avatar-icon-size: 1.25rem; }
    .deal { background: var(--p-highlight-background); color: var(--p-highlight-color); }
  `,
  host: { 'aria-hidden': 'true' },
})
export class Picture {
  private readonly book = inject(Book);
  readonly ref = input.required<Ref>();
  protected readonly kind = computed(() => kindOf(this.ref()));
  protected readonly name = computed(() => this.book.nameOf(this.ref()));
  protected readonly letters = computed(() => this.name().split(/\s+/).filter((word) => /^\p{L}/u.test(word)).slice(0, 2).map((word) => word[0].toUpperCase()).join(''));
}

/** The step a deal is in. */
@Component({ selector: 'ox-crm-stage', imports: [Tag], template: `<p-tag [severity]="severity()" [value]="stage().name" />`, styles: `:host { display: inline-flex; } p-tag { --p-tag-font-weight: 500; --p-tag-font-size: 0.8125rem; white-space: nowrap; }` })
export class StageTag {
  private readonly desk = inject(Desk);
  readonly id = input.required<string>();
  protected readonly stage = computed(() => this.desk.stage(this.id()));
  protected readonly severity = computed(() => { const { end, chance } = this.stage(); return end === 'won' ? 'success' : end === 'lost' ? 'danger' : chance < 20 ? 'secondary' : 'info'; });
}

@Component({ selector: 'ox-crm-standing', imports: [Tag], template: `<p-tag [severity]="look().severity" [value]="look().name" />`, styles: `:host { display: inline-flex; } p-tag { --p-tag-font-weight: 500; --p-tag-font-size: 0.8125rem; white-space: nowrap; }` })
export class StandingTag {
  readonly standing = input.required<Standing>();
  protected readonly look = computed(() => STANDINGS[this.standing()]);
}

/** What is planned for a deal, and in red when it is late or when there is nothing at all. */
@Component({
  selector: 'ox-crm-next',
  template: `
    @if (next(); as own) { <i [class]="kinds[own.kind].icon" [class.late]="late()" role="img" [attr.aria-label]="text()" [title]="text()"></i> }
    @else { <i class="pi pi-exclamation-triangle none" role="img" aria-label="Nothing planned" title="Nothing planned"></i> }
  `,
  styles: `:host { display: inline-flex; flex: none; color: var(--p-text-muted-color); } .late { color: var(--p-red-500); } .none { color: var(--p-orange-500); }`,
})
export class NextMark {
  private readonly log = inject(Log);
  readonly deal = input.required<Deal>();
  protected readonly kinds = ACTIVITIES;
  protected readonly next = computed(() => this.log.next(`deal/${this.deal().id}`));
  protected readonly late = computed(() => !!this.next() && this.next()!.due!.slice(0, 10) < today());
  protected readonly text = computed(() => `${dayWord(this.next()!.due!)}: ${this.next()!.title}`);
}
