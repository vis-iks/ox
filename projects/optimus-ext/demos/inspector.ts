import { Component, computed, signal } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { OxInspector, OxInspectorActions, OxInspectorFoot, OxInspectorHeader, OxInspectorStatus, OxInspectorTools } from 'optimus-ext/inspector';
import { OxInspectorSection } from 'optimus-ext/inspector-section';

interface Service {
  readonly id: string;
  readonly name: string;
  readonly owner: string;
}

const SERVICES: readonly Service[] = [
  { id: 'svc-1', name: 'checkout-api', owner: 'Ines Carvalho' },
  { id: 'svc-2', name: 'orders-worker', owner: 'Tom Visser' },
  { id: 'svc-3', name: 'search-index', owner: 'Mei Tanaka' },
];

const FRAME = 'position: relative; display: flex; height: 22rem; overflow: hidden; border: 1px solid var(--p-content-border-color)';

/**
 * Basic
 * A details pane beside the page: a title and subtitle, the content, and Close. Its phone sheet is off here (`phoneQuery`), so it stays in its frame.
 */
@Component({
  selector: 'ox-demo-inspector-basic',
  imports: [OxInspector, ButtonModule],
  template: `
    <div style="${FRAME}">
      <main style="flex: 1; padding: 1rem">
        @if (!open()) {
          <p-button label="Open the details" (onClick)="open.set(true)" />
        }
      </main>
      @if (open()) {
        <ox-inspector title="checkout-api" subtitle="svc-1" phoneQuery="not all" [navigable]="false" (onClose)="open.set(false)">
          <p style="margin: 0; padding: 0.875rem">Owned by Ines Carvalho.</p>
        </ox-inspector>
      }
    </div>
  `,
})
export class InspectorBasicDemo {
  readonly open = signal(true);
}

/**
 * Selection
 * The pane follows the selection: previous and next walk the list, sections fold, Escape closes it.
 */
@Component({
  selector: 'ox-demo-inspector-selection',
  imports: [OxInspector, OxInspectorSection, ButtonModule],
  template: `
    <div style="${FRAME}">
      <main style="flex: 1; display: flex; flex-direction: column; align-items: flex-start; padding: 0.5rem">
        @for (service of services; track service.id) {
          <p-button severity="secondary" [text]="true" [label]="service.name" (onClick)="selectedId.set(service.id)" />
        }
      </main>
      @if (selected(); as service) {
        <ox-inspector
          [title]="service.name"
          [subtitle]="service.id"
          phoneQuery="not all"
          [hasPrevious]="index() > 0"
          [hasNext]="index() < services.length - 1"
          (onPrevious)="selectedId.set(services[index() - 1].id)"
          (onNext)="selectedId.set(services[index() + 1].id)"
          (onClose)="selectedId.set(null)"
        >
          <ox-inspector-section heading="Details"><p style="margin: 0">Owner: {{ service.owner }}</p></ox-inspector-section>
          <ox-inspector-section heading="History" [count]="3" [collapsed]="true"><p style="margin: 0">Nothing yet.</p></ox-inspector-section>
        </ox-inspector>
      }
    </div>
  `,
})
export class InspectorSelectionDemo {
  readonly services = SERVICES;
  readonly selectedId = signal<string | null>('svc-2');
  protected readonly index = computed(() => SERVICES.findIndex((service) => service.id === this.selectedId()));
  protected readonly selected = computed(() => SERVICES[this.index()] ?? null);
}

/**
 * Phone
 * Under `phoneQuery` the pane is a bottom sheet: it opens at 45 % of the window; drag the header, press the handle or flick it to rest at the header or at 88 %. `onSheetHeight` tells how much of the window it covers.
 */
@Component({
  selector: 'ox-demo-inspector-phone',
  imports: [OxInspector],
  // A transformed frame holds the sheet, which is fixed to the window otherwise.
  template: `
    <div style="${FRAME}; height: 36rem; max-width: 24rem; transform: translate(0)">
      <main style="padding: 1rem">The sheet covers {{ covered() }} px of the window.</main>
      <ox-inspector title="checkout-api" subtitle="svc-1" phoneQuery="all" [navigable]="false" [(size)]="size" (onSheetHeight)="covered.set($event)">
        <p style="margin: 0; padding: 0.875rem">Owned by Ines Carvalho.</p>
      </ox-inspector>
    </div>
  `,
})
export class InspectorPhoneDemo {
  readonly size = signal<'peek' | 'half' | 'full'>('half');
  readonly covered = signal(0);
}

/**
 * Template
 * Each part is a slot: the heading, a status under it, tools beside Close, a row of actions and a foot. The buttons, the landmark's name and Escape stay the pane's.
 */
@Component({
  selector: 'ox-demo-inspector-template',
  imports: [OxInspector, OxInspectorHeader, OxInspectorStatus, OxInspectorTools, OxInspectorActions, OxInspectorFoot, ButtonModule],
  template: `
    <div style="${FRAME}">
      <main style="flex: 1; padding: 1rem">A list or a map.</main>
      <ox-inspector title="orders-worker" subtitle="svc-2" phoneQuery="not all" [navigable]="false">
        <ng-template oxInspectorHeader let-view>
          <h2 style="margin: 0; font-size: 1.125rem">{{ view.title }}</h2>
          <code>{{ view.subtitle }}</code>
        </ng-template>
        <ng-template oxInspectorStatus><span style="color: var(--p-green-500)">Healthy</span></ng-template>
        <ng-template oxInspectorTools><p-button icon="pi pi-star" severity="secondary" [text]="true" [rounded]="true" size="small" ariaLabel="Follow" /></ng-template>
        <ng-template oxInspectorActions><p-button label="Edit" size="small" /><p-button label="Restart" size="small" severity="secondary" /></ng-template>
        <ng-template oxInspectorFoot><p style="margin: 0; padding: 0.875rem; color: var(--p-text-muted-color)">Deployed 3 hours ago.</p></ng-template>
        <p style="margin: 0; padding: 0.875rem">Owned by Tom Visser.</p>
      </ox-inspector>
    </div>
  `,
})
export class InspectorTemplateDemo {}
