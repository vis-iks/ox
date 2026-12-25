import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Message } from '@openng/optimus-ui/message';
import { Select } from '@openng/optimus-ui/select';
import { OxFileDrop } from 'optimus-ext/file-drop';
import { type Found, describe, isThere, readFile } from './formats';
import { Frame } from './frame';
import { LOOK } from './look';
import { OWN } from './model';
import { KINDS } from './names';
import { Safe } from './safe';
import { type Sealed, isSealed, unseal } from './seal';
import { Sharing } from './sharing';
import { count } from './words';

const EXAMPLE = `name,url,username,password,note
Bloemenkiosk,https://bloemenkiosk.example,mila.verhoeven@postduif.example,"example,with a comma",
Kaartjeshal,https://www.kaartjeshal.example/login,steekjelos,example-kaartje-7,Seats at the back
Postduif Mail,https://mail.postduif.example,mila.verhoeven@postduif.example,Example!7Kq-tram9Vw,
`;

/** What you kept somewhere else: you see what is in the file, and choose, before anything is added. */
@Component({
  selector: 'ox-passwords-settings-import',
  imports: [Button, Checkbox, FormsModule, InputText, Message, OxFileDrop, Select],
  template: `
    @if (sealed()) {
      <form class="stack" (ngSubmit)="unlock()">
        <div class="field"><label for="passwords-import">{{ name() }} is locked with a password</label><input pInputText fluid id="passwords-import" name="password" type="password" autocomplete="off" [invalid]="wrong()" [ngModel]="password()" (ngModelChange)="password.set($event); wrong.set(false)" />@if (wrong()) { <p class="bad small" role="alert">That is not its password.</p> }</div>
        <div class="line"><p-button size="small" type="submit" label="Open the file" [loading]="busy()" [disabled]="!password()" /><p-button size="small" severity="secondary" [text]="true" label="Another file" (onClick)="reset()" /></div>
      </form>
    } @else if (found(); as all) {
      <div class="line wrap">
        <p class="grow">{{ name() }} has {{ many(all.length) }}{{ there().size ? '. You have ' + there().size + ' of them already' : '' }}.</p>
        <label for="passwords-import-vault" class="small">Put them in</label><p-select class="where" size="small" appendTo="body" inputId="passwords-import-vault" optionLabel="name" optionValue="id" [options]="$any(sharing.open())" [ngModel]="vault()" (ngModelChange)="vault.set($event)" />
      </div>
      <div class="box"><ul class="rows">
        @for (own of all; track $index) {
          <li><p-checkbox [inputId]="'passwords-import-' + $index" [value]="$index" [ngModel]="picked()" (ngModelChange)="picked.set($event)" /><label class="two-lines" [for]="'passwords-import-' + $index"><span class="cut strong">{{ own.draft.name }}</span><span class="muted small cut">{{ line(own) }}</span></label>@if (own.folder) { <span class="muted small line"><i class="pi pi-folder" aria-hidden="true"></i>{{ own.folder }}</span> }@if (there().has($index)) { <span class="muted small">Already there</span> }</li>
        }
      </ul></div>
      <div class="line"><p-button size="small" [label]="'Add ' + many(picked().length)" [disabled]="!picked().length" (onClick)="add()" /><p-button size="small" severity="secondary" [text]="true" label="Another file" (onClick)="reset()" /></div>
    } @else {
      <ox-file-drop accept=".csv,.json,.txt,text/csv,application/json" hint="A CSV from your browser or another password manager, or a file you exported here" (onFiles)="take($event[0])" />
      <p-button class="example" size="small" severity="secondary" [text]="true" label="Try it with an example" (onClick)="read('example.csv', example)" />
      @if (failed(); as text) { <p-message severity="error" icon="pi pi-times-circle">{{ text }}</p-message> }
      <p class="muted small">The file stays on this device: it is read in this page. It has all your passwords in plain text, so delete it when you are done.</p>
    }
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; padding-top: 0.75rem; }
    .example { justify-self: start; margin-inline-start: -0.625rem; }
    .where { width: 11rem; }
    .grow { flex-basis: 12rem; }
    .rows { max-height: 24rem; overflow-y: auto; }
  `],
})
export class SettingsImport {
  private readonly frame = inject(Frame);
  private readonly safe = inject(Safe);
  protected readonly sharing = inject(Sharing);
  protected readonly example = EXAMPLE;
  protected readonly name = signal('');
  protected readonly found = signal<readonly Found[] | null>(null);
  protected readonly sealed = signal<Sealed | null>(null);
  protected readonly password = signal('');
  protected readonly wrong = signal(false);
  protected readonly busy = signal(false);
  protected readonly failed = signal('');
  protected readonly vault = signal(OWN);
  protected readonly picked = signal<readonly number[]>([]);
  /** Which of them you have already, by their place in the file. */
  protected readonly there = computed(() => new Set((this.found() ?? []).flatMap((own, at) => (isThere(own, this.safe.live()) ? [at] : []))));

  protected many(all: number): string {
    return count(all, 'item');
  }
  protected line(own: Found): string {
    return describe(own) || KINDS[own.draft.kind].name;
  }
  protected async take(file: File): Promise<void> {
    this.read(file.name, await file.text());
  }
  protected read(name: string, text: string): void {
    const own = readFile(text);
    this.name.set(name);
    this.failed.set(own ? '' : `${name} has no passwords that we can read. Is it a CSV with a first line that names the columns?`);
    if (isSealed(own)) this.sealed.set(own);
    else if (own) this.show(own);
  }
  /** What you have already is not ticked. */
  private show(found: readonly Found[]): void {
    this.sealed.set(null);
    this.found.set(found);
    this.picked.set(found.map((_, at) => at).filter((at) => !this.there().has(at)));
  }
  protected async unlock(): Promise<void> {
    if (!this.password() || this.busy()) return;
    this.busy.set(true);
    const text = await unseal(this.sealed()!, this.password());
    this.busy.set(false);
    const found = text === null ? null : readFile(text);
    if (found && !isSealed(found)) this.show(found);
    else this.wrong.set(true);
  }
  protected add(): void {
    this.safe.addAll(this.found()!.filter((_, at) => this.picked().includes(at)), this.vault());
    this.reset();
    this.frame.see(this.vault() === OWN ? 'all' : `vault:${this.vault()}`);
  }
  protected reset(): void {
    this.found.set(null);
    this.sealed.set(null);
    this.password.set('');
    this.wrong.set(false);
    this.failed.set('');
  }
}
