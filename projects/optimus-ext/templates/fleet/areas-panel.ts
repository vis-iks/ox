import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { AreaForm } from './area-form';
import { type Area, Areas, isInside, ringOf, sizeOf } from './areas';
import { Fleet } from './fleet-store';
import { LOOK } from './look';

/** The areas you watch, and who is in them now. */
@Component({
  selector: 'ox-fleet-areas',
  imports: [AreaForm, Button, OxEmptyState],
  template: `
    @if (areas.draft()) {
      <ox-fleet-area-form />
    } @else {
      <div class="line between tight">
        <span class="muted">You hear it when a vehicle goes in or out.</span>
        <p-button size="small" icon="pi pi-plus" label="New area" [style]="{ whiteSpace: 'nowrap' }" (onClick)="begin()" />
      </div>
      @if (list().length) {
        <ul class="rows">
          @for (own of list(); track own.area.id) {
            <li class="row">
              <span class="patch" [style.--color]="own.area.color" aria-hidden="true"></span>
              <span class="text"><button type="button" class="main" [attr.data-ox-return-focus]="own.area.id" (click)="open(own.area)">{{ own.area.name }}</button><span class="muted">{{ own.size }} · {{ own.when }}</span><span class="muted">{{ own.inside.length ? own.inside.join(', ') + ' in it now' : 'Nobody in it now' }}</span></span>
              <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Delete ' + own.area.name" (onClick)="areas.remove(own.area.id)" />
            </li>
          }
        </ul>
      } @else {
        <ox-empty-state icon="pi pi-map" title="No areas yet" text="Draw one around the depot, a customer or a street where trucks may not come." actionLabel="Draw an area" actionIcon="pi pi-plus" (onAction)="begin()" />
      }
    }
  `,
  styles: [LOOK, `.patch { flex: none; width: 1.75rem; height: 1.75rem; border: 2px solid var(--color); border-radius: var(--p-border-radius-md); background: color-mix(in srgb, var(--color) 20%, transparent); }`],
})
export class AreasPanel {
  protected readonly areas = inject(Areas);
  protected readonly fleet = inject(Fleet);
  protected readonly list = computed(() => this.areas.all().map((area) => ({
    area,
    size: sizeOf(area),
    when: area.enter && area.leave ? 'In and out' : area.enter ? 'On the way in' : area.leave ? 'On the way out' : 'No alarm',
    inside: this.fleet.vehicles().filter((it) => (!area.vehicles.length || area.vehicles.includes(it.id)) && isInside(area, this.fleet.lives().get(it.id)!.position)).map((it) => it.name),
  })));

  protected begin(): void {
    this.areas.begin();
    this.fold();
  }

  protected open(area: Area): void {
    this.areas.open(area.id);
    this.fleet.frame(ringOf(area));
  }

  /** On a phone the panel makes place for drawing. */
  private fold(): void {
    if (this.fleet.shell()?.isPhone()) this.fleet.shell()?.folded.set(true);
  }
}
