import { Component, computed, inject, input, linkedSignal, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxDurationInput } from 'optimus-ext/duration-input';
import { Book, idOf, kindOf } from './book';
import { Desk } from './desk';
import { Editor } from './editor';
import { Log } from './log';
import { LOOK } from './look';
import type { Ref } from './model';
import { OUTCOMES } from './names';

/** Writes down a call: with whom, how it went, and what was said. */
@Component({
  selector: 'ox-crm-call',
  imports: [Button, Editor, FormsModule, OxDurationInput, Select, SelectButton],
  template: `
    <div class="line wrap">
      <p-select class="who" size="small" appendTo="body" ariaLabel="With whom" placeholder="With whom" optionLabel="name" optionValue="id" [options]="$any(people())" [ngModel]="who()" (ngModelChange)="who.set($event)" />
      @if (phone(); as phone) { <a class="link muted small number" [href]="'tel:' + phone.split(' ').join('')"><i class="pi pi-phone" aria-hidden="true"></i> {{ phone }}</a> }
      <span class="grow"></span>
      <p-selectbutton size="small" ariaLabel="How it went" [allowEmpty]="false" [options]="$any(outcomes)" [ngModel]="outcome()" (ngModelChange)="outcome.set($event)" />
    </div>
    <ox-crm-editor #editor label="What was said" placeholder="What was said?" [key]="'call-' + ref()" />
    <footer class="line">
      @if (outcome() === outcomes[0]) { <label class="muted small" for="crm-length">How long</label><ox-duration-input class="length" inputId="crm-length" placeholder="15m" [ngModel]="length()" (ngModelChange)="length.set($event)" /> }
      <span class="grow"></span>
      <p-button size="small" label="Save the call" (onClick)="save()" />
    </footer>
  `,
  styles: [LOOK, `:host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; } .who { width: 14rem; } .length { width: 7rem; } .link .pi { font-size: 0.75rem; }`],
})
export class CallForm {
  private readonly book = inject(Book);
  private readonly desk = inject(Desk);
  private readonly log = inject(Log);
  readonly ref = input.required<Ref>();
  readonly saved = output<void>();
  protected readonly outcomes = OUTCOMES;
  protected readonly outcome = signal(OUTCOMES[0]);
  protected readonly length = signal<number | null>(null);
  private readonly editor = viewChild.required<Editor>('editor');
  protected readonly people = computed(() => {
    const [kind, id] = [kindOf(this.ref()), idOf(this.ref())];
    if (kind === 'person') return this.book.people().filter((own) => own.id === id);
    const deal = kind === 'deal' ? this.book.deal(id) : undefined;
    const company = kind === 'company' ? id : deal?.company;
    return this.book.people().filter((own) => deal?.people.includes(own.id) || (company && own.company === company));
  });
  protected readonly who = linkedSignal<string | null>(() => this.people()[0]?.id ?? null);
  protected readonly phone = computed(() => this.book.person(this.who())?.phone ?? '');

  protected save(): void {
    const person = this.book.person(this.who());
    const spoke = this.outcome() === OUTCOMES[0];
    const call = this.log.add({
      kind: 'call', title: person ? `Call with ${person.name}` : 'Call', html: this.editor().empty() ? '' : this.editor().html(), outcome: this.outcome(), length: spoke ? this.length() : null,
      about: [...new Set([...this.book.around(this.ref()), ...(person ? [`person/${person.id}` as const] : [])])],
    });
    this.editor().write('');
    this.length.set(null);
    this.desk.undoable('The call is written down', () => this.log.remove([call.id]));
    this.saved.emit();
  }
}
