import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxCollapsibleSelectButton } from 'optimus-ext/collapsible-selectbutton';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { Directory, type View } from './directory';
import { LOOK } from './look';
import { Office } from './office';
import { PeopleCards } from './people-cards';
import { PeopleGrowth } from './people-growth';
import { PeopleMap } from './people-map';
import { PeopleSkills } from './people-skills';
import { PeopleTable } from './people-table';
import { PeopleTree } from './people-tree';
import { PeopleWeek } from './people-week';
import { Staff } from './staff';
import { people } from './words';

const VIEWS: readonly { readonly id: View; readonly name: string; readonly icon: string }[] = [
  { id: 'cards', name: 'Cards', icon: 'pi pi-th-large' },
  { id: 'table', name: 'Table', icon: 'pi pi-table' },
  { id: 'tree', name: 'Organogram', icon: 'pi pi-sitemap' },
  { id: 'map', name: 'Map', icon: 'pi pi-map' },
  { id: 'week', name: 'Week', icon: 'pi pi-calendar' },
  { id: 'skills', name: 'Skills', icon: 'pi pi-wrench' },
  { id: 'growth', name: 'Growth', icon: 'pi pi-chart-line' },
];

/** Everybody who works here: as cards, in a table, as an organogram, on a map, by day, by skill and by how they can go on. */
@Component({
  selector: 'ox-hrm-people',
  imports: [Button, FormsModule, IconField, InputIcon, InputText, OxCollapsibleSelectButton, OxEmptyState, OxItemPicker, PeopleCards, PeopleGrowth, PeopleMap, PeopleSkills, PeopleTable, PeopleTree, PeopleWeek, SelectButton],
  template: `
    <div class="line wrap bar">
      <p-iconfield class="search"><p-inputicon class="pi pi-search" /><input pInputText pSize="small" type="search" aria-label="Search people" placeholder="Name, job, skill or language" [ngModel]="own.text()" (ngModelChange)="own.text.set($event)" /></p-iconfield>
      <ox-item-picker label="Team" icon="pi pi-users" multiple [searchable]="false" [items]="teams()" [(selected)]="own.teams" />
      <ox-item-picker label="Place" icon="pi pi-map-marker" multiple [searchable]="false" [items]="sites()" [(selected)]="own.sites" />
      @if (hr()) { <p-button size="small" severity="secondary" [text]="!own.former()" icon="pi pi-history" ariaLabel="Who left as well" title="Who left as well" [pt]="{ root: { 'aria-pressed': own.former() } }" (onClick)="own.former.set(!own.former())" /> }
      @if (own.any()) { <p-button size="small" severity="secondary" [text]="true" label="Clear" (onClick)="own.clear()" /> }
      <span class="muted small number grow">{{ words(own.shown().length) }}</span>
      <p-selectbutton oxCollapsible size="small" ariaLabel="View" optionLabel="name" optionValue="id" [allowEmpty]="false" [options]="$any(views())" [ngModel]="own.view()" (ngModelChange)="own.view.set($event)" />
    </div>
    @if (!own.shown().length) { <ox-empty-state kind="no-results" title="Nobody found" text="Take something out of the search." actionLabel="Show everybody" (onAction)="own.clear()" /> }
    @else {
      @switch (own.view()) {
        @case ('cards') { <div class="scroll"><ox-hrm-cards [people]="own.shown()" /></div> }
        @case ('table') { <ox-hrm-table [people]="own.shown()" /> }
        @case ('tree') { <ox-hrm-tree [people]="own.shown()" /> }
        @case ('map') { <ox-hrm-people-map [people]="own.shown()" /> }
        @case ('week') { <ox-hrm-week [people]="own.shown()" /> }
        @case ('skills') { <ox-hrm-skills-table [people]="own.shown()" /> }
        @case ('growth') { <div class="scroll"><ox-hrm-growth-map [people]="own.shown()" /></div> }
      }
    }
  `,
  styles: [LOOK, `
    :host { display: flex; flex-direction: column; gap: 1rem; height: 100%; min-height: 0; }
    .search { flex: 0 1 17rem; min-width: min(13rem, 100%); }
    .search input { width: 100%; }
    .grow { white-space: nowrap; }
    .scroll { flex: 1; min-height: 0; margin: -0.25rem; padding: 0.25rem; overflow: auto; container-type: inline-size; }
    @media (max-width: 40rem) { :host { height: auto; } .search { flex: 1 1 100%; } .grow { visibility: hidden; } }
  `],
})
export class PeoplePage {
  protected readonly own = inject(Directory);
  private readonly office = inject(Office);
  private readonly staff = inject(Staff);
  protected readonly words = people;
  protected readonly hr = computed(() => this.office.access() === 'hr');
  protected readonly views = computed(() => VIEWS.filter(({ id }) => id !== 'growth' || this.office.access() !== 'member'));
  protected readonly teams = computed(() => this.office.teams().map(({ id, name }) => ({ id, label: name, detail: people(this.staff.inTeam(id).length) })));
  protected readonly sites = computed(() => this.office.wheres().map(({ id, name, icon }) => ({ id, label: name, icon })));
}
