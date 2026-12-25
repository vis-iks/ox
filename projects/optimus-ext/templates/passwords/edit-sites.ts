import { Component, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { LOOK } from './look';
import { urlOf } from './matching';
import type { Match, Site } from './model';
import { MATCHES } from './names';
import { Act } from './parts';

/** The websites of a login, and on which of their pages it is offered. */
@Component({
  selector: 'ox-passwords-edit-sites',
  imports: [Act, Button, FormsModule, InputText, Select],
  template: `
    <span class="label">Websites</span>
    @for (site of sites(); track $index) {
      <div class="site">
        <input pInputText fluid autocomplete="off" placeholder="https://" [attr.aria-label]="'Website ' + ($index + 1)" [invalid]="wrong(site)" [ngModel]="site.address" [ngModelOptions]="{ standalone: true }" (ngModelChange)="set($index, { address: $event })" />
        <p-select fluid appendTo="body" optionLabel="name" optionValue="id" [ariaLabel]="'When to offer it on website ' + ($index + 1)" [options]="$any(options)" [ngModel]="site.match" [ngModelOptions]="{ standalone: true }" (ngModelChange)="set($index, { match: $event })">
          <ng-template #item let-own><span class="option"><span>{{ own.name }}</span><span class="muted small">{{ own.detail }}</span></span></ng-template>
        </p-select>
        <ox-passwords-act icon="pi pi-times" [label]="'Take website ' + ($index + 1) + ' away'" (press)="remove($index)" />
        @if (wrong(site)) { <span class="bad small wide">{{ site.match === 'pattern' ? 'This pattern does not work' : 'This is not an address' }}</span> }
      </div>
    }
    <p-button class="add" size="small" severity="secondary" [text]="true" icon="pi pi-plus" [label]="sites().length ? 'Another website' : 'Add a website'" (onClick)="add()" />
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.5rem; }
    .site { display: grid; grid-template-columns: minmax(0, 1fr) 12rem auto; align-items: center; gap: 0.5rem; }
    .option { display: grid; }
    .add { justify-self: start; margin-inline-start: -0.5rem; }
    @media (max-width: 40rem) { .site { grid-template-columns: minmax(0, 1fr) auto; } .site p-select { grid-row: 2; } }
  `],
})
export class EditSites {
  readonly sites = model.required<readonly Site[]>();
  /** What a new address begins with. */
  readonly match = model<Match>('domain');
  protected readonly options = Object.entries(MATCHES).map(([id, own]) => ({ id, ...own }));

  protected wrong({ address, match }: Site): boolean {
    if (!address.trim()) return false;
    if (match !== 'pattern') return !urlOf(address);
    try {
      return !new RegExp(address);
    } catch {
      return true;
    }
  }
  protected set(at: number, patch: Partial<Site>): void {
    this.sites.update((all) => all.map((own, index) => (index === at ? { ...own, ...patch } : own)));
  }
  protected add(): void {
    this.sites.update((all) => [...all, { address: '', match: this.match() }]);
  }
  protected remove(at: number): void {
    this.sites.update((all) => all.filter((_, index) => index !== at));
  }
}
