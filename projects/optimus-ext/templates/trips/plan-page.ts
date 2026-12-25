import { Component, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxMapShell, OxShellSidebarHead } from 'optimus-ext/map-shell';
import { OxSideSheet } from 'optimus-ext/side-sheet';
import { Atlas } from './atlas';
import { DayStrip } from './day-strip';
import type { Trip } from './model';
import { NameDialog } from './name-dialog';
import { PlaceCard } from './place-card';
import { Plan } from './plan';
import { PlanPanel } from './plan-panel';
import { TripMap } from './trip-map';

/** The plan at the left, the map at the right, and the card of a place beside it. On a phone the plan and the card are a sheet over the map. */
@Component({
  selector: 'ox-trips-plan-page',
  imports: [Button, DayStrip, NameDialog, OxMapShell, OxShellSidebarHead, OxSideSheet, PlaceCard, PlanPanel, TripMap],
  template: `
    <ox-map-shell sidebarTitle="Plan" [(folded)]="folded" [(sheet)]="sheet" [inspectorOpen]="phone() && !!stop()" [inspectorTitle]="title()" (onInspectorClose)="atlas.selected.set(null)" (onSheetHeight)="height.set($event)">
      <ng-template oxShellSidebarHead><ox-trips-day-strip /></ng-template>
      <div oxShellSidebar class="plan"><ox-trips-plan-panel [trip]="trip()" /></div>
      <div oxShellInspector class="card">@if (phone() && stop(); as own) { <ox-trips-place-card [trip]="trip()" [stop]="own" /> }</div>
      <div class="area">
        <ox-trips-map />
        @if (!phone() && stop(); as own) { <ox-side-sheet side="end" closable [title]="title()" (onClose)="atlas.selected.set(null)"><div class="card"><ox-trips-place-card [trip]="trip()" [stop]="own" /></div></ox-side-sheet> }
      </div>
    </ox-map-shell>
    @if (phone() && !stop()) { <p-button class="turn" [style.bottom]="up() ? '1rem' : 'calc(' + height() + 'px + 0.75rem)'" [rounded]="true" [icon]="up() ? 'pi pi-map' : 'pi pi-list'" [label]="up() ? 'Map' : 'Plan'" (onClick)="turn()" /> }
    <ox-trips-name-dialog />
  `,
  styles: `
    :host { position: relative; display: block; height: 100%; min-height: 0; }
    ox-map-shell { height: 100%; --p-oxmapshell-sidebar-width: clamp(23rem, 36vw, 34rem); --p-oxsidesheet-body-padding: 0; }
    .plan { height: 100%; min-height: 0; }
    .card { padding: 1rem; }
    .area { position: absolute; inset: 0; display: flex; --ox-side-sheet-width: clamp(19rem, 26vw, 23rem); }
    ox-trips-map { flex: 1; min-width: 0; }
    .turn { position: absolute; inset-inline: 0; z-index: 6; width: fit-content; margin-inline: auto; }
  `,
})
export class PlanPage {
  protected readonly atlas = inject(Atlas);
  private readonly plan = inject(Plan);
  readonly trip = input.required<Trip>();
  private readonly shell = viewChild.required(OxMapShell);
  protected readonly phone = computed(() => this.shell().isPhone());
  protected readonly folded = signal(false);
  protected readonly sheet = signal<'half' | 'full'>('half');
  protected readonly stop = computed(() => { const own = this.plan.get(this.atlas.selected()); return own?.trip === this.trip().id ? own : null; });
  protected readonly title = computed(() => { const own = this.stop(); return own ? this.plan.titleOf(own) : ''; });
  protected readonly height = signal(0);
  /** On a phone: the plan takes the whole screen. */
  protected readonly up = computed(() => !this.folded() && this.sheet() === 'full');

  constructor() {
    effect((onCleanup) => {
      this.atlas.shell.set(this.shell());
      onCleanup(() => this.atlas.shell.set(null));
    });
  }
  /** The plan and the map in turns. */
  protected turn(): void {
    const up = this.up();
    this.folded.set(up);
    this.sheet.set(up ? 'half' : 'full');
  }
}
