import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { Tag } from '@openng/optimus-ui/tag';
import { OxFileTarget } from 'optimus-ext/file-drop';
import { Card } from './card';
import { Files } from './files';
import { LOOK } from './look';
import type { Paper, Person, Thing } from './model';
import { Office } from './office';
import { daysBetween, longDay, today } from './words';

const PAPERS: Readonly<Record<Paper['kind'], string>> = { contract: 'pi pi-file-edit', payslip: 'pi pi-euro', certificate: 'pi pi-verified', other: 'pi pi-file' };
const THINGS: Readonly<Record<Thing['kind'], { readonly name: string; readonly icon: string }>> = { laptop: { name: 'Laptop', icon: 'pi pi-desktop' }, phone: { name: 'Phone', icon: 'pi pi-mobile' }, key: { name: 'Key', icon: 'pi pi-key' }, tool: { name: 'Tools', icon: 'pi pi-wrench' }, safety: { name: 'Safety', icon: 'pi pi-shield' }, card: { name: 'Card', icon: 'pi pi-credit-card' } };

/** The papers of somebody, with what still has to be signed, and what they have of the company. */
@Component({
  selector: 'ox-hrm-papers',
  imports: [Button, Card, Dialog, FormsModule, InputText, OxFileTarget, Select, Tag],
  template: `
    <ox-hrm-card flush title="Papers" oxFileTarget #drop="oxFileTarget" multiple dropLabel="Drop to add to the papers" [disabled]="!hr()" (onFiles)="add($event)">
      @if (hr()) { <p-button acts size="small" severity="secondary" [text]="true" icon="pi pi-upload" label="Add a file" (onClick)="drop.choose()" /> }
      <ul>
        @for (own of papers(); track own.id) {
          <li>
            <i class="kind" [class]="icons[own.kind]" aria-hidden="true"></i>
            <div class="grow"><p class="strong">{{ own.name }}</p><p class="small muted">{{ day(own.at) }}, {{ own.kb }} KB@if (own.sign?.at) {, signed {{ day(own.sign!.at!) }}}</p></div>
            @if (own.ends; as ends) { <p-tag [severity]="ends < now ? 'danger' : left(ends) < 60 ? 'warn' : 'secondary'" [value]="ends < now ? 'Ran out ' + day(ends) : 'Until ' + day(ends)" /> }
            @if (own.sign && !own.sign.at) { @if (self()) { <p-button size="small" label="Read and sign" [ariaLabel]="'Read and sign ' + own.name" (onClick)="office.signing.set(own.id)" /> } @else { <p-tag severity="warn" value="Not signed yet" /> } }
            @if (own.sign?.picture; as picture) { <img [src]="picture" [alt]="'Signature on ' + own.name" /> }
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-download" [ariaLabel]="'Download ' + own.name" title="Download" (onClick)="office.say('In a real app ' + own.name + ' is downloaded now')" />
            @if (hr() && kept(own)) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Delete ' + own.name" title="Delete" (onClick)="files.removePaper(own.id)" /> }
          </li>
        } @empty { <li class="small muted">No papers.</li> }
      </ul>
    </ox-hrm-card>
    <ox-hrm-card flush title="Things of the company">
      @if (hr()) { <p-button acts size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Give something" (onClick)="begin()" /> }
      <ul>
        @for (own of things(); track own.id) {
          <li [class.back]="own.back"><i class="kind" [class]="kinds[own.kind].icon" aria-hidden="true"></i><div class="grow"><p class="strong">{{ own.name }}</p><p class="small muted number">{{ own.number }}, {{ own.back ? 'back since ' + day(own.back) : 'since ' + day(own.given) }}</p></div>@if (hr() && !own.back) { <p-button size="small" severity="secondary" [text]="true" label="Is back" [ariaLabel]="own.name + ' is back'" (onClick)="files.takeBack(own.id)" /> }</li>
        } @empty { <li class="small muted">Nothing.</li> }
      </ul>
    </ox-hrm-card>
    <p-dialog closeAriaLabel="Close" header="Give something" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(28rem, calc(100vw - 2rem))' }" [(visible)]="open">
      <form class="stack" (ngSubmit)="give()">
        <div class="field"><label for="hrm-thing-kind">What kind</label><p-select inputId="hrm-thing-kind" name="kind" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="choices" [ngModel]="kind()" (ngModelChange)="kind.set($event)" /></div>
        <div class="field"><label for="hrm-thing">Name</label><input pInputText id="hrm-thing" name="name" autocomplete="off" [ngModel]="name()" (ngModelChange)="name.set($event)" /></div>
        <div class="field"><label for="hrm-thing-number">Number on it</label><input pInputText id="hrm-thing-number" name="number" autocomplete="off" [ngModel]="number()" (ngModelChange)="number.set($event)" /></div>
        <button type="submit" hidden></button>
      </form>
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="open.set(false)" /><p-button label="Give" [disabled]="!name().trim() || !number().trim()" (onClick)="give()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; gap: 1.25rem; }
    li { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 0.75rem; padding: 0.625rem 1rem; }
    li + li { border-top: 1px solid var(--p-content-border-color); }
    li .grow { flex-basis: 11rem; }
    .kind { width: 1.25rem; color: var(--p-text-muted-color); text-align: center; }
    .back { opacity: 0.6; }
    img { height: 2rem; max-width: 7rem; object-fit: contain; border-radius: var(--p-content-border-radius); background: #fff; }
    @container (max-width: 60rem) { :host { grid-template-columns: minmax(0, 1fr); } }
  `],
})
export class PapersTab {
  protected readonly files = inject(Files);
  protected readonly office = inject(Office);
  readonly person = input.required<Person>();
  protected readonly icons = PAPERS;
  protected readonly kinds = THINGS;
  protected readonly choices = Object.entries(THINGS).map(([id, { name }]) => ({ id, name }));
  protected readonly now = today();
  protected readonly day = longDay;
  protected readonly self = computed(() => this.person().id === this.office.viewer());
  protected readonly hr = computed(() => this.office.access() === 'hr');
  protected readonly papers = computed(() => this.files.papersOf(this.person()));
  protected readonly things = computed(() => this.files.thingsOf(this.person().id));
  protected readonly open = signal(false);
  protected readonly kind = signal<Thing['kind']>('laptop');
  protected readonly name = signal('');
  protected readonly number = signal('');

  protected left(day: string): number {
    return daysBetween(this.now, day);
  }
  /** The contract and the payslips are made from what is known; the rest can go. */
  protected kept({ id }: Paper): boolean {
    return this.files.papers().some((own) => own.id === id);
  }
  protected add(files: readonly File[]): void {
    for (const file of files) this.files.addPaper(this.person().id, file.name.replace(/\.[^.]+$/, ''), Math.max(1, Math.round(file.size / 1024)));
  }
  protected begin(): void {
    this.name.set('');
    this.number.set('');
    this.open.set(true);
  }
  protected give(): void {
    if (!this.name().trim() || !this.number().trim()) return;
    this.open.set(false);
    this.files.give(this.person().id, { kind: this.kind(), name: this.name().trim(), number: this.number().trim() });
  }
}
