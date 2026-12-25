import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { Select } from '@openng/optimus-ui/select';
import { Textarea } from '@openng/optimus-ui/textarea';
import { OxFileDrop } from 'optimus-ext/file-drop';
import { Book } from './book';
import { parseCsv } from './csv';
import { Desk } from './desk';
import { LOOK } from './look';
import { people } from './words';

type Field = 'name' | 'email' | 'phone' | 'role' | 'companyName';
/** What a column is called in files from elsewhere. */
const FIELDS: readonly { readonly value: Field; readonly label: string; readonly known: RegExp }[] = [
  { value: 'name', label: 'Name', known: /^(full |contact )?name$|^naam$/i },
  { value: 'email', label: 'Email', known: /mail/i },
  { value: 'phone', label: 'Phone', known: /phone|mobile|tel/i },
  { value: 'role', label: 'What they do', known: /role|title|function|job|do$/i },
  { value: 'companyName', label: 'Company', known: /company|organi[sz]ation|account/i },
];
const EXAMPLE = 'Name;Email;Job title;Company\nSoren Friis;soren@portskagen.example;Planner;Port of Skagen\nLars Holm;lars@portskagen.example;Harbour master;Port of Skagen\nNina Aalto;nina@saimaa.example;Owner;Saimaa Boats';

/** People from a file or from a spreadsheet you copied: say what each column is, and look before you add them. */
@Component({
  selector: 'ox-crm-import',
  imports: [Button, Dialog, FormsModule, OxFileDrop, Select, Textarea],
  template: `
    <p-dialog closeAriaLabel="Close" header="People from a file" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(48rem, calc(100vw - 2rem))' }" [visible]="desk.importing()" (visibleChange)="desk.importing.set($event)">
      @if (desk.importing()) {
        <div class="stack">
          @if (!rows().length) {
            <ox-file-drop accept=".csv,.txt,.tsv,text/csv" icon="pi pi-file-import" hint="CSV, with the names of the columns in the first row" (onFiles)="read($event[0])" />
            <div class="field"><label for="crm-paste">Or paste the cells</label><textarea pTextarea id="crm-paste" rows="4" [ngModel]="text()" (ngModelChange)="text.set($event)"></textarea></div>
            <div><p-button size="small" severity="secondary" [text]="true" label="Try it with an example" (onClick)="text.set(example)" /></div>
          } @else {
            <p>{{ sum() }}</p>
            <div class="box table">
              <table>
                <thead><tr>@for (head of heads(); track $index) { <th scope="col"><span class="cut block">{{ head }}</span><p-select size="small" fluid appendTo="body" placeholder="Leave out" optionLabel="label" optionValue="value" [ariaLabel]="'What is ' + head" [showClear]="true" [options]="$any(fields)" [ngModel]="fits()[$index]" (ngModelChange)="fit($index, $event)" /></th> }</tr></thead>
                <tbody>@for (row of rows().slice(0, 5); track $index) { <tr>@for (head of heads(); track $index) { <td [class.muted]="!fits()[$index]">{{ row[$index] }}</td> }</tr> }</tbody>
              </table>
            </div>
            @if (rows().length > 5) { <p class="muted small">And {{ rows().length - 5 }} more.</p> }
          }
        </div>
      }
      <ng-template #footer>
        @if (rows().length) { <p-button class="back" severity="secondary" [text]="true" label="Another file" (onClick)="text.set('')" /> }
        <p-button severity="secondary" [text]="true" label="Cancel" (onClick)="desk.importing.set(false)" />
        <p-button label="Add them" [disabled]="!found().length" (onClick)="add()" />
      </ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    .table { overflow: auto; }
    table { width: 100%; border-collapse: collapse; }
    th { min-width: 9rem; padding: 0.5rem; background: var(--p-content-hover-background); font-size: 0.875rem; font-weight: 500; text-align: start; }
    th p-select { margin-top: 0.375rem; font-weight: 400; }
    td { padding: 0.5rem; border-top: 1px solid var(--p-content-border-color); font-size: 0.875rem; white-space: nowrap; }
    .block { display: block; }
    .back { margin-inline-end: auto; }
  `],
})
export class ImportDialog {
  protected readonly desk = inject(Desk);
  private readonly book = inject(Book);
  protected readonly fields = FIELDS;
  protected readonly example = EXAMPLE;
  protected readonly text = signal('');
  private readonly parsed = computed(() => parseCsv(this.text()));
  protected readonly heads = computed(() => this.parsed()[0] ?? []);
  protected readonly rows = computed(() => this.parsed().slice(1));
  /** What each column is; the names that are known are filled in. */
  protected readonly fits = linkedSignal<readonly (Field | null)[]>(() => this.heads().map((head, at, all) => {
    const field = FIELDS.find(({ known }) => known.test(head));
    return field && all.findIndex((own) => field.known.test(own)) === at ? field.value : null;
  }));
  protected readonly found = computed(() => this.rows().map((row) => Object.fromEntries(this.fits().map((field, at) => [field, row[at] ?? '']).filter(([field, value]) => field && value)) as Partial<Record<Field, string>>).filter(({ name, email }) => name || email));
  protected readonly sum = computed(() => {
    const known = this.found().filter(({ email }) => email && this.book.people().some((own) => own.email.toLowerCase() === email.toLowerCase())).length;
    return `${people(this.found().length)} found.${known ? ` ${known === 1 ? 'One is' : `${known} are`} there already: only what is empty will be filled in.` : ''}`;
  });

  protected fit(at: number, field: Field | null): void {
    // One column per field: the last one you chose keeps it.
    this.fits.update((all) => all.map((own, index) => (index === at ? field : own === field ? null : own)));
  }
  protected async read(file: File): Promise<void> {
    this.text.set(await file.text());
  }
  protected add(): void {
    this.book.import(this.found());
    this.text.set('');
    this.desk.importing.set(false);
  }
}
