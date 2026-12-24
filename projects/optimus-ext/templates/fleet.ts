import { Component, computed, effect, inject, viewChild } from '@angular/core';
import { MessageService } from '@openng/optimus-ui/api';
import { OxMapShell, type ShellRailItem } from 'optimus-ext/map-shell';
import { Alarms } from './fleet/alarms';
import { AlarmsPanel } from './fleet/alarms-panel';
import { Areas } from './fleet/areas';
import { AreasPanel } from './fleet/areas-panel';
import { Care } from './fleet/care';
import { CarePanel } from './fleet/care-panel';
import { DriversPanel } from './fleet/drivers-panel';
import { Fleet } from './fleet/fleet-store';
import { HistoryPanel } from './fleet/history-panel';
import { LivePanel } from './fleet/live-panel';
import { FleetMap } from './fleet/map-view';
import { NoticeArea, Notices } from './fleet/notice';
import { Playback } from './fleet/playback';
import { Report } from './fleet/report';
import { ReportOptions } from './fleet/report-options';
import { ReportView } from './fleet/report-view';
import { ShareDialog } from './fleet/share';
import { VehicleForm } from './fleet/vehicle-form';

/**
 * Vehicles on a map, as in Traccar: where everybody is, areas that say who goes in and out, alarms with
 * their rules, any day played back, reports, service and drivers. The stores in `fleet/` (`Fleet`, `Areas`,
 * `Alarms`, `Playback`, `Report`, `Care`) hold everything in memory: put your server's positions and trips there.
 */
@Component({
  selector: 'ox-fleet-page',
  imports: [AlarmsPanel, AreasPanel, CarePanel, DriversPanel, FleetMap, HistoryPanel, LivePanel, NoticeArea, OxMapShell, ReportOptions, ReportView, ShareDialog, VehicleForm],
  providers: [Alarms, Areas, Care, Fleet, MessageService, Notices, Playback, Report],
  template: `
    <ox-map-shell railLabels [items]="items()" [(panel)]="fleet.panel" [sidebarTitle]="title()" [sidebarView]="view()">
      <div oxShellSidebar>
        @switch (fleet.panel()) {
          @case ('live') { <ox-fleet-live /> }
          @case ('areas') { <ox-fleet-areas /> }
          @case ('alarms') { <ox-fleet-alarms /> }
          @case ('history') { <ox-fleet-history /> }
          @case ('reports') { <ox-fleet-report-options /> }
          @case ('care') { <ox-fleet-care /> }
          @case ('drivers') { <ox-fleet-drivers /> }
        }
      </div>
      <ox-fleet-map [basemap]="basemap" />
      @if (fleet.panel() === 'reports') { <ox-fleet-report /> }
    </ox-map-shell>
    <ox-fleet-share />
    <ox-fleet-vehicle-form />
    <ox-fleet-notices [class.raised]="fleet.panel() === 'history'" />
  `,
  styles: `
    :host { display: flex; flex-direction: column; height: 100%; min-height: 0; }
    ox-map-shell { flex: 1; min-height: 0; }
  `,
})
export class FleetPage {
  readonly basemap: string | null = 'https://tiles.openfreemap.org/styles/liberty';
  readonly fleet = inject(Fleet);
  readonly alarms = inject(Alarms);
  readonly areas = inject(Areas);
  readonly care = inject(Care);
  readonly items = computed<readonly ShellRailItem[]>(() => [
    { id: 'live', label: 'Live', icon: 'pi pi-truck' },
    { id: 'alarms', label: 'Alarms', icon: 'pi pi-bell', badge: this.alarms.unseen() || null },
    { id: 'history', label: 'History', icon: 'pi pi-history' },
    { id: 'reports', label: 'Reports', icon: 'pi pi-chart-bar' },
    { id: 'areas', label: 'Areas', icon: 'pi pi-map' },
    { id: 'care', label: 'Service', icon: 'pi pi-wrench', badge: this.care.late() || null },
    { id: 'drivers', label: 'Drivers', icon: 'pi pi-users' },
  ]);
  readonly title = computed(() => this.items().find((item) => item.id === this.fleet.panel())?.label ?? '');
  /** What the panel shows; a new view starts at its top. */
  readonly view = computed(() => ({ live: this.fleet.selected(), alarms: this.alarms.openId(), areas: this.areas.draft()?.id })[this.fleet.panel() as string] ?? null);
  private readonly shell = viewChild.required(OxMapShell);

  constructor() {
    effect(() => this.fleet.shell.set(this.shell()));
  }
}
