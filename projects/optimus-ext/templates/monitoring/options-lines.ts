import { Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { HUES, type Hue, hueColour } from './colours';
import { LOOK } from './look';
import type { Options, Override, PanelKind } from './model';
import { UNITS } from './units';

const HUE_NAMES = (Object.keys(HUES) as Hue[]).map((id) => ({ id, name: `${id[0].toUpperCase()}${id.slice(1)}` }));

/** What is different for one line: its colour, its name, how it is drawn, or that it stays away. */
@Component({
  selector: 'ox-monitoring-line-options',
  imports: [Button, Checkbox, FormsModule, InputText, OxItemPicker, Select],
  template: `
    @for (own of options().overrides; track own.series) {
      <div class="one" role="group" [attr.aria-label]="own.series">
        <header><strong class="cut">{{ own.series }}</strong><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Nothing different for ' + own.series" (onClick)="set(own.series, null)" /></header>
        <div class="fields">
          <label><span>Name</span><input pInputText pSize="small" autocomplete="off" [placeholder]="own.series" [ngModel]="own.rename ?? ''" [ngModelOptions]="{ updateOn: 'blur' }" (ngModelChange)="set(own.series, { rename: $event.trim() || undefined })" /></label>
          @if (table()) { <label><span>Unit</span><p-select size="small" appendTo="body" [showClear]="true" placeholder="As the panel" [ariaLabel]="'Unit of ' + own.series" optionLabel="name" optionValue="id" [options]="$any(units)" [ngModel]="own.unit ?? null" (ngModelChange)="set(own.series, { unit: $event ?? undefined })" /></label> }
          @if (coloured()) { <label><span>Colour</span><p-select size="small" appendTo="body" [showClear]="true" placeholder="Its own" [ariaLabel]="'Colour of ' + own.series" optionLabel="name" optionValue="id" [options]="$any(hues)" [ngModel]="own.hue ?? null" (ngModelChange)="set(own.series, { hue: $event ?? undefined })"><ng-template #selectedItem let-one><span class="hue"><i [style.background]="colourOf(one.id)"></i>{{ one.name }}</span></ng-template><ng-template #item let-one><span class="hue"><i [style.background]="colourOf(one.id)"></i>{{ one.name }}</span></ng-template></p-select></label> }
          @if (kind() === 'lines') { <label><span>Drawn as</span><p-select size="small" appendTo="body" [showClear]="true" placeholder="As the panel" [ariaLabel]="'How ' + own.series + ' is drawn'" optionLabel="name" optionValue="id" [options]="draws" [ngModel]="own.draw ?? null" (ngModelChange)="set(own.series, { draw: $event ?? undefined })" /></label> }
          <div class="checks">
            @if (kind() === 'lines') { <label><p-checkbox [binary]="true" [ngModel]="!!own.dashed" (ngModelChange)="set(own.series, { dashed: $event || undefined })" />Dashed</label> }
            <label><p-checkbox [binary]="true" [ngModel]="!!own.hidden" (ngModelChange)="set(own.series, { hidden: $event || undefined })" />Leave it out</label>
          </div>
        </div>
      </div>
    }
    @if (others().length) { <ox-item-picker icon="pi pi-plus" label="Choose a line" [items]="others()" [selected]="[]" (selectedChange)="$event[0] && add($event[0])" /> }
    @else if (!options().overrides.length) { <p class="muted small">There are no lines yet.</p> }
  `,
  styles: [LOOK, `
    :host { display: grid; justify-items: start; gap: 0.75rem; }
    .one { justify-self: stretch; min-width: 0; padding: 0.375rem 0.75rem 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    header { display: flex; align-items: center; justify-content: space-between; min-width: 0; font-size: 0.875rem; }
    .fields { display: grid; gap: 0.5rem; }
    .fields > label { display: grid; grid-template-columns: 5rem minmax(0, 1fr); align-items: center; font-size: 0.875rem; }
    .fields > label > span { color: var(--p-text-muted-color); }
    .checks { display: flex; flex-wrap: wrap; gap: 0.25rem 1rem; font-size: 0.875rem; }
    .checks label { display: inline-flex; align-items: center; gap: 0.5rem; cursor: pointer; }
    .hue { display: inline-flex; align-items: center; gap: 0.5rem; }
    .hue i { width: 0.75rem; height: 0.75rem; border-radius: 2px; }
  `],
})
export class LineOptions {
  readonly options = input.required<Options>();
  readonly kind = input.required<PanelKind>();
  /** The names of the lines that are there now. */
  readonly names = input.required<readonly string[]>();
  readonly change = output<Partial<Options>>();
  protected readonly hues = HUE_NAMES;
  protected readonly units = UNITS;
  protected readonly colourOf = hueColour;
  protected readonly draws = [{ id: 'line', name: 'Line' }, { id: 'area', name: 'Area' }, { id: 'bars', name: 'Bars' }];
  protected readonly table = computed(() => this.kind() === 'table');
  protected readonly coloured = computed(() => this.kind() === 'lines');
  protected readonly others = computed(() => [...new Set(this.names())].filter((name) => !this.options().overrides.some(({ series }) => series === name)).map((name) => ({ id: name, label: name })));

  protected add(series: string): void {
    this.change.emit({ overrides: [...this.options().overrides, { series }] });
  }
  protected set(series: string, patch: Partial<Override> | null): void {
    this.change.emit({ overrides: this.options().overrides.flatMap((own) => (own.series !== series ? [own] : patch ? [{ ...own, ...patch }] : [])) });
  }
}
