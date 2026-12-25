import { Component, inject, input, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Book } from './book';
import { CallForm } from './call-form';
import { Desk } from './desk';
import { Editor } from './editor';
import { Log } from './log';
import { MailForm } from './mail-form';
import type { Ref } from './model';
import { PlanForm } from './plan-form';

export type Way = 'note' | 'mail' | 'call' | 'plan';

/** What you can do with a record: write something down, send a mail, note a call, or plan the next step. */
@Component({
  selector: 'ox-crm-composer',
  imports: [CallForm, Editor, FormsModule, MailForm, PlanForm, SelectButton],
  template: `
    <p-selectbutton size="small" ariaLabel="What do you want to do" optionLabel="label" optionValue="value" [allowEmpty]="false" [options]="ways" [ngModel]="way()" (ngModelChange)="way.set($event)" />
    @switch (way()) {
      @case ('note') { <ox-crm-editor label="A note" placeholder="Write something down, @ for somebody of the team" send="Save" [key]="'note-' + ref()" (sent)="note($event)" /> }
      @case ('mail') { <ox-crm-mail [ref]="ref()" /> }
      @case ('call') { <ox-crm-call [ref]="ref()" /> }
      @case ('plan') { <ox-crm-plan [about]="ref()" /> }
    }
  `,
  styles: `:host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; padding: 1rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); } p-selectbutton { justify-self: start; }`,
})
export class Composer {
  private readonly book = inject(Book);
  private readonly desk = inject(Desk);
  private readonly log = inject(Log);
  readonly ref = input.required<Ref>();
  protected readonly ways = [{ value: 'note', label: 'Note' }, { value: 'mail', label: 'Email' }, { value: 'call', label: 'Call' }, { value: 'plan', label: 'Plan' }];
  readonly way = signal<Way>('note');
  private readonly editor = viewChild(Editor);
  private readonly mail = viewChild(MailForm);

  protected note(html: string): void {
    const note = this.log.add({ kind: 'note', about: this.book.around(this.ref()), title: '', html });
    this.desk.undoable('Your note is saved', () => this.log.remove([note.id]));
  }
  /** Turns to one of the four, with the cursor in it. */
  start(way: Way): void {
    this.way.set(way);
    setTimeout(() => this.editor()?.focus());
  }
  answer(to: string, subject: string): void {
    this.way.set('mail');
    setTimeout(() => this.mail()?.answer(to, subject));
  }
}
