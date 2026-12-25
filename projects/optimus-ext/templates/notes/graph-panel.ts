import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Popover } from '@openng/optimus-ui/popover';
import { Slider } from '@openng/optimus-ui/slider';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { OxInspectorSection } from 'optimus-ext/inspector-section';
import { OxSwatches } from 'optimus-ext/swatches';
import type { Forces } from './force';
import type { GraphShow } from './graph-model';
import { GROUP_COLORS, GraphSetup, colorOf } from './graph-setup';
import { LOOK } from './look';

/** What the graph shows, the colours of its groups, and how hard it pulls. */
@Component({
  selector: 'ox-notes-graph-panel',
  imports: [Button, FormsModule, InputText, OxFocusBack, OxInspectorSection, OxSwatches, Popover, Slider, ToggleSwitch],
  template: `
    <ox-inspector-section heading="Show">
      <div class="stack tight">
        <input pInputText pSize="small" type="search" placeholder="Search, as path:Boats" aria-label="Only notes that answer this search" [ngModel]="setup.query()" (ngModelChange)="setup.query.set($event)" />
        @for (one of shows; track one.id) { <label class="line"><span class="grow small">{{ one.name }}</span><p-toggleswitch [ngModel]="setup.show()[one.id]" (ngModelChange)="toggle(one.id, $event)" [ariaLabel]="one.name" /></label> }
      </div>
    </ox-inspector-section>
    <ox-inspector-section heading="Groups" [count]="setup.groups().length || null">
      <div class="stack tight">
        @for (group of setup.groups(); track group.id) {
          <div class="line">
            <button type="button" class="color focus" [style.background]="colorOf(group.color)" [attr.aria-label]="'Colour of ' + (group.query || 'this group')" aria-haspopup="dialog" (click)="pick.toggle($event)"></button>
            <p-popover #pick appendTo="body"><ox-swatches [options]="colors" [ngModel]="group.color" (ngModelChange)="setup.change(group.id, { color: $event }); pick.hide()" ariaLabel="Colour of the group" /></p-popover>
            <input pInputText pSize="small" class="grow" placeholder="Search, as tag:#boats" [attr.aria-label]="'Search of group ' + ($index + 1)" [ngModel]="group.query" (ngModelChange)="setup.change(group.id, { query: $event })" />
            <p-button size="small" severity="secondary" [text]="true" icon="pi pi-times" [ariaLabel]="'Remove the group ' + group.query" (onClick)="setup.remove(group.id)" />
          </div>
        }
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Add a group" (onClick)="setup.add()" />
      </div>
    </ox-inspector-section>
    <ox-inspector-section heading="Forces" [collapsed]="true">
      <div class="stack">
        @for (one of pulls; track one.id) { <div class="stack tight"><span class="small">{{ one.name }}</span><p-slider [min]="one.min" [max]="one.max" [step]="one.step" [ngModel]="setup.forces()[one.id]" (ngModelChange)="pull(one.id, $event)" [ariaLabel]="one.name" /></div> }
        <div class="stack tight"><span class="small">Names while zoomed out</span><p-slider [min]="0" [max]="1" [step]="0.05" [ngModel]="setup.names()" (ngModelChange)="setup.names.set($event)" ariaLabel="Names while zoomed out" /></div>
      </div>
    </ox-inspector-section>
  `,
  styles: [LOOK, `
    :host { display: block; }
    p-popover { display: contents; }
    input { width: 100%; }
    p-slider { display: block; padding: 0.375rem 0.5rem; }
    .color { flex: none; width: 1.25rem; height: 1.25rem; padding: 0; border: 0 none; border-radius: 50%; cursor: pointer; }
  `],
})
export class GraphPanel {
  protected readonly setup = inject(GraphSetup);
  protected readonly colors = [...GROUP_COLORS];
  protected readonly colorOf = colorOf;
  protected readonly shows: readonly { readonly id: keyof GraphShow; readonly name: string }[] = [
    { id: 'tags', name: 'Tags' },
    { id: 'pictures', name: 'Pictures' },
    { id: 'missing', name: 'Notes that are not there yet' },
    { id: 'loose', name: 'Notes without links' },
  ];
  protected readonly pulls: readonly { readonly id: keyof Forces; readonly name: string; readonly min: number; readonly max: number; readonly step: number }[] = [
    { id: 'center', name: 'To the middle', min: 0, max: 1, step: 0.05 },
    { id: 'repel', name: 'Away from each other', min: 0, max: 1, step: 0.05 },
    { id: 'pull', name: 'Pull of a line', min: 0, max: 1, step: 0.05 },
    { id: 'distance', name: 'Length of a line', min: 30, max: 300, step: 10 },
  ];
  protected toggle(id: keyof GraphShow, on: boolean): void {
    this.setup.show.update((all) => ({ ...all, [id]: on }));
  }
  protected pull(id: keyof Forces, value: number): void {
    this.setup.forces.update((all) => ({ ...all, [id]: value }));
  }
}
