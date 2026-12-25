import { Component, ElementRef, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { MenuItem } from '@openng/optimus-ui/api';
import { AutoComplete, type AutoCompleteCompleteEvent } from '@openng/optimus-ui/autocomplete';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Menu } from '@openng/optimus-ui/menu';
import { Message } from '@openng/optimus-ui/message';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { OxFileTarget } from 'optimus-ext/file-drop';
import { OxRichText, OxRichTextToolbar, OxRichTextView, richTextToPlain } from 'optimus-ext/rich-text';
import { LaterMenu } from './later-menu';
import { Mailbox } from './mailbox';
import { type Attachment, type Draft, type Person, fileIcon, sizeOf } from './types';

const TEXTS: readonly (readonly [string, string])[] = [
  ['Thank you', '<p>Thank you, that is just what I needed.</p>'],
  ['I come back to it', '<p>I got your mail. I look at it tomorrow and let you know before the end of the day.</p>'],
  ['The way to us', '<p>We are at Canal Street 12. From the station it is ten minutes on foot along the water; the bell is on the left of the green door.</p>'],
];

/** Writes a mail or an answer: to whom, about what, the text, files, and when it goes out. */
@Component({
  selector: 'ox-inbox-writer',
  imports: [AutoComplete, Button, FormsModule, InputText, LaterMenu, Menu, Message, OxFileTarget, OxRichText, OxRichTextToolbar, OxRichTextView, Tooltip],
  host: { '(keydown.control.enter)': 'send()', '(keydown.meta.enter)': 'send()' },
  template: `
    @let own = draft();
    <div class="all" oxFileTarget #files="oxFileTarget" multiple dropLabel="Drop to add it to the mail" (onFiles)="attach($event)">
      <div class="fields">
        <div class="field">
          <label [attr.for]="own.id + '-to'">To</label>
          <p-autocomplete [inputId]="own.id + '-to'" [multiple]="true" [typeahead]="true" optionLabel="name" dataKey="id" [suggestions]="found()" (completeMethod)="find($event)" [ngModel]="own.to" (ngModelChange)="change({ to: $event ?? [] })" [autoOptionFocus]="true" [fluid]="true" appendTo="body">
            <ng-template #item let-person><span class="person"><span>{{ person.name }}</span><span class="muted">{{ person.email }}</span></span></ng-template>
          </p-autocomplete>
          @if (!copies()) {
            <p-button size="small" severity="secondary" [text]="true" label="Cc and bcc" (onClick)="asked.set(true)" />
          }
        </div>
        @if (copies()) {
          @for (kind of ['cc', 'bcc']; track kind) {
            <div class="field">
              <label [attr.for]="own.id + '-' + kind">{{ kind === 'cc' ? 'Cc' : 'Bcc' }}</label>
              <p-autocomplete [inputId]="own.id + '-' + kind" [multiple]="true" [typeahead]="true" optionLabel="name" dataKey="id" [suggestions]="found()" (completeMethod)="find($event)" [ngModel]="kind === 'cc' ? own.cc : own.bcc" (ngModelChange)="change(kind === 'cc' ? { cc: $event ?? [] } : { bcc: $event ?? [] })" [autoOptionFocus]="true" [fluid]="true" appendTo="body">
                <ng-template #item let-person><span class="person"><span>{{ person.name }}</span><span class="muted">{{ person.email }}</span></span></ng-template>
              </p-autocomplete>
            </div>
          }
        }
        @if (own.kind === 'new' || own.kind === 'forward') {
          <div class="field">
            <label [attr.for]="own.id + '-subject'">Subject</label>
            <input pInputText class="subject" [id]="own.id + '-subject'" [ngModel]="own.subject" (ngModelChange)="change({ subject: $event })" [ngModelOptions]="{ standalone: true }" />
          </div>
        }
      </div>
      <ox-rich-text bare ariaLabel="Text" placeholder="Write your mail" [triggers]="triggers()" [ngModel]="own.html" (ngModelChange)="change({ html: $event })" (onFiles)="take($event)">
        @if (formatting()) {
          <ox-rich-text-toolbar />
        }
      </ox-rich-text>
      @if (own.signed && mailbox.settings().signature) {
        <div class="signature">
          <ox-rich-text-view [html]="mailbox.settings().signature" />
          <p-button size="small" severity="secondary" [text]="true" icon="pi pi-times" ariaLabel="Leave the signature out" pTooltip="Leave out" (onClick)="change({ signed: false })" />
        </div>
      }
      @if (own.quoted) {
        <div class="quoted">
          <p-button size="small" severity="secondary" [text]="true" icon="pi pi-ellipsis-h" ariaLabel="What you answer" [pt]="{ root: { 'aria-expanded': quoteOpen() } }" (onClick)="quoteOpen.set(!quoteOpen())" />
          @if (quoteOpen()) {
            <ox-rich-text-view [html]="own.quoted" />
          }
        </div>
      }
      @if (own.files.length) {
        <ul class="files" aria-label="Attached files">
          @for (file of own.files; track $index) {
            <li>
              @if (file.picture) {<img [src]="file.url" alt="" />} @else {<i [class]="icon(file)" aria-hidden="true"></i>}
              <span class="name">{{ file.name }}</span><span class="muted">{{ size(file.size) }}</span>
              <p-button size="small" severity="secondary" [text]="true" icon="pi pi-times" [ariaLabel]="'Remove ' + file.name" (onClick)="drop($index)" />
            </li>
          }
        </ul>
      }
      @if (warning(); as text) {
        <p-message severity="warn">{{ text }} <p-button size="small" severity="warn" [text]="true" label="Send anyway" (onClick)="send(false, true)" /></p-message>
      }
      <footer>
        <p-button size="small" icon="pi pi-send" label="Send" pTooltip="Ctrl and Enter" tooltipPosition="top" (onClick)="send()" />
        @if (own.itemId && own.kind !== 'forward') {
          <p-button class="wide" size="small" severity="secondary" label="Send and done" (onClick)="send(true)" />
        }
        <ox-inbox-later iconOnly label="Send later" icon="pi pi-calendar-clock" (onPick)="later($event)" />
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-paperclip" ariaLabel="Attach a file" pTooltip="Attach a file" tooltipPosition="top" (onClick)="files.choose()" />
        <p-button size="small" severity="secondary" [text]="!formatting()" icon="pi pi-pen-to-square" ariaLabel="Formatting" pTooltip="Formatting" tooltipPosition="top" [pt]="{ root: { 'aria-pressed': formatting() } }" (onClick)="formatting.set(!formatting())" />
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-bolt" ariaLabel="Texts you use often" pTooltip="Texts you use often" tooltipPosition="top" (onClick)="texts.toggle($event)" />
        <p-menu #texts [popup]="true" [model]="templates" appendTo="body" />
        <span class="saved muted" role="status">{{ mailbox.isWritten(own) ? 'Saved' : '' }}</span>
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-trash" ariaLabel="Throw away" pTooltip="Throw away" tooltipPosition="top" (onClick)="mailbox.dropDraft(own.id, true); onLeave.emit()" />
      </footer>
    </div>
  `,
  styles: `
    :host, .all { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
    .all { flex: 1; }
    .field { display: flex; align-items: center; gap: 0.5rem; padding-inline: 0.75rem 0.25rem; border-bottom: 1px solid var(--p-content-border-color); }
    .field label { flex: none; width: 3.5rem; color: var(--p-text-muted-color); font-size: 0.875rem; }
    .field > :is(p-autocomplete, .subject) { flex: 1; min-width: 0; }
    /* The line under a field is its frame. */
    .field ::ng-deep :is(.p-autocomplete-input-multiple, .subject) { border: 0; background: none; box-shadow: none; padding-inline: 0; font-size: inherit; }
    .field ::ng-deep .p-autocomplete-input-chip { flex: 1 1 4rem; }
    .field ::ng-deep .p-autocomplete-input-chip input { width: 100%; font-size: inherit; }
    .subject { font-weight: 500; }
    .person { display: grid; }
    .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }
    ox-rich-text { flex: 1 1 auto; min-height: 8rem; }
    .signature, .quoted { display: flex; align-items: flex-start; justify-content: space-between; margin-inline: 0.75rem 0.25rem; color: var(--p-text-muted-color); font-size: 0.875rem; }
    .quoted { flex-direction: column; justify-content: start; margin-inline-start: 0.25rem; max-height: 12rem; overflow-y: auto; }
    .quoted ox-rich-text-view { padding: 0 0.5rem 0.5rem; }
    .files { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 0; padding: 0.5rem 0.75rem; list-style: none; }
    .files li { display: flex; align-items: center; gap: 0.5rem; max-width: 100%; padding-inline-start: 0.5rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    .files img { width: 1.75rem; height: 1.75rem; border-radius: var(--p-border-radius-sm); object-fit: cover; }
    .files i { color: var(--p-text-muted-color); }
    .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    p-message { margin: 0 0.75rem; }
    footer { display: flex; align-items: center; gap: 0.25rem; padding: 0.625rem 0.75rem; }
    .saved { flex: 1; padding-inline: 0.5rem; text-align: end; }
    @media (max-width: 30rem) { .wide { display: none; } }
  `,
})
export class InboxWriter {
  protected readonly mailbox = inject(Mailbox);
  readonly draft = input.required<Draft>();
  /** It was sent, planned or thrown away. */
  readonly onLeave = output<void>();
  protected readonly icon = fileIcon;
  protected readonly size = sizeOf;
  protected readonly asked = signal(false);
  protected readonly copies = computed(() => this.asked() || this.draft().cc.length > 0 || this.draft().bcc.length > 0);
  protected readonly formatting = signal(true);
  protected readonly quoteOpen = signal(false);
  protected readonly warning = signal('');
  protected readonly found = signal<Person[]>([]);
  protected readonly triggers = computed(() => [{ char: '@', options: this.mailbox.people().filter((person) => person.about).map((person) => ({ value: person.id, label: person.name, description: person.about })) }]);
  protected readonly templates: MenuItem[] = TEXTS.map(([label, html]) => ({ label, command: () => this.text().insertHtml(html) }));
  private readonly text = viewChild.required(OxRichText);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    // The editor and the fields are there a moment later.
    setTimeout(() => (this.draft().to.length ? this.text().focus() : this.host.querySelector<HTMLElement>('p-autocomplete input')?.focus()), 60);
  }

  protected change(change: Partial<Draft>): void {
    this.warning.set('');
    this.mailbox.changeDraft(this.draft().id, change);
  }

  protected find({ query }: AutoCompleteCompleteEvent): void {
    const text = query.trim().toLowerCase();
    const taken = [...this.draft().to, ...this.draft().cc, ...this.draft().bcc].map((person) => person.id);
    const people = this.mailbox.people().filter((person) => person.id !== 'me' && !taken.includes(person.id) && `${person.name} ${person.email}`.toLowerCase().includes(text));
    // Somebody new: the address itself.
    const typed = /^\S+@\S+\.\S+$/.test(text) && !people.length ? [{ id: text, name: text, email: text }] : [];
    this.found.set([...people, ...typed]);
  }

  /** What is pasted or dropped: a picture goes in the text, another file under it. */
  protected async take(files: readonly File[]): Promise<void> {
    const pictures = files.filter((file) => file.type.startsWith('image/'));
    for (const file of pictures) this.text().insertImage(await addressOf(file), file.name);
    await this.attach(files.filter((file) => !pictures.includes(file)));
  }

  protected drop(index: number): void {
    this.change({ files: this.draft().files.filter((_, at) => at !== index) });
  }

  protected send(andDone = false, sure = false): void {
    if (!this.ready(sure)) return;
    this.mailbox.send(this.draft(), andDone);
    this.onLeave.emit();
  }

  protected later(at: number): void {
    if (!this.ready(true)) return;
    this.mailbox.schedule(this.draft(), at);
    this.onLeave.emit();
  }

  private ready(sure: boolean): boolean {
    const draft = this.draft();
    if (!draft.to.length && !draft.cc.length && !draft.bcc.length) {
      this.host.querySelector<HTMLElement>('p-autocomplete input')?.focus();
      this.mailbox.say('Say first who it is for');
      return false;
    }
    if (!sure && !draft.files.length && /\battach(ed|ment)?\b/i.test(richTextToPlain(draft.html))) {
      this.warning.set('You write about an attachment, but there is none.');
      return false;
    }
    return true;
  }

  private async attach(files: readonly File[]): Promise<void> {
    if (!files.length) return;
    const added = await Promise.all(files.map(async (file): Promise<Attachment> => ({ name: file.name, size: file.size, picture: file.type.startsWith('image/'), url: await addressOf(file) })));
    this.change({ files: [...this.draft().files, ...added] });
  }
}

function addressOf(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
