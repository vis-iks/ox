import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { TooltipModule } from '@openng/optimus-ui/tooltip';
import { formatArea, formatDistance } from 'optimus-ext/geo';
import {
  EMPTY_MEASURE,
  type MeasureControl,
  type MeasureKind,
  type MeasureLeg,
  type MeasureValue,
  measurable,
  measureLegs,
  measureTotals,
} from './map-measure-model';
import type { LngLat } from 'optimus-ext/geo';
import { map } from 'rxjs';
import { MapMeasurePanelStyle } from './map-measure-panel-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MapMeasurePanelPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  header?: Record<string, unknown>;
  kind?: Record<string, unknown>;
  points?: Record<string, unknown>;
  row?: Record<string, unknown>;
  marker?: Record<string, unknown>;
  text?: Record<string, unknown>;
  length?: Record<string, unknown>;
  remove?: Record<string, unknown>;
  hint?: Record<string, unknown>;
  totals?: Record<string, unknown>;
  total?: Record<string, unknown>;
  actions?: Record<string, unknown>;
  button?: Record<string, unknown>;
}

/**
 * The texts of the panel: the words are top-level keys of Optimus's `translation`; the ones a
 * screen reader gets (`kindLabel`, `pointsLabel`, `undo`, `redo`, `clear`, `remove` with `{number}`)
 * are under `translation.aria`. `point` takes `{number}` too.
 */
export const MAP_MEASURE_PANEL_TRANSLATION_KEYS = {
  line: 'oxMapMeasurePanelLine',
  area: 'oxMapMeasurePanelArea',
  start: 'oxMapMeasurePanelStart',
  point: 'oxMapMeasurePanelPoint',
  length: 'oxMapMeasurePanelLength',
  perimeter: 'oxMapMeasurePanelPerimeter',
  size: 'oxMapMeasurePanelSize',
  hintLine: 'oxMapMeasurePanelHintLine',
  hintArea: 'oxMapMeasurePanelHintArea',
  hintMoreLine: 'oxMapMeasurePanelHintMoreLine',
  hintMoreArea: 'oxMapMeasurePanelHintMoreArea',
  kindLabel: 'oxMapMeasurePanelKind',
  pointsLabel: 'oxMapMeasurePanelPoints',
  undo: 'oxMapMeasurePanelUndo',
  redo: 'oxMapMeasurePanelRedo',
  clear: 'oxMapMeasurePanelClear',
  remove: 'oxMapMeasurePanelRemove',
} as const;
type TextKey = keyof typeof MAP_MEASURE_PANEL_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  line: 'Line',
  area: 'Area',
  start: 'Start',
  point: 'Point {number}',
  length: 'Length',
  perimeter: 'Perimeter',
  size: 'Area',
  hintLine: 'Click the map to start a line.',
  hintArea: 'Click the map to start an area.',
  hintMoreLine: 'Click to add a point; a line needs two.',
  hintMoreArea: 'Click to add points; an area needs three.',
  kindLabel: 'Measure',
  pointsLabel: 'Points',
  undo: 'Undo',
  redo: 'Redo',
  clear: 'Clear',
  remove: 'Remove point {number}',
};
const SPOKEN: readonly TextKey[] = ['kindLabel', 'pointsLabel', 'undo', 'redo', 'clear', 'remove'];

/** A row of the list, with its words made. */
export interface MeasureRow {
  /** 1-based, as drawn on the map. */
  readonly number: number;
  /** The index of the point, for removing it. */
  readonly point: number;
  /** The leg that ends here, `null` for the first point. */
  readonly leg: number | null;
  /** "Start", "Point 2". */
  readonly name: string;
  /** Formatted length of the leg that ends here. */
  readonly length: string | null;
}

const MAP_MEASURE_PANEL_INSTANCE = new InjectionToken<OxMapMeasurePanel>('MAP_MEASURE_PANEL_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * What `ox-map-measure` measures: the total (an area with its perimeter), and under it the points on a
 * line with the length of the leg to each. Pointing at a row highlights its leg on the map, × removes the
 * point. Over them Line or Area, undo, redo and clear. Until there is something to measure it says what to
 * click. In a corner of the map (`oxCorner`) it is a card. Give it the measure (`#m` on `ox-map-measure`); without one it shows `value` read-only.
 *
 * ```html
 * <ox-map-measure #m [(value)]="drawing" /> … <ox-map-measure-panel [measure]="m" />
 * ```
 */
@Component({
  selector: 'ox-map-measure-panel',
  imports: [Bind, FormsModule, ButtonModule, SelectButton, TooltipModule],
  template: `
    @let t = texts();
    @let m = measure();
    @if (m) {
      <div [class]="cx('header')" [pBind]="ptm('header')">
        <p-selectbutton
          [class]="cx('kind')"
          [pt]="part('kind')"
          [options]="kinds()"
          optionLabel="label"
          optionValue="value"
          [allowEmpty]="false"
          size="small"
          [attr.aria-label]="t.kindLabel"
          [ngModel]="current().kind"
          [ngModelOptions]="{ standalone: true }"
          (ngModelChange)="m.setKind($event)"
        />
        @if (current().points.length || m.canUndo() || m.canRedo()) {
          <div [class]="cx('actions')" [pBind]="ptm('actions')">
            <p-button type="button" size="small" severity="secondary" [text]="true" icon="pi pi-undo" [styleClass]="cx('button')" [pt]="part('button')" [ariaLabel]="t.undo" [pTooltip]="t.undo" tooltipPosition="top" [disabled]="!m.canUndo()" (onClick)="m.undo()" />
            <p-button type="button" size="small" severity="secondary" [text]="true" icon="pi pi-refresh" [styleClass]="cx('button')" [pt]="part('button')" [ariaLabel]="t.redo" [pTooltip]="t.redo" tooltipPosition="top" [disabled]="!m.canRedo()" (onClick)="m.redo()" />
            <p-button type="button" size="small" severity="secondary" [text]="true" icon="pi pi-trash" [styleClass]="cx('button')" [pt]="part('button')" [ariaLabel]="t.clear" [pTooltip]="t.clear" tooltipPosition="top" [disabled]="!current().points.length" (onClick)="m.clear()" />
          </div>
        }
      </div>
    }
    @if (totals(); as totals) {
      <dl [class]="cx('totals')" [pBind]="ptm('totals')">
        @for (item of totals; track item.label) {
          <div [class]="cx('total')" [pBind]="ptm('total')">
            <dt>{{ item.label }}</dt>
            <dd>{{ item.value }}</dd>
          </div>
        }
      </dl>
    }
    @if (rows().length) {
      <ol [class]="cx('points')" [pBind]="ptm('points')" [attr.aria-label]="t.pointsLabel" (mouseleave)="m?.hover.set(null)">
        @for (row of rows(); track row.point) {
          <li [class]="cx('row', { hot: row.leg !== null && row.leg === m?.hover() })" [pBind]="ptm('row')" (mouseenter)="m?.hover.set(row.leg)">
            <span [class]="cx('marker')" [pBind]="ptm('marker')" aria-hidden="true"></span>
            <span [class]="cx('text')" [pBind]="ptm('text')">{{ row.name }}</span>
            @if (row.length) {
              <span [class]="cx('length')" [pBind]="ptm('length')">{{ row.length }}</span>
            }
            @if (m) {
              <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [styleClass]="cx('remove')" [pt]="part('remove')" [ariaLabel]="remove(row.number)" (onClick)="m.removePoint(row.point)" />
            }
          </li>
        }
      </ol>
    }
    @if (!totals()) {
      <p [class]="cx('hint')" [pBind]="ptm('hint')">{{ hint() }}</p>
    }
  `,
  providers: [MapMeasurePanelStyle, { provide: MAP_MEASURE_PANEL_INSTANCE, useExisting: OxMapMeasurePanel }, { provide: PARENT_INSTANCE, useExisting: OxMapMeasurePanel }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxMapMeasurePanel extends BaseComponent<MapMeasurePanelPassThrough> {
  componentName = 'OxMapMeasurePanel';
  $pcOxMapMeasurePanel: OxMapMeasurePanel | undefined = inject(MAP_MEASURE_PANEL_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapMeasurePanelStyle);

  /** The measure it lists and edits (`ox-map-measure`, or anything with its shape); without it the panel only shows `value`. */
  readonly measure = input<MeasureControl | null>(null);
  /** What to show when there is no `measure`. */
  readonly value = input<MeasureValue>(EMPTY_MEASURE);
  /** The snapped line the legs are cut from, when there is no `measure`. */
  readonly line = input<readonly LngLat[] | null>(null);
  /** The language of the lengths and areas; the browser's by default. */
  readonly locale = input<string | undefined>(undefined);

  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly current = computed<MeasureValue>(() => this.measure()?.value() ?? this.value());
  private readonly legs = computed<readonly MeasureLeg[]>(() => this.measure()?.legs() ?? measureLegs(this.value(), this.line()));
  private readonly total = computed(() => {
    const measure = this.measure();
    return measure ? measure.totals() : measureTotals(this.value(), this.line());
  });
  protected readonly kinds = computed<{ label: string; value: MeasureKind }[]>(() => [
    { label: this.texts().line, value: 'line' },
    { label: this.texts().area, value: 'area' },
  ]);

  protected readonly rows = computed<readonly MeasureRow[]>(() => {
    const texts = this.texts();
    const locale = this.locale();
    const points = this.current().points;
    const legs = this.legs();
    return points.map((_, point) => {
      const leg = point === 0 ? -1 : legs.findIndex((one) => one.to === point && one.from === point - 1);
      const found = leg >= 0 ? legs[leg] : null;
      return {
        number: point + 1,
        point,
        leg: found ? leg : null,
        name: point === 0 ? texts.start : fill(texts.point, { number: point + 1 }),
        length: found ? formatDistance(found.length, locale) : null,
      };
    });
  });
  protected readonly totals = computed<readonly { readonly label: string; readonly value: string }[] | null>(() => {
    const value = this.current();
    if (!measurable(value)) return null;
    const t = this.texts();
    const total = this.total();
    const locale = this.locale();
    return value.kind === 'line'
      ? [{ label: t.length, value: formatDistance(total.length, locale) }]
      : [
          { label: t.size, value: formatArea(total.area ?? 0, locale) },
          { label: t.perimeter, value: formatDistance(total.length, locale) },
        ];
  });
  protected readonly hint = computed(() => {
    const t = this.texts();
    const value = this.current();
    if (!value.points.length) return value.kind === 'area' ? t.hintArea : t.hintLine;
    return value.kind === 'area' ? t.hintMoreArea : t.hintMoreLine;
  });

  protected part(name: keyof MapMeasurePanelPassThrough): Record<string, unknown> {
    return this.ptm(name) as Record<string, unknown>;
  }

  protected remove(number: number): string {
    return fill(this.texts().remove, { number });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    return Object.fromEntries(
      (Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => {
        const value = (SPOKEN.includes(key) ? aria : translation)[MAP_MEASURE_PANEL_TRANSLATION_KEYS[key]];
        return [key, typeof value === 'string' ? value : DEFAULT_TEXTS[key]];
      }),
    ) as Record<TextKey, string>;
  }
}
