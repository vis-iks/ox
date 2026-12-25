import { Component, computed, inject, input, linkedSignal, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { MultiSelect } from '@openng/optimus-ui/multiselect';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { Book, idOf, kindOf } from './book';
import { Desk } from './desk';
import { Editor } from './editor';
import { Log } from './log';
import { LOOK } from './look';
import { ME, type Ref } from './model';
import { dayFromNow, firstName } from './words';

/** Fills in `{first name}`, `{company}` and `{me}`; the text goes into html, so it is made safe. */
export function fill(text: string, values: Readonly<Record<string, string>>): string {
  return text.replace(/\{([a-z ]+)\}/g, (all, name: string) => (name in values ? values[name].replace(/[&<>"]/g, (sign) => `&#${sign.charCodeAt(0)};`) : all));
}
const WAIT = 3;

/** A mail to the people of a record, from a text you keep or from nothing. */
@Component({
  selector: 'ox-crm-mail',
  imports: [Button, Checkbox, Editor, FormsModule, InputText, MultiSelect, OxItemPicker],
  template: `
    <div class="row"><label for="crm-to">To</label><p-multiselect class="grow" inputId="crm-to" size="small" fluid appendTo="body" display="chip" optionLabel="name" optionValue="id" filterBy="name,email" placeholder="Choose somebody" [showToggleAll]="false" [options]="$any(people())" [ngModel]="to()" (ngModelChange)="to.set($event)" /></div>
    <div class="row"><label for="crm-subject">Subject</label><input class="grow" pInputText pSize="small" id="crm-subject" autocomplete="off" [ngModel]="subject()" (ngModelChange)="name($event)" /><ox-item-picker label="Template" icon="pi pi-file" [searchable]="false" [items]="templates()" [selected]="[]" (selectedChange)="use($event[0])" /></div>
    <ox-crm-editor #editor label="Your mail" placeholder="Write your mail" [key]="'mail-' + ref()" />
    <footer class="line wrap">
      <span class="line grow small"><p-checkbox inputId="crm-remind" [binary]="true" [ngModel]="remind()" (ngModelChange)="remind.set($event)" /><label for="crm-remind">Remind me when there is no answer in {{ wait }} days</label></span>
      <p-button size="small" icon="pi pi-send" label="Send" [disabled]="!to().length || !subject().trim() || editor.empty()" (onClick)="send()" />
    </footer>
  `,
  styles: [LOOK, `:host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; } .row { display: flex; align-items: center; gap: 0.5rem; } .row > label { width: 3.5rem; color: var(--p-text-muted-color); font-size: 0.875rem; }`],
})
export class MailForm {
  private readonly desk = inject(Desk);
  private readonly book = inject(Book);
  private readonly log = inject(Log);
  readonly ref = input.required<Ref>();
  readonly sent = output<void>();
  protected readonly wait = WAIT;
  protected readonly remind = signal(false);
  private readonly editor = viewChild.required<Editor>('editor');

  /** The people of this record come first. */
  protected readonly people = computed(() => {
    const own = this.near();
    return this.book.people().filter(({ email }) => email).map(({ id, name, email }) => ({ id, name, email })).sort((a, b) => Number(own.includes(b.id)) - Number(own.includes(a.id)));
  });
  private readonly near = computed<readonly string[]>(() => {
    const [kind, id] = [kindOf(this.ref()), idOf(this.ref())];
    return kind === 'person' ? [id] : kind === 'deal' ? (this.book.deal(id)?.people ?? []) : this.book.peopleOf(id).map((own) => own.id);
  });
  protected readonly to = linkedSignal<readonly string[]>(() => this.near().slice(0, 1));
  protected readonly subject = linkedSignal(() => this.desk.drafts.get(`subject-${this.ref()}`) ?? '');
  protected readonly templates = computed(() => this.desk.templates().map(({ id, name, subject }) => ({ id, label: name, detail: subject })));

  protected name(subject: string): void {
    this.subject.set(subject);
    this.desk.drafts.set(`subject-${this.ref()}`, subject);
  }
  /** The text you keep takes the place of what is there; the line at the bottom gives that back. */
  protected use(id: string | undefined): void {
    const template = this.desk.templates().find((own) => own.id === id);
    if (!template) return;
    const person = this.book.person(this.to()[0]);
    const company = this.book.company(person?.company ?? (kindOf(this.ref()) === 'deal' ? this.book.deal(idOf(this.ref()))?.company : null));
    const values = { 'first name': person ? firstName(person.name) : 'there', company: company?.name ?? 'your company', me: this.desk.seller(ME).name };
    const [subject, html, editor] = [this.subject(), this.editor().html(), this.editor()];
    const had = !editor.empty();
    this.name(template.subject.replace(/\{([a-z ]+)\}/g, (all, name: string) => values[name as keyof typeof values] ?? all));
    editor.write(fill(template.html, values));
    if (had) this.desk.undoable('The template took the place of your text', () => { this.name(subject); editor.write(html); });
  }
  /** An answer to a mail that came in. */
  answer(to: string, subject: string): void {
    this.to.set([to]);
    this.name(/^re:/i.test(subject) ? subject : `Re: ${subject}`);
    this.editor().focus();
  }

  protected send(): void {
    const [ref, to, subject, editor] = [this.ref(), this.to(), this.subject().trim(), this.editor()];
    const html = editor.html();
    const about = [...new Set([...this.book.around(ref), ...to.map((id) => `person/${id}` as const)])];
    const mail = this.log.add({ kind: 'email', about, title: subject, html, to, opened: null });
    const reminder = this.remind() && this.log.add({ kind: 'call', about: this.book.around(ref), title: `Did ${firstName(this.book.person(to[0])!.name)} read “${subject}”?`, due: dayFromNow(WAIT) });
    this.name('');
    editor.write('');
    this.remind.set(false);
    this.desk.undoable('Your mail is sent', () => {
      this.log.remove([mail.id, ...(reminder ? [reminder.id] : [])]);
      // Back to where you were, with the text in it.
      this.desk.drafts.set(`subject-${ref}`, subject).set(`mail-${ref}`, html);
      this.subject.set(subject);
      editor.html.set(html);
    });
    this.sent.emit();
  }
}
