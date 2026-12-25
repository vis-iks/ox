import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { OxDatetimePicker } from 'optimus-ext/datetime-picker';
import { Card } from './card';
import { DealList } from './deal-list';
import { Editor } from './editor';
import { Journal } from './journal';
import { LOOK } from './look';
import type { Person, Talk } from './model';
import { MOODS } from './names';
import { Office } from './office';
import { Face } from './parts';
import { Staff } from './staff';
import { dayFromNow, dayWord, firstName, isoDay, toDate } from './words';

const FACES = ['', '😞', '🙁', '😐', '🙂', '😄'];

/** The talk that comes: both put on it what they want to talk about, and write down here what they said and agreed. */
@Component({
  selector: 'ox-hrm-talk',
  imports: [Button, Card, Checkbox, DatePicker, DealList, Editor, Face, FormsModule, InputText, OxDatetimePicker, Select],
  template: `
    @let own = talk();
    <ox-hrm-card flush [title]="'Next talk: ' + word(own.at)">
      <ox-datetime-picker acts class="when" ariaLabel="When you talk" [clearable]="false" [ngModel]="own.at" (ngModelChange)="$event && journal.change(own.id, { at: $event })" />
      <p-button acts size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" ariaLabel="Take this talk off" title="Take this talk off" (onClick)="journal.remove(own.id)" />
      <section>
        <h4>To talk about</h4>
        <ul>
          @for (point of own.points; track point.id) {
            <li><p-checkbox [binary]="true" [inputId]="'point-' + point.id" [ngModel]="point.done" (ngModelChange)="journal.tick(own.id, point.id, $event)" /><label class="grow" [class.done]="point.done" [for]="'point-' + point.id">{{ point.text }}</label><ox-hrm-face size="small" [id]="point.by" [attr.title]="staff.person(point.by).name" />@if (point.by === office.viewer()) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Delete ' + point.text" title="Delete" (onClick)="journal.drop(own.id, point.id)" /> }</li>
          }
        </ul>
        <form class="line" (ngSubmit)="add()"><input pInputText pSize="small" class="grow" name="point" autocomplete="off" aria-label="Something to talk about" [placeholder]="'What do you want to talk about? ' + other() + ' sees it too'" [ngModel]="point()" (ngModelChange)="point.set($event)" /><p-button size="small" type="submit" severity="secondary" [outlined]="true" label="Add" [disabled]="!point().trim()" /></form>
      </section>
      <section>
        <h4 id="hrm-mood">{{ self() ? 'How is work for you?' : 'How is work for ' + first() + '?' }}</h4>
        <div class="line moods" role="radiogroup" aria-labelledby="hrm-mood">
          @for (mood of moods; track mood) { <button type="button" role="radio" [attr.aria-checked]="own.mood === mood" [attr.tabindex]="mood === (own.mood ?? 1) ? 0 : -1" [attr.aria-label]="words[mood]" [title]="words[mood]" (click)="journal.change(own.id, { mood })" (keydown)="move($event)"><span aria-hidden="true">{{ faces[mood] }}</span></button> }
          @if (own.mood) { <span class="small muted">{{ words[own.mood] }}</span> }
        </div>
      </section>
      <section>
        <h4>What you said</h4>
        <ox-hrm-editor [key]="'talk-' + own.id" label="What you said" placeholder="Both of you can read this. Type @ for a colleague." [start]="own.notes" />
      </section>
      <section>
        <h4>What you agreed</h4>
        @if (deals().length) { <ox-hrm-deals editable [deals]="deals()" /> }
        <form class="line wrap" (ngSubmit)="agree()">
          <input pInputText pSize="small" class="grow deal" name="deal" autocomplete="off" aria-label="What you agree on" placeholder="What will somebody do?" [ngModel]="deal()" (ngModelChange)="deal.set($event)" />
          <p-select size="small" name="owner" appendTo="body" ariaLabel="Who does it" optionLabel="name" optionValue="id" [options]="$any(both())" [ngModel]="owner() ?? office.viewer()" (ngModelChange)="owner.set($event)" />
          <p-datepicker class="day" size="small" name="due" appendTo="body" dateFormat="d M" ariaLabel="Until when" [ngModel]="due()" (ngModelChange)="due.set($event)" />
          <p-button size="small" type="submit" severity="secondary" [outlined]="true" label="Add" ariaLabel="Add what you agree on" [disabled]="!deal().trim() || !due()" />
        </form>
      </section>
      <section class="own">
        <h4><i class="pi pi-lock" aria-hidden="true"></i>Only for you</h4>
        <ox-hrm-editor [key]="'secret-' + own.id" label="A note only you can read" placeholder="Nobody else can read this" [start]="own.secret[office.viewer()] ?? ''" />
      </section>
      <footer><span class="small muted grow">{{ left() ? left() + ' not talked about yet: goes to the next talk' : '' }}</span><p-button size="small" icon="pi pi-check" label="We talked" (onClick)="finish()" /></footer>
    </ox-hrm-card>
  `,
  styles: [LOOK, `
    :host { display: block; }
    .when { width: 16rem; }
    section { padding: 1rem; }
    section + section, footer { border-top: 1px solid var(--p-content-border-color); }
    h4 { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem; font-size: 0.875rem; font-weight: 600; }
    h4 i { font-size: 0.8125rem; }
    li { display: flex; align-items: center; gap: 0.625rem; min-height: 2.25rem; }
    label { overflow-wrap: anywhere; cursor: pointer; }
    .done { color: var(--p-text-muted-color); text-decoration: line-through; }
    form { margin-top: 0.5rem; }
    .deal { flex-basis: 14rem; }
    .day { width: 6.5rem; }
    .moods { gap: 0.25rem; }
    .moods button { display: grid; width: 2.5rem; height: 2.5rem; padding: 0; place-items: center; border: 1px solid transparent; border-radius: 50%; background: none; font-size: 1.375rem; line-height: 1; filter: grayscale(1); opacity: 0.6; cursor: pointer; }
    .moods button:hover { background: var(--p-content-hover-background); opacity: 1; }
    .moods button[aria-checked='true'] { border-color: var(--p-primary-color); background: var(--p-highlight-background); filter: none; opacity: 1; }
    .own { background: color-mix(in srgb, var(--p-content-hover-background) 50%, var(--p-content-background)); }
    footer { display: flex; align-items: center; gap: 0.75rem; padding: 0.75rem 1rem; }
  `],
})
export class TalkNext {
  protected readonly journal = inject(Journal);
  protected readonly office = inject(Office);
  protected readonly staff = inject(Staff);
  readonly person = input.required<Person>();
  readonly talk = input.required<Talk>();
  protected readonly words = MOODS;
  protected readonly faces = FACES;
  protected readonly moods = [1, 2, 3, 4, 5];
  protected readonly word = dayWord;
  protected readonly self = computed(() => this.person().id === this.office.viewer());
  protected readonly first = computed(() => firstName(this.person().name));
  protected readonly other = computed(() => firstName(this.staff.person(this.self() ? this.talk().lead : this.person().id).name));
  protected readonly both = computed(() => [this.talk().person, this.talk().lead].map((id) => ({ id, name: id === this.office.viewer() ? 'You' : firstName(this.staff.person(id).name) })));
  protected readonly deals = computed(() => this.journal.dealsOf(this.talk().id));
  protected readonly left = computed(() => this.talk().points.filter(({ done }) => !done).length);
  protected readonly point = signal('');
  protected readonly deal = signal('');
  protected readonly owner = signal<string | null>(null);
  protected readonly due = signal<Date | null>(toDate(dayFromNow(14)));

  protected add(): void {
    if (this.point().trim()) this.journal.point(this.talk().id, this.point().trim());
    this.point.set('');
  }
  protected agree(): void {
    const { id, person } = this.talk();
    if (!this.deal().trim() || !this.due()) return;
    this.journal.agree(id, person, this.deal().trim(), this.owner() ?? this.office.viewer(), isoDay(this.due()!));
    this.deal.set('');
  }
  protected move(event: KeyboardEvent): void {
    const step = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const mood = Math.min(5, Math.max(1, (this.talk().mood ?? 1) + step));
    this.journal.change(this.talk().id, { mood });
    ((event.target as HTMLElement).closest('.moods')!.children[mood - 1] as HTMLElement).focus();
  }
  /** What is in the two editors is kept with the talk before it closes. */
  protected finish(): void {
    const { id } = this.talk();
    const taken = (key: string): string | undefined => {
      const html = this.office.drafts.get(key);
      this.office.drafts.delete(key);
      return html;
    };
    const [notes, secret] = [taken(`talk-${id}`), taken(`secret-${id}`)];
    if (notes !== undefined) this.journal.change(id, { notes });
    if (secret !== undefined) this.journal.whisper(id, secret);
    this.journal.finish(id);
  }
}
