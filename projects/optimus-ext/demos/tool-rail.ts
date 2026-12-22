import { Component, signal } from '@angular/core';
import { OxToolRail, type OxToolRailItem } from 'optimus-ext/tool-rail';

const TOOLS: readonly OxToolRailItem[] = [
  { id: 'select', icon: 'pi pi-arrow-up-left', label: 'Select', shortcut: 'V', group: 'pick' },
  { id: 'hand', icon: 'pi pi-arrows-alt', label: 'Hand', shortcut: 'H', group: 'pick' },
  { id: 'pin', icon: 'pi pi-map-marker', label: 'Pin', shortcut: 'P', group: 'draw' },
  { id: 'line', icon: 'pi pi-share-alt', label: 'Line', shortcut: 'L', group: 'draw' },
  { id: 'area', icon: 'pi pi-stop', label: 'Area', group: 'draw', disabled: true },
];

/**
 * Vertical
 * A card for the corner of a stage. Tooltips read "Label (K)"; it is one tab stop and the up and down arrows move between tools.
 */
@Component({
  selector: 'ox-demo-tool-rail-vertical',
  imports: [OxToolRail],
  template: `<ox-tool-rail [tools]="tools" [(active)]="tool" ariaLabel="Tools" /><p>Tool: {{ tool() }}</p>`,
})
export class ToolRailVerticalDemo {
  readonly tools = TOOLS;
  readonly tool = signal<string | null>('select');
}

/**
 * Horizontal, without a card
 * A bar of tools to sit inside another bar: `card` off takes the border and shadow away.
 */
@Component({
  selector: 'ox-demo-tool-rail-horizontal',
  imports: [OxToolRail],
  template: `<ox-tool-rail [tools]="tools" [(active)]="tool" orientation="horizontal" [card]="false" ariaLabel="Tools" />`,
})
export class ToolRailHorizontalDemo {
  readonly tools = TOOLS;
  readonly tool = signal<string | null>('hand');
}
