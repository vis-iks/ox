import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { Textarea } from '@openng/optimus-ui/textarea';
import { OxMap } from 'optimus-ext/map';
import { OxMapMarker } from 'optimus-ext/map-markers';
import { KINDS } from './data';
import { LOOK } from './look';
import { addressAt, type PlaceDraft } from './model';
import { Places } from './places';

/** Suggests a change to a place, or adds one that is missing. Drag the pin to where the door is. */
@Component({
  selector: 'ox-explore-place-form',
  imports: [Button, Checkbox, Dialog, FormsModule, InputText, OxMap, OxMapMarker, Select, Textarea],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="places.draft()?.id ? 'Suggest a change' : 'Add a missing place'" modal [draggable]="false" [style]="{ width: 'min(30rem, calc(100vw - 2rem))' }" [visible]="!!places.draft()" (visibleChange)="places.draft.set(null)">
      @if (draft(); as it) {
        <form id="place-form" class="fields" (ngSubmit)="places.propose(it)">
          <label for="place-title">Name</label>
          <input pInputText id="place-title" name="title" autocomplete="off" [ngModel]="it.title" (ngModelChange)="patch({ title: $event })" />
          <span class="label">Kind</span>
          <p-select name="category" ariaLabel="Kind" appendTo="body" [options]="kinds" optionLabel="label" optionValue="id" [ngModel]="it.category" (ngModelChange)="patch({ category: $event })" />
          <label for="place-address">Address</label>
          <input pInputText id="place-address" name="address" autocomplete="off" [ngModel]="it.address" (ngModelChange)="patch({ address: $event })" />
          <ox-map class="map" [basemap]="basemap()" [camera]="{ center: it.position, zoom: 15.5 }">
            <ox-map-marker anchor="bottom" draggable label="The place" [position]="it.position" (onDragEnd)="patch({ position: $event, address: address($event) })"><i class="pin pi pi-map-marker" aria-hidden="true"></i></ox-map-marker>
          </ox-map>
          <span class="muted">Drag the pin to the door.</span>
          <div class="two">
            <label>Phone<input pInputText name="phone" type="tel" [ngModel]="it.phone" (ngModelChange)="patch({ phone: $event })" /></label>
            <label>Website<input pInputText name="website" [ngModel]="it.website" (ngModelChange)="patch({ website: $event })" /></label>
          </div>
          @if (it.id) { <label class="check"><p-checkbox name="closed" binary [ngModel]="it.closed" (ngModelChange)="patch({ closed: $event })" />This place is gone</label> }
          <label for="place-note">{{ it.id ? 'What should we know?' : 'What is it like?' }}</label>
          <textarea pTextarea id="place-note" name="note" rows="2" [ngModel]="it.note" (ngModelChange)="patch({ note: $event })"></textarea>
        </form>
      }
      <ng-template #footer>
        <p-button severity="secondary" [text]="true" label="Cancel" (onClick)="places.draft.set(null)" />
        <button type="submit" form="place-form" class="p-button p-component" [disabled]="!ready()">Send</button>
      </ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    .map { display: block; height: 10rem; overflow: hidden; margin-top: 0.5rem; border-radius: var(--p-content-border-radius); }
    .pin { display: block; color: var(--p-red-500); font-size: 2.25rem; }
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-top: 0.5rem; }
    .two label { display: grid; gap: 0.375rem; min-width: 0; }
    .check { display: flex; align-items: center; gap: 0.5rem; }
  `],
})
export class PlaceForm {
  protected readonly places = inject(Places);
  protected readonly kinds = [...KINDS];
  protected readonly address = addressAt;
  protected readonly draft = linkedSignal<PlaceDraft | null>(() => this.places.draft());
  protected readonly ready = computed(() => !!this.draft()?.title.trim() && !!this.draft()?.address.trim());
  protected readonly basemap = computed(() => this.places.map()?.basemap() ?? null);

  protected patch(change: Partial<PlaceDraft>): void {
    this.draft.update((draft) => (draft ? { ...draft, ...change } : draft));
  }
}
