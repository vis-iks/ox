import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { Textarea } from '@openng/optimus-ui/textarea';
import { OxInspectorSection } from 'optimus-ext/inspector-section';
import { PANEL_KINDS } from './board-actions';
import { Current } from './current';
import { LOOK } from './look';
import type { Options, Panel, PanelKind } from './model';
import { LimitOptions } from './options-limits';
import { LineOptions } from './options-lines';
import { LookOptions } from './options-look';
import { WordOptions } from './options-words';
import { UNITS } from './units';

/** Which groups of options there are for a kind. */
const HAS: Readonly<Record<'look' | 'unit' | 'limits' | 'words' | 'lines', readonly PanelKind[]>> = {
  look: ['lines', 'number', 'gauge', 'bars', 'table'],
  unit: ['lines', 'number', 'gauge', 'bars', 'table', 'heat', 'states'],
  limits: ['lines', 'number', 'gauge', 'bars', 'table', 'states'],
  words: ['states'],
  lines: ['lines', 'number', 'gauge', 'bars', 'table', 'states'],
};

/** Everything about a panel but its queries: what it is called, what kind it is and how it looks. */
@Component({
  selector: 'ox-monitoring-panel-options',
  imports: [FormsModule, InputNumber, InputText, LimitOptions, LineOptions, LookOptions, OxInspectorSection, Select, Textarea, WordOptions],
  template: `
    @let own = panel();
    <div class="stack first">
      <div class="field"><label for="monitoring-kind">Shown as</label>
        <p-select inputId="monitoring-kind" size="small" fluid appendTo="body" scrollHeight="24rem" optionLabel="name" optionValue="id" [options]="$any(kinds)" [ngModel]="own.kind" (ngModelChange)="kindChange.emit($event)">
          <ng-template #selectedItem let-one><span class="line"><i [class]="$any(one).icon" aria-hidden="true"></i>{{ one.name }}</span></ng-template>
          <ng-template #item let-one><span class="line"><i [class]="$any(one).icon" aria-hidden="true"></i>{{ one.name }}</span></ng-template>
        </p-select>
      </div>
      <div class="field"><label for="monitoring-title">Title</label><input pInputText pSize="small" id="monitoring-title" autocomplete="off" [ngModel]="own.title" (ngModelChange)="set({ title: $event })" /></div>
      <div class="field"><label for="monitoring-note">What it shows</label><textarea pTextarea pSize="small" id="monitoring-note" rows="1" [autoResize]="true" placeholder="Behind the i next to the title" [ngModel]="own.note" (ngModelChange)="set({ note: $event })"></textarea></div>
      @if (repeats().length > 1) { <div class="field"><label for="monitoring-repeat">Once for each</label><p-select inputId="monitoring-repeat" size="small" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="$any(repeats())" [ngModel]="own.repeat" (ngModelChange)="set({ repeat: $event })" /></div> }
    </div>
    @if (has('look')) { <ox-inspector-section heading="How it looks" [(collapsed)]="folded.look"><ox-monitoring-look-options [kind]="own.kind" [options]="own.options" (change)="option($event)" /></ox-inspector-section> }
    @if (has('unit')) {
      <ox-inspector-section heading="Unit" [(collapsed)]="folded.unit">
        <div class="unit">
          <div class="field"><label for="monitoring-unit">Unit</label><p-select inputId="monitoring-unit" size="small" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="$any(units)" [ngModel]="own.options.unit" (ngModelChange)="option({ unit: $event })" /></div>
          <div class="field"><label for="monitoring-decimals">Decimals</label><p-inputnumber inputId="monitoring-decimals" size="small" fluid placeholder="Fitting" [min]="0" [max]="6" [ngModel]="own.options.decimals" (ngModelChange)="option({ decimals: $event ?? null })" /></div>
        </div>
      </ox-inspector-section>
    }
    @if (has('limits')) { <ox-inspector-section heading="Limits" [count]="own.options.thresholds.length || null" [(collapsed)]="folded.limits"><ox-monitoring-limits [options]="own.options" [onChart]="own.kind === 'lines'" (change)="option($event)" /></ox-inspector-section> }
    @if (has('words')) { <ox-inspector-section heading="Words for values" [count]="own.options.words.length || null" [(collapsed)]="folded.words"><ox-monitoring-words [options]="own.options" (change)="option($event)" /></ox-inspector-section> }
    @if (has('lines')) { <ox-inspector-section heading="One line different" [count]="own.options.overrides.length || null" [(collapsed)]="folded.lines"><ox-monitoring-line-options [kind]="own.kind" [names]="names()" [options]="own.options" (change)="option($event)" /></ox-inspector-section> }
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; }
    .first { gap: 0.875rem; padding: 0.75rem; }
    .line i { color: var(--p-text-muted-color); }
    .unit { display: grid; grid-template-columns: 2fr 1fr; gap: 0.75rem; }
  `],
})
export class PanelOptions {
  private readonly current = inject(Current);
  readonly panel = input.required<Panel>();
  /** What its lines are called now. */
  readonly names = input<readonly string[]>([]);
  readonly panelChange = output<Panel>();
  /** Another kind can need other queries, so the editor does that. */
  readonly kindChange = output<PanelKind>();
  protected readonly kinds = PANEL_KINDS;
  protected readonly units = UNITS;
  protected readonly folded = { look: signal(false), unit: signal(false), limits: signal(false), words: signal(false), lines: signal(false) };
  protected readonly repeats = computed(() => [{ id: null, name: 'Only once' }, ...this.current.board()!.variables.filter(({ kind }) => kind !== 'text').map(({ name, label }) => ({ id: name, name: label || name }))]);

  protected has(group: keyof typeof HAS): boolean {
    return HAS[group].includes(this.panel().kind);
  }
  protected set(patch: Partial<Panel>): void {
    this.panelChange.emit({ ...this.panel(), ...patch });
  }
  protected option(patch: Partial<Options>): void {
    this.set({ options: { ...this.panel().options, ...patch } });
  }
}
