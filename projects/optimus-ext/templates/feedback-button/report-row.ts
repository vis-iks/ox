import { Component, computed, inject, input } from '@angular/core';
import { Tag } from '@openng/optimus-ui/tag';
import { LOOK } from './look';
import type { Received } from './model';
import { Reports, personOf, stateOf } from './reports';
import { KINDS } from './widget/questions';
import { since } from './widget/words';

/** What you see of a report in a list and on the board. */
@Component({
  selector: 'ox-feedback-report-row',
  imports: [Tag],
  template: `
    <span class="line top"><i [class]="kind().icon" [attr.aria-label]="kind().name" role="img"></i><span class="title" [class.strong]="own().unread">{{ own().title }}</span>@if (own().unread) { <span class="dot" role="img" aria-label="New"></span> }</span>
    <span class="line small muted facts">
      <span class="cut">{{ person(own().by).name }}@if (state()) {, {{ since(own().at) }}}</span>
      <span class="grow"></span>
      @if (own().pictures.length) { <i class="pi pi-image" role="img" aria-label="With a picture"></i> }
      @if (talks()) { <span class="many"><i class="pi pi-comment" aria-hidden="true"></i>{{ talks() }}<span class="sr">answers</span></span> }
      @if (wanted() > 1) { <span class="many" [title]="wanted() + ' people'"><i class="pi pi-users" aria-hidden="true"></i>{{ wanted() }}<span class="sr">people</span></span> }
    </span>
    @if (state() && own().state !== 'new') { <p-tag [severity]="stateOf(own().state).tone" [value]="stateOf(own().state).name" /> }
  `,
  styles: [LOOK, `
    :host { display: grid; justify-items: start; gap: 0.375rem; min-width: 0; text-align: start; }
    .top { align-items: flex-start; width: 100%; }
    .top > i { flex: none; margin-top: 0.1875rem; color: var(--p-text-muted-color); }
    .title { flex: 1; min-width: 0; overflow-wrap: anywhere; }
    .dot { flex: none; width: 0.5rem; height: 0.5rem; margin-top: 0.4375rem; border-radius: 50%; background: var(--p-primary-color); }
    .facts { box-sizing: border-box; width: 100%; padding-inline-start: 1.5rem; }
    .many { display: flex; align-items: center; gap: 0.25rem; font-variant-numeric: tabular-nums; }
    .facts i { font-size: 0.8125rem; }
    p-tag { margin-inline-start: 1.5rem; }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  `],
})
export class ReportRow {
  readonly own = input.required<Received>();
  /** On the board the column says it. */
  readonly state = input(true);
  private readonly reports = inject(Reports);
  protected readonly kind = computed(() => KINDS[this.own().kind]);
  protected readonly wanted = computed(() => this.reports.wanted(this.own()).length);
  protected readonly talks = computed(() => this.own().talk.filter(({ inside }) => !inside).length);
  protected readonly person = personOf;
  protected readonly stateOf = stateOf;
  protected readonly since = since;
}
