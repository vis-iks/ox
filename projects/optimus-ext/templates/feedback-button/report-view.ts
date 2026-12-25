import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Select } from '@openng/optimus-ui/select';
import { OxPropertyList, type PropertySection } from 'optimus-ext/property-list';
import { PEOPLE, STATES } from './data';
import { LOOK } from './look';
import type { Received } from './model';
import { PictureDialog } from './picture-dialog';
import { ReportDoubles } from './report-doubles';
import { ReportTalk } from './report-talk';
import { Reports, personOf } from './reports';
import type { Picture } from './widget/model';
import { PictureView } from './widget/picture-view';
import { KINDS, inWords } from './widget/questions';
import { count, fullDate, since, sizeOf } from './widget/words';

/** One report: what was said and shown, what came along, who looks after it, and the talk about it. */
@Component({
  selector: 'ox-feedback-report',
  imports: [FormsModule, OxPropertyList, PictureDialog, PictureView, ReportDoubles, ReportTalk, Select],
  template: `
    <header>
      <p class="line small muted"><i [class]="kind().icon" aria-hidden="true"></i>{{ kind().name }}, number {{ own().number }}</p>
      <h2>{{ own().title }}</h2>
      <p class="muted"><time [attr.datetime]="own().at" [title]="fullDate(own().at)">{{ person(own().by).name }}, {{ since(own().at) }}</time>@if (wanted().length > 1) { <span [title]="names()">. {{ own().kind === 'problem' ? count(wanted().length - 1, 'other has', 'others have') : count(wanted().length - 1, 'other wants', 'others want') }} the same</span> }</p>
      <div class="line wrap">
        <p-select size="small" appendTo="body" ariaLabel="State" [options]="$any(states)" optionLabel="name" optionValue="id" [ngModel]="own().state" (ngModelChange)="reports.move(own().id, $event)" />
        <p-select size="small" appendTo="body" ariaLabel="Looked after by" placeholder="Nobody looks after it" [showClear]="true" [options]="$any(team)" optionLabel="name" optionValue="id" [ngModel]="own().who" (ngModelChange)="reports.give(own().id, $event)" />
      </div>
    </header>
    <dl>
      @for (said of answers(); track said.id) { <div><dt class="muted small">{{ said.label }}</dt><dd>{{ said.text }}</dd></div> }
    </dl>
    @for (picture of own().pictures; track picture.id) { <button type="button" class="picture" [class.tall]="picture.height > picture.width" [attr.aria-label]="'Look closer at ' + picture.name" (click)="near.set(picture)"><ox-feedback-picture [picture]="picture" /></button> }
    @for (file of own().files; track file.id) { <a class="line file" [href]="file.src" [download]="file.name"><i class="pi pi-paperclip" aria-hidden="true"></i><span class="cut">{{ file.name }}</span><span class="muted small">{{ size(file.size) }}</span></a> }
    <ox-feedback-talk [own]="own()" />
    <ox-feedback-doubles [own]="own()" />
    @if (facts()[0].items.length) { <section class="stack"><h3>Came along with it</h3><ox-property-list labelWidth="9rem" [sections]="facts()" />@if (errors(); as lines) { <pre>{{ lines.join('\\n') }}</pre> }</section> }
    <ox-feedback-picture-dialog [(picture)]="near" />
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1.5rem; max-width: 46rem; }
    header { display: grid; gap: 0.375rem; }
    header .wrap { margin-top: 0.5rem; }
    p-select { min-width: 11rem; }
    dl { display: grid; gap: 0.875rem; }
    dd { white-space: pre-line; overflow-wrap: anywhere; }
    .picture { display: block; box-sizing: border-box; width: min(34rem, 100%); padding: 0; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: none; overflow: hidden; cursor: zoom-in; }
    .picture.tall { width: 14rem; }
    .picture:focus-visible, .file:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .file { width: fit-content; max-width: 100%; color: inherit; }
    .stack { gap: 0.5rem; }
    pre { margin: 0; padding: 0.75rem; border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); font-size: 0.8125rem; white-space: pre-wrap; overflow-wrap: anywhere; }
  `],
})
export class ReportView {
  readonly own = input.required<Received>();
  protected readonly reports = inject(Reports);
  protected readonly states = STATES;
  protected readonly team = PEOPLE.filter(({ team }) => team);
  protected readonly near = signal<Picture | null>(null);
  protected readonly kind = computed(() => KINDS[this.own().kind]);
  protected readonly wanted = computed(() => this.reports.wanted(this.own()));
  protected readonly names = computed(() => this.wanted().map((id) => personOf(id).name).join(', '));
  protected readonly answers = computed(() => {
    const { answers, part, title } = this.own();
    return this.kind().questions.map((own) => ({ id: own.id, label: own.label, text: own.type === 'part' ? (part?.name ?? '') : inWords(own, answers) })).filter(({ id, text }) => text && !(id === this.kind().names && text.replace(/\.$/, '') === title));
  });
  protected readonly facts = computed<readonly PropertySection[]>(() => {
    const { facts, mail, part } = this.own();
    return [{ items: [...(mail ? [{ label: 'Mail', value: mail, copyable: true }] : []), ...facts.filter(({ lines }) => !lines).map(({ name, value }) => ({ label: name, value })), ...(part ? [{ label: 'Part of the page', value: part.path, kind: 'mono' as const }] : [])] }];
  });
  protected readonly errors = computed(() => this.own().facts.find(({ lines }) => lines)?.lines);
  protected readonly person = personOf;
  protected readonly count = count;
  protected readonly since = since;
  protected readonly fullDate = fullDate;
  protected readonly size = sizeOf;

  constructor() {
    effect(() => {
      const { id } = this.own();
      untracked(() => this.reports.read(id));
    });
  }
}
