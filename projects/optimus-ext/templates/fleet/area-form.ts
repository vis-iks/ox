import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { OxItemPicker, type PickerItem } from 'optimus-ext/item-picker';
import { OxSwatches } from 'optimus-ext/swatches';
import { Areas, COLORS, circleOf, isDrawn, sizeOf } from './areas';
import { iconOf } from './data';
import { Fleet } from './fleet-store';
import { LOOK } from './look';

/** An area: its shape on the map, a name and colour, who it is for and when it says something. */
@Component({
  selector: 'ox-fleet-area-form',
  imports: [Button, FormsModule, InputNumber, InputText, OxItemPicker, OxSwatches, SelectButton, ToggleSwitch],
  host: { '(keydown.escape)': 'close()' },
  template: `
    @if (areas.draft(); as it) {
      <p-button class="back" size="small" severity="secondary" [text]="true" icon="pi pi-arrow-left" label="All areas" (onClick)="close()" />
      <div class="fields">
        <span class="label">Shape</span>
        <p-selectbutton class="all" size="small" ariaLabel="Shape" [options]="shapes" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="shape()" (ngModelChange)="areas.redraw($event)" />
        @if (drawn()) {
          <div class="line between"><span class="muted">{{ size() }}. Drag its points.</span><p-button size="small" severity="secondary" [text]="true" label="Draw again" (onClick)="areas.redraw(shape())" /></div>
          @if (radius(); as metres) {
            <label for="area-radius">Radius</label>
            <p-inputnumber inputId="area-radius" suffix=" m" showButtons [step]="25" [min]="25" [max]="20000" [ngModel]="metres" (ngModelChange)="resize($event)" />
          }
        } @else {
          <span class="muted" role="status">{{ shape() === 'circle' ? 'Click the middle on the map, then the edge.' : 'Click the corners on the map, and the first one again to close it.' }}</span>
          @if (shape() === 'circle') { <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-bullseye" label="Put it in the middle of the map" (onClick)="middle()" /> }
        }
      </div>
      <form class="fields" (ngSubmit)="areas.save()">
        <label for="area-name">Name</label>
        <input pInputText id="area-name" name="name" autocomplete="off" placeholder="Customer, depot, quiet street…" [ngModel]="it.name" (ngModelChange)="areas.patch({ name: $event })" />
        <span class="label" id="area-color">Colour</span>
        <ox-swatches name="color" ariaLabelledBy="area-color" [options]="colors" [ngModel]="it.color" (ngModelChange)="areas.patch({ color: $event })" />
        <span class="label">For</span>
        <div class="line"><span>{{ who() }}</span><ox-item-picker label="Vehicles" icon="pi pi-pencil" iconOnly multiple [items]="vehicles()" [selected]="it.vehicles" (selectedChange)="areas.patch({ vehicles: $event })" /></div>
        <span class="label">Tell me when one</span>
        <label class="line between switch"><span>Goes in</span><p-toggleswitch name="enter" [ngModel]="it.enter" (ngModelChange)="areas.patch({ enter: $event })" /></label>
        <label class="line between switch"><span>Goes out</span><p-toggleswitch name="leave" [ngModel]="it.leave" (ngModelChange)="areas.patch({ leave: $event })" /></label>
        <div class="line end foot">
          @if (known()) { <p-button class="grow" severity="danger" [text]="true" size="small" label="Delete" (onClick)="areas.remove(it.id)" /> }
          <p-button severity="secondary" [text]="true" size="small" label="Cancel" (onClick)="close()" />
          <p-button type="submit" size="small" label="Save" [disabled]="!drawn() || !it.name.trim()" />
        </div>
      </form>
    }
  `,
  styles: [LOOK, `
    .switch { min-height: 2.25rem; font-weight: 400 !important; cursor: pointer; }
    .fields > .switch { margin: 0; }
    .foot { margin-top: 0.75rem; }
    .fields > p-button { justify-self: start; }
  `],
})
export class AreaForm {
  protected readonly areas = inject(Areas);
  protected readonly fleet = inject(Fleet);
  protected readonly colors = COLORS;
  protected readonly shapes: { value: 'circle' | 'polygon'; label: string }[] = [{ value: 'circle', label: 'Circle' }, { value: 'polygon', label: 'Shape of your own' }];
  protected readonly drawn = computed(() => !!this.areas.draft() && isDrawn(this.areas.draft()!));
  protected readonly known = computed(() => this.areas.all().some((own) => own.id === this.areas.draft()?.id));
  protected readonly size = computed(() => (this.drawn() ? sizeOf(this.areas.draft()!) : ''));
  protected readonly radius = computed(() => this.areas.draft()?.shape.properties.radius ?? null);
  protected readonly shape = computed<'circle' | 'polygon'>(() => (this.drawn() ? (this.radius() ? 'circle' : 'polygon') : this.areas.mode() === 'polygon' ? 'polygon' : 'circle'));
  protected readonly vehicles = computed<readonly PickerItem[]>(() => this.fleet.vehicles().map((it) => ({ id: it.id, label: it.name, detail: it.group, icon: `pi ${iconOf(it.kind)}` })));
  protected readonly who = computed(() => {
    const chosen = this.areas.draft()?.vehicles ?? [];
    return !chosen.length ? 'Every vehicle' : chosen.length < 4 ? chosen.map((id) => this.fleet.nameOf(id)).join(', ') : `${chosen.length} vehicles`;
  });

  protected close(): void {
    this.fleet.shell()?.returnFocus();
    this.areas.draft.set(null);
    this.areas.mode.set('select');
  }

  /** The same circle with another radius. */
  protected resize(metres: number | null): void {
    const center = this.areas.draft()?.shape.properties.center;
    if (metres && center) this.areas.drawn(circleOf(center, metres));
  }

  /** For whoever does not draw with a pointer. */
  protected middle(): void {
    const center = this.fleet.map()?.controller.camera()?.center;
    if (center) this.areas.drawn(circleOf(center, 250));
  }
}
