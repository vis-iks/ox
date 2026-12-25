import { Component, computed, input, output } from '@angular/core';
import type { Drawn } from './drawn';
import type { Options } from './model';
import { REDUCES, format, reduced } from './units';

/**
 * Which colour is which line, with the numbers you ask for. Press a name to see only that one, and with Ctrl or
 * Shift to hide it or bring it back.
 */
@Component({
  selector: 'ox-monitoring-legend',
  template: `
    @if (options().legend === 'table') {
      <table>
        <thead><tr><th scope="col"><span class="hidden">Line</span></th>@for (own of shows(); track own.id) { <th scope="col">{{ own.name }}</th> }</tr></thead>
        <tbody>
          @for (own of rows(); track own.line.id) {
            <tr><th scope="row"><button type="button" [class.off]="hidden().has(own.line.id)" [attr.aria-pressed]="!hidden().has(own.line.id)" [title]="hint" (click)="press(own.line.id, $event)"><i [class]="own.line.draw" [class.dashed]="own.line.dashed" [style.--hue]="own.line.colour"></i><span class="name">{{ own.line.name }}</span></button></th>@for (value of own.values; track $index) { <td>{{ value }}</td> }</tr>
          }
        </tbody>
      </table>
    } @else {
      <ul>
        @for (own of rows(); track own.line.id) {
          <li><button type="button" [class.off]="hidden().has(own.line.id)" [attr.aria-pressed]="!hidden().has(own.line.id)" [title]="hint" (click)="press(own.line.id, $event)"><i [class]="own.line.draw" [class.dashed]="own.line.dashed" [style.--hue]="own.line.colour"></i><span class="name">{{ own.line.name }}</span>@for (value of own.values; track $index) { <span class="value"><small>{{ shows()[$index].name }}</small> {{ value }}</span> }</button></li>
        }
      </ul>
    }
  `,
  styles: `
    :host { display: block; min-width: 0; overflow: auto; scrollbar-width: thin; font-size: 0.8125rem; line-height: 1.375rem; }
    ul { display: flex; flex-wrap: wrap; gap: 0 0.875rem; margin: 0; padding: 0; list-style: none; }
    li { min-width: 0; max-width: 100%; }
    button { display: inline-flex; align-items: center; gap: 0.375rem; max-width: 100%; min-width: 0; padding: 0 0.25rem; border: 0; border-radius: var(--p-border-radius-sm); background: none; color: var(--p-text-color); font: inherit; cursor: pointer; outline-color: transparent; }
    button:hover { background: var(--p-content-hover-background); }
    button:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: -1px; box-shadow: var(--p-focus-ring-shadow); }
    i { flex: none; width: 0.875rem; height: 0; border-top: 3px solid var(--hue); border-radius: 2px; }
    i.dashed { border-top-style: dashed; border-radius: 0; }
    :is(i.area, i.bars) { width: 0.625rem; height: 0.625rem; border: 0; background: var(--hue); }
    .off { color: var(--p-text-muted-color); text-decoration: line-through; }
    .off i { opacity: 0.35; }
    .name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .value { white-space: nowrap; font-variant-numeric: tabular-nums; }
    small { color: var(--p-text-muted-color); font-size: 0.75rem; }
    table { width: 100%; border-collapse: collapse; }
    thead th { position: sticky; top: 0; z-index: 1; background: var(--p-content-background); color: var(--p-text-muted-color); font-weight: 400; font-size: 0.75rem; text-align: end; }
    th, td { padding: 0 0.25rem; }
    tbody th { max-width: 0; min-width: 4rem; width: 60%; padding: 0; font-weight: 400; text-align: start; }
    td { text-align: end; white-space: nowrap; font-variant-numeric: tabular-nums; }
    tbody tr + tr { border-top: 1px solid color-mix(in srgb, var(--p-content-border-color) 60%, transparent); }
    .hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  `,
})
export class Legend {
  readonly lines = input.required<readonly Drawn[]>();
  readonly options = input.required<Options>();
  readonly hidden = input<ReadonlySet<string>>(new Set());
  readonly hiddenChange = output<ReadonlySet<string>>();
  protected readonly hint = 'Press to see only this one, with Ctrl to hide it';
  protected readonly shows = computed(() => REDUCES.filter(({ id }) => this.options().legendShows.includes(id)));
  protected readonly rows = computed(() => this.lines().map((line) => ({ line, values: this.shows().map(({ id }) => format(reduced(line, id), this.options().unit, this.options().decimals)) })));

  protected press(id: string, event: MouseEvent): void {
    const [all, hidden] = [this.lines().map((own) => own.id), new Set(this.hidden())];
    if (event.ctrlKey || event.metaKey || event.shiftKey) {
      if (!hidden.delete(id)) hidden.add(id);
      return this.hiddenChange.emit(hidden);
    }
    // Pressing the only one that is left brings all of them back.
    const alone = !hidden.has(id) && all.filter((own) => !hidden.has(own)).length === 1;
    this.hiddenChange.emit(new Set(alone ? [] : all.filter((own) => own !== id)));
  }
}
