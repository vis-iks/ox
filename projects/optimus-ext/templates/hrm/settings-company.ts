import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { OxInlineEdit } from 'optimus-ext/inline-edit';
import { CITIES } from './data';
import { LOOK } from './look';
import type { Site, Team } from './model';
import { Office, keep } from './office';
import { Faces } from './parts';
import { ROWS } from './settings-look';
import { Staff } from './staff';
import { count } from './words';

/** The teams, with how many have to be there, and the places people work at. */
@Component({
  selector: 'ox-hrm-settings-company',
  imports: [Button, Faces, FormsModule, InputNumber, InputText, OxInlineEdit, Select],
  template: `
    <section class="stack tight" aria-label="Teams">
      <div><h3>Teams</h3><p class="muted small">When fewer are there on a day, the calendar warns whoever decides on leave.</p></div>
      <div class="box">
        @for (team of teams(); track team.id) {
          <div class="row team"><ox-inline-edit class="grow" [ariaLabel]="'Name of ' + team.name" [value]="team.name" (onCommit)="team_(team.id, { name: '' + $event })" /><ox-hrm-faces [ids]="team.ids" /><p-inputnumber size="small" inputStyleClass="least" prefix="At least " [ariaLabel]="'At least how many of ' + team.name" [min]="0" [max]="team.ids.length" [ngModel]="team.least" (ngModelChange)="team_(team.id, { least: $event ?? 0 })" /><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Delete ' + team.name" [title]="team.ids.length ? 'There are still people in it' : 'Delete'" [disabled]="!!team.ids.length" (onClick)="removeTeam(team)" /></div>
        }
      </div>
      <form class="line" (ngSubmit)="addTeam()"><input pInputText pSize="small" name="team" autocomplete="off" aria-label="New team" placeholder="New team" [ngModel]="team()" (ngModelChange)="team.set($event)" /><p-button type="submit" size="small" severity="secondary" [outlined]="true" label="Add" [disabled]="!team().trim()" /></form>
    </section>
    <section class="stack tight" aria-label="Places">
      <div><h3>Places</h3><p class="muted small">Where people can work, beside at home and at customers.</p></div>
      <div class="box">
        @for (site of sites(); track site.id) {
          <div class="row"><i class="muted" [class]="site.kind === 'Workshop' ? 'pi pi-wrench' : 'pi pi-building'" aria-hidden="true"></i><div class="grow"><ox-inline-edit [ariaLabel]="'Name of ' + site.name" [value]="site.name" (onCommit)="site_(site.id, { name: '' + $event })" /><ox-inline-edit class="small muted" [ariaLabel]="'Address of ' + site.name" [value]="site.address" (onCommit)="site_(site.id, { address: '' + $event })" /></div><span class="muted small">{{ words(site.many, 'person', 'people') }}</span><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Delete ' + site.name" [title]="site.many ? 'People still work here' : 'Delete'" [disabled]="!!site.many" (onClick)="removeSite(site)" /></div>
        }
      </div>
      <form class="line wrap" (ngSubmit)="addSite()"><p-select size="small" name="city" ariaLabel="Town" placeholder="Town" optionLabel="name" [filter]="true" [options]="$any(cities())" [ngModel]="city()" (ngModelChange)="city.set($event)" /><p-select size="small" name="kind" ariaLabel="Kind of place" [options]="kinds" [ngModel]="kind()" (ngModelChange)="kind.set($event)" /><input pInputText pSize="small" name="address" autocomplete="off" aria-label="Address" placeholder="Address" [ngModel]="address()" (ngModelChange)="address.set($event)" /><p-button type="submit" size="small" severity="secondary" [outlined]="true" label="Add" [disabled]="!city()" /></form>
    </section>
  `,
  styles: [LOOK, ROWS, `.row ::ng-deep .least { width: 6.5rem; } @media (max-width: 40rem) { .team ox-inline-edit { flex-basis: 100%; } .team ox-hrm-faces { margin-inline-end: auto; } }`],
})
export class SettingsCompany {
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  protected readonly words = count;
  protected readonly kinds = ['Office', 'Workshop'];
  protected readonly team = signal('');
  protected readonly city = signal<(typeof CITIES)[number] | null>(null);
  protected readonly kind = signal('Office');
  protected readonly address = signal('');
  protected readonly teams = computed(() => this.office.teams().map((team) => ({ ...team, ids: this.staff.here().filter((own) => own.team === team.id).map(({ id }) => id) })));
  protected readonly sites = computed(() => this.office.sites().map((site) => ({ ...site, many: this.staff.here().filter(({ where }) => Object.values(where).includes(site.id)).length })));
  protected readonly cities = computed(() => CITIES.filter(({ name }) => !this.office.sites().some((site) => site.name === name)));

  protected team_(id: string, patch: Partial<Team>): void {
    if (patch.name === undefined || patch.name.trim()) this.office.teams.update((all) => all.map((own) => (own.id === id ? { ...own, ...patch } : own)));
  }
  protected site_(id: string, patch: Partial<Site>): void {
    if (patch.name === undefined || patch.name.trim()) this.office.sites.update((all) => all.map((own) => (own.id === id ? { ...own, ...patch } : own)));
  }
  protected addTeam(): void {
    const name = this.team().trim();
    if (!name) return;
    this.office.teams.update((all) => [...all, { id: `team-${Date.now()}`, name, least: 0 }]);
    this.team.set('');
  }
  protected addSite(): void {
    const city = this.city();
    if (!city) return;
    this.office.sites.update((all) => [...all, { id: `site-${Date.now()}`, name: city.name, kind: this.kind(), address: this.address().trim() || city.name, spot: city.spot }]);
    this.city.set(null);
    this.address.set('');
  }
  protected removeTeam({ id, name }: Team): void {
    const undo = keep(this.office.teams);
    this.office.teams.update((all) => all.filter((own) => own.id !== id));
    this.office.undoable(`${name} is deleted`, undo);
  }
  protected removeSite({ id, name }: Site): void {
    const undo = keep(this.office.sites);
    this.office.sites.update((all) => all.filter((own) => own.id !== id));
    this.office.undoable(`${name} is deleted`, undo);
  }
}
