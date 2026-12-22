import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { SpinnerIcon } from '@openng/optimus-ui/icons/spinner';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { type DeviceFix, type DeviceProblem, type LngLat, MAP_CONTROLLER, type MapCamera, type MapController, locateDevice, metresPerPixel, fillText } from 'optimus-ext/geo';
import { injectTexts } from 'optimus-ext/maplibre';
import {
  type CoordinateFormat,
  LOCATE_ZOOM,
  type MapControlKey,
  type ScaleUnits,
  bearingDegrees,
  coordinateText,
  locateZoom,
  scaleBars,
} from './map-controls-model';
import { MapControlsStyle } from './map-controls-style';

/** Attributes for each element of `ox-map-controls`, through `pt`, as every Optimus component takes them. */
export interface MapControlsPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  group?: Record<string, unknown>;
  button?: Record<string, unknown>;
  icon?: Record<string, unknown>;
}

/** The same for `ox-map-scale`. */
export interface MapScalePassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  bar?: Record<string, unknown>;
  rule?: Record<string, unknown>;
  label?: Record<string, unknown>;
}

/** The same for `ox-map-coordinates`. */
export interface MapCoordinatesPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  text?: Record<string, unknown>;
}

/**
 * The texts of the three parts, keys of Optimus's `translation`: what a button says (`oxMapControlsZoomIn` …)
 * and its reasons (`oxMapControlsLocateDenied` …) are under `translation.aria` when only a screen reader hears them
 * (the button names, the groups, the scale and the readout) and at the top level when they are shown (the tooltips
 * that explain why "my location" did not work). `Bearing` has `{degrees}`, `Scale` has `{value}`.
 */
export const MAP_CONTROLS_TRANSLATION_KEYS = {
  zoomGroup: 'oxMapControlsZoomGroup',
  viewGroup: 'oxMapControlsViewGroup',
  zoomIn: 'oxMapControlsZoomIn',
  zoomOut: 'oxMapControlsZoomOut',
  resetNorth: 'oxMapControlsResetNorth',
  bearing: 'oxMapControlsBearing',
  fit: 'oxMapControlsFit',
  fitHint: 'oxMapControlsFitHint',
  locate: 'oxMapControlsLocate',
  locateDenied: 'oxMapControlsLocateDenied',
  locateUnavailable: 'oxMapControlsLocateUnavailable',
  locateTimeout: 'oxMapControlsLocateTimeout',
  locateUnsupported: 'oxMapControlsLocateUnsupported',
  fullscreen: 'oxMapControlsFullscreen',
  exitFullscreen: 'oxMapControlsExitFullscreen',
  scale: 'oxMapScaleLabel',
  pointer: 'oxMapCoordinatesPointer',
  centre: 'oxMapCoordinatesCentre',
} as const;
type TextKey = keyof typeof MAP_CONTROLS_TRANSLATION_KEYS;

const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  zoomGroup: 'Zoom',
  viewGroup: 'Map view',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  resetNorth: 'Reset north',
  bearing: 'Bearing {degrees}°',
  fit: 'Fit to data',
  fitHint: 'Frame every visible feature',
  locate: 'Show my location',
  locateDenied: 'Location is blocked: allow it for this site in the browser settings',
  locateUnavailable: 'Your location is not available',
  locateTimeout: 'Finding your location took too long',
  locateUnsupported: 'This browser cannot tell where you are',
  fullscreen: 'Full screen',
  exitFullscreen: 'Exit full screen',
  scale: 'Scale: {value}',
  pointer: 'Position under the pointer',
  centre: 'Map centre',
};

/** What is spoken only: the rest of the texts is shown (tooltips). */
const SPOKEN: readonly TextKey[] = ['zoomGroup', 'viewGroup', 'zoomIn', 'zoomOut', 'resetNorth', 'fit', 'locate', 'fullscreen', 'exitFullscreen', 'scale', 'pointer', 'centre'];

/** One button of the controls with its words resolved, for a template that draws its icon. */
export interface MapControlView {
  readonly key: MapControlKey;
  /** The accessible name. */
  readonly label: string;
  /** The tooltip: the name, or what the button reports (the bearing, why "my location" failed). */
  readonly hint: string;
  /** Icon classes (`pi pi-plus`). */
  readonly icon: string;
  /** "My location" is looking. */
  readonly busy: boolean;
  /** The last try of "my location" did not work. */
  readonly failed: boolean;
  /** Degrees to turn the compass icon by; 0 for the other buttons. */
  readonly turn: number;
}
export interface MapControlContext {
  readonly $implicit: MapControlView;
}

/** Draws the icon of each button, in place of the default: a different icon set, a north arrow. The button keeps its name, key and focus. */
@Directive({ selector: 'ng-template[oxMapControlsIcon]' })
export class OxMapControlsIcon {
  readonly template = inject<TemplateRef<MapControlContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapControlsIcon, context: unknown): context is MapControlContext {
    void context;
    return true;
  }
}

/** What the extra buttons' template gets: the map, to move it. */
export interface MapControlsExtraContext {
  readonly $implicit: MapController;
}

/** Draws a group of your own buttons under (or, horizontally, after) the controls. */
@Directive({ selector: 'ng-template[oxMapControlsExtra]' })
export class OxMapControlsExtra {
  readonly template = inject<TemplateRef<MapControlsExtraContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapControlsExtra, context: unknown): context is MapControlsExtraContext {
    void context;
    return true;
  }
}

const MAP_CONTROLS_INSTANCE = new InjectionToken<OxMapControls>('MAP_CONTROLS_INSTANCE');
const MAP_SCALE_INSTANCE = new InjectionToken<OxMapScale>('MAP_SCALE_INSTANCE');
const MAP_COORDINATES_INSTANCE = new InjectionToken<OxMapCoordinates>('MAP_COORDINATES_INSTANCE');

const ICONS: Readonly<Record<MapControlKey, string>> = {
  zoomIn: 'pi pi-plus',
  zoomOut: 'pi pi-minus',
  compass: 'pi pi-arrow-up',
  fit: 'pi pi-expand',
  locate: 'pi pi-map-marker',
  fullscreen: 'pi pi-window-maximize',
};

/**
 * The map's navigation buttons as small stacks on a card: zoom in and out; a compass that turns with the
 * map and sets it back to north (and flat); fit to the map's data; show my location; full screen. Each
 * can be switched off. Inside `ox-map` it finds the map by itself; for another map give it `map` (a
 * `MapController`). "My location" asks the browser only when pressed, moves the map there and reports
 * it; a refusal is told in words on the button, nothing is looked up or stored.
 *
 * ```html
 * <ox-map [basemap]="style">
 *   <ox-map-controls oxCorner="top-right" [locate]="false" />
 * </ox-map>
 * ```
 */
@Component({
  selector: 'ox-map-controls',
  imports: [Bind, ButtonModule, Tooltip, NgTemplateOutlet, SpinnerIcon],
  template: `
    <ng-template #control let-view>
      <p-button
        type="button"
        severity="secondary"
        [text]="true"
        [styleClass]="cx('button', { key: view.key, failed: view.failed })"
        [pt]="{ root: ptm('button') }"
        [ariaLabel]="view.label"
        [pTooltip]="view.hint"
        [tooltipPosition]="orientation() === 'vertical' ? 'left' : 'bottom'"
        [attr.data-control]="view.key"
        [attr.aria-busy]="view.busy ? 'true' : null"
        (onClick)="press(view.key)"
      >
        <span [class]="cx('icon')" [pBind]="ptm('icon')" [style.--ox-map-bearing]="view.turn + 'deg'">
          @if (ownIcon(); as own) {
            <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view }" />
          } @else {
            @if (view.busy) {
              <svg data-p-icon="spinner" class="pi-spin" style="width: 1em; height: 1em" aria-hidden="true"></svg>
            } @else {
              <i [class]="view.icon" aria-hidden="true"></i>
            }
          }
        </span>
      </p-button>
    </ng-template>

    @if (controller(); as map) {
      @if (zoomViews().length) {
        <div [class]="cx('group')" [pBind]="ptm('group')" role="group" [attr.aria-label]="texts().zoomGroup">
          @for (view of zoomViews(); track view.key) {
            <ng-container [ngTemplateOutlet]="control" [ngTemplateOutletContext]="{ $implicit: view }" />
          }
        </div>
      }
      @if (viewViews().length) {
        <div [class]="cx('group')" [pBind]="ptm('group')" role="group" [attr.aria-label]="texts().viewGroup">
          @for (view of viewViews(); track view.key) {
            <ng-container [ngTemplateOutlet]="control" [ngTemplateOutletContext]="{ $implicit: view }" />
          }
        </div>
      }
      @if (ownExtra(); as extra) {
        <div [class]="cx('group')" [pBind]="ptm('group')" role="group">
          <ng-container [ngTemplateOutlet]="extra" [ngTemplateOutletContext]="{ $implicit: map }" />
        </div>
      }
    }
  `,
  providers: [MapControlsStyle, { provide: MAP_CONTROLS_INSTANCE, useExisting: OxMapControls }, { provide: PARENT_INSTANCE, useExisting: OxMapControls }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxMapControls extends BaseComponent<MapControlsPassThrough> {
  componentName = 'OxMapControls';
  $pcOxMapControls: OxMapControls | undefined = inject(MAP_CONTROLS_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapControlsStyle);

  /** The map to read and move; inside `ox-map` leave it out. Nothing is drawn while there is none. */
  readonly map = input<MapController | null>(null);
  /** The zoom in and out buttons. */
  readonly zoom = input(true, { transform: booleanAttribute });
  /** The compass: turns with the map, a press sets north up and the map flat. */
  readonly compass = input(true, { transform: booleanAttribute });
  /** Fit to the map's data; shown only when the map has data to frame. */
  readonly fit = input(true, { transform: booleanAttribute });
  /** "Show my location"; shown only when the browser can tell. It asks the viewer only when pressed. */
  readonly locate = input(true, { transform: booleanAttribute });
  /** The zoom "my location" goes to, at least: a closer view stays as it is. */
  readonly locateZoom = input(LOCATE_ZOOM);
  /** The full screen button; shown only when the browser has full screen. */
  readonly fullscreen = input(true, { transform: booleanAttribute });
  /** What goes full screen: the closest `[data-map-frame]` (the `ox-map` with its overlays) by default. */
  readonly fullscreenTarget = input<HTMLElement | null>(null);
  /** `vertical` stacks the groups (a corner), `horizontal` lines them up (a bar). */
  readonly orientation = input<'vertical' | 'horizontal'>('vertical');
  /** `oxMapControlsIcon` as an input, for a wrapper that passes its own content on. */
  readonly iconTemplate = input<TemplateRef<MapControlContext> | null>(null);
  /** `oxMapControlsExtra` as an input, for a wrapper that passes its own content on. */
  readonly extraTemplate = input<TemplateRef<MapControlsExtraContext> | null>(null);

  /** The viewer's position, after "my location" moved the map there. */
  readonly onLocate = output<DeviceFix>();
  /** "My location" did not work, and why. */
  readonly onLocateError = output<DeviceProblem>();
  /** The map went full screen, or came back. */
  readonly onFullscreenChange = output<boolean>();

  private readonly iconSlot = contentChild(OxMapControlsIcon);
  private readonly extraSlot = contentChild(OxMapControlsExtra);
  protected readonly ownIcon = computed(() => this.iconTemplate() ?? this.iconSlot()?.template ?? null);
  protected readonly ownExtra = computed(() => this.extraTemplate() ?? this.extraSlot()?.template ?? null);
  protected readonly texts = injectTexts(this.config, MAP_CONTROLS_TRANSLATION_KEYS, DEFAULT_TEXTS, SPOKEN);

  private readonly injected = inject(MAP_CONTROLLER, { optional: true });
  protected readonly controller = computed<MapController | null>(() => this.map() ?? this.injected);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly locating = signal(false);
  private readonly problem = signal<DeviceProblem | null>(null);
  private readonly full = signal(false);
  private readonly canLocate = typeof navigator !== 'undefined' && 'geolocation' in navigator;
  private readonly canFullscreen = typeof document !== 'undefined' && !!document.documentElement.requestFullscreen;

  private view(key: MapControlKey, label: string, extra: Partial<MapControlView> = {}): MapControlView {
    return { key, label, hint: label, icon: ICONS[key], busy: false, failed: false, turn: 0, ...extra };
  }

  protected readonly zoomViews = computed<readonly MapControlView[]>(() => {
    const texts = this.texts();
    return this.zoom() ? [this.view('zoomIn', texts.zoomIn), this.view('zoomOut', texts.zoomOut)] : [];
  });

  protected readonly viewViews = computed<readonly MapControlView[]>(() => {
    const map = this.controller();
    if (!map) return [];
    const texts = this.texts();
    const views: MapControlView[] = [];
    if (this.compass()) {
      const bearing = map.camera()?.bearing ?? 0;
      views.push(this.view('compass', texts.resetNorth, { hint: fillText(texts.bearing, { degrees: bearingDegrees(bearing) }), turn: -bearing }));
    }
    if (this.fit() && map.canFit()) views.push(this.view('fit', texts.fit, { hint: texts.fitHint }));
    if (this.locate() && this.canLocate) {
      const problem = this.problem();
      const busy = this.locating();
      views.push(
        this.view('locate', texts.locate, {
          icon: busy ? 'pi pi-spinner pi-spin' : ICONS.locate,
          busy,
          failed: !!problem,
          hint: problem ? texts[LOCATE_PROBLEM_TEXT[problem]] : texts.locate,
        }),
      );
    }
    if (this.fullscreen() && this.canFullscreen) {
      const full = this.full();
      views.push(this.view('fullscreen', full ? texts.exitFullscreen : texts.fullscreen, { icon: full ? 'pi pi-window-minimize' : ICONS.fullscreen }));
    }
    return views;
  });

  constructor() {
    super();
    if (typeof document === 'undefined') return;
    const change = (): void => {
      const full = !!document.fullscreenElement;
      if (full === this.full()) return;
      this.full.set(full);
      this.onFullscreenChange.emit(full);
    };
    document.addEventListener('fullscreenchange', change);
    inject(DestroyRef).onDestroy(() => document.removeEventListener('fullscreenchange', change));
  }

  /** A press on a button: the same as the viewer's, for a shortcut of your own. */
  press(key: MapControlKey): void {
    const map = this.controller();
    if (!map) return;
    switch (key) {
      case 'zoomIn':
        return map.zoomBy(1);
      case 'zoomOut':
        return map.zoomBy(-1);
      case 'compass':
        return map.resetNorth();
      case 'fit':
        return map.fit();
      case 'locate':
        return void this.locateMe(map);
      case 'fullscreen':
        return this.toggleFullscreen(map);
    }
  }

  private async locateMe(map: MapController): Promise<void> {
    if (this.locating()) return;
    this.locating.set(true);
    this.problem.set(null);
    try {
      const fix = await locateDevice();
      map.flyTo(fix.position, locateZoom(map.camera()?.zoom ?? null, this.locateZoom()));
      this.onLocate.emit(fix);
    } catch (problem) {
      const reason = (typeof problem === 'string' ? problem : 'unavailable') as DeviceProblem;
      this.problem.set(reason);
      this.onLocateError.emit(reason);
    } finally {
      this.locating.set(false);
    }
  }

  private toggleFullscreen(map: MapController): void {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
      return;
    }
    const target = this.fullscreenTarget() ?? this.host.closest<HTMLElement>('[data-map-frame]') ?? map.element();
    void target?.requestFullscreen?.();
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}

const LOCATE_PROBLEM_TEXT: Readonly<Record<DeviceProblem, TextKey>> = {
  denied: 'locateDenied',
  unavailable: 'locateUnavailable',
  timeout: 'locateTimeout',
  unsupported: 'locateUnsupported',
};

/**
 * A scale bar for the map, redrawn as it moves: the longest round distance that fits in `maxWidth`
 * pixels at the centre's latitude, in metres and kilometres, feet and miles, or one bar of each.
 *
 * ```html
 * <ox-map-scale oxCorner="bottom-left" units="both" />
 * ```
 */
@Component({
  selector: 'ox-map-scale',
  imports: [Bind],
  template: `
    @for (bar of bars(); track bar.label) {
      <div [class]="cx('scaleBar')" [pBind]="ptm('bar')" aria-hidden="true">
        <!-- custom-visual: a scale bar is a ruler drawn to the map's scale -->
        <span [class]="cx('scaleRule')" [pBind]="ptm('rule')" [style.width.px]="bar.px"></span>
        <span [class]="cx('scaleLabel')" [pBind]="ptm('label')">{{ bar.label }}</span>
      </div>
    }
  `,
  providers: [MapControlsStyle, { provide: MAP_SCALE_INSTANCE, useExisting: OxMapScale }, { provide: PARENT_INSTANCE, useExisting: OxMapScale }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': "cx('scaleRoot')",
    '[hidden]': '!bars().length',
    '[attr.role]': "bars().length ? 'img' : null",
    '[attr.aria-label]': 'description()',
  },
  hostDirectives: [Bind],
})
export class OxMapScale extends BaseComponent<MapScalePassThrough> {
  componentName = 'OxMapScale';
  $pcOxMapScale: OxMapScale | undefined = inject(MAP_SCALE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapControlsStyle);

  /** The map to read; inside `ox-map` leave it out. */
  readonly map = input<MapController | null>(null);
  /** The longest the bar gets, CSS pixels. */
  readonly maxWidth = input(96);
  /** `metric` (m, km), `imperial` (ft, mi) or `both`: two bars, as MapLibre's own scale draws them. */
  readonly units = input<ScaleUnits>('metric');

  private readonly injected = inject(MAP_CONTROLLER, { optional: true });
  private readonly texts = injectTexts(this.config, MAP_CONTROLS_TRANSLATION_KEYS, DEFAULT_TEXTS, SPOKEN);
  protected readonly bars = computed(() => {
    const camera = (this.map() ?? this.injected)?.camera();
    if (!camera) return [];
    return scaleBars(metresPerPixelAt(camera), this.maxWidth(), this.units());
  });
  protected readonly description = computed(() => (this.bars().length ? fillText(this.texts().scale, { value: this.bars().map((bar) => bar.label).join(', ') }) : null));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}

function metresPerPixelAt(camera: MapCamera): number {
  return metresPerPixel(camera.zoom, camera.center[1]);
}

/** What the readout shows, for a template that draws it. */
export interface MapReadout {
  /** The position, and the zoom when `showZoom`. */
  readonly text: string;
  readonly position: LngLat;
  /** The position is under the pointer, not the map's centre. */
  readonly pointing: boolean;
  readonly camera: MapCamera | null;
}
export interface MapReadoutContext {
  readonly $implicit: MapReadout;
}

/** Draws the readout's text, in place of the default line. The element around it keeps its role and name. */
@Directive({ selector: 'ng-template[oxMapCoordinatesText]' })
export class OxMapCoordinatesText {
  readonly template = inject<TemplateRef<MapReadoutContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapCoordinatesText, context: unknown): context is MapReadoutContext {
    void context;
    return true;
  }
}

/**
 * Where the pointer is on the map (the centre while it is off the map) and the zoom, in one line of
 * tabular figures. `format` is decimal degrees, degrees with minutes and seconds, or a function of
 * your own (UTM, a grid reference).
 *
 * ```html
 * <ox-map-coordinates oxCorner="bottom-left" format="dms" [showZoom]="false" />
 * ```
 */
@Component({
  selector: 'ox-map-coordinates',
  imports: [Bind, NgTemplateOutlet],
  template: `
    @if (readout(); as readout) {
      @if (ownText(); as own) {
        <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: readout }" />
      } @else {
        <span [class]="cx('coordinatesText')" [pBind]="ptm('text')">{{ readout.text }}</span>
      }
    }
  `,
  providers: [MapControlsStyle, { provide: MAP_COORDINATES_INSTANCE, useExisting: OxMapCoordinates }, { provide: PARENT_INSTANCE, useExisting: OxMapCoordinates }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': "cx('coordinatesRoot')",
    '[hidden]': '!readout()',
    '[attr.role]': "readout() ? 'status' : null",
    'aria-live': 'off',
    '[attr.aria-label]': 'description()',
  },
  hostDirectives: [Bind],
})
export class OxMapCoordinates extends BaseComponent<MapCoordinatesPassThrough> {
  componentName = 'OxMapCoordinates';
  $pcOxMapCoordinates: OxMapCoordinates | undefined = inject(MAP_COORDINATES_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapControlsStyle);

  /** The map to read; inside `ox-map` leave it out. */
  readonly map = input<MapController | null>(null);
  /** `decimal`, `dms`, or `(position, camera) => string`. */
  readonly format = input<CoordinateFormat>('decimal');
  /** Decimals of a decimal degree: 5 is about a metre. */
  readonly decimals = input(5);
  /** The zoom after the position. */
  readonly showZoom = input(true, { transform: booleanAttribute });
  /** `oxMapCoordinatesText` as an input, for a wrapper that passes its own content on. */
  readonly textTemplate = input<TemplateRef<MapReadoutContext> | null>(null);

  private readonly slot = contentChild(OxMapCoordinatesText);
  protected readonly ownText = computed(() => this.textTemplate() ?? this.slot()?.template ?? null);
  private readonly injected = inject(MAP_CONTROLLER, { optional: true });
  private readonly texts = injectTexts(this.config, MAP_CONTROLS_TRANSLATION_KEYS, DEFAULT_TEXTS, SPOKEN);

  /** What is shown now, `null` before the map has a camera. */
  readonly readout = computed<MapReadout | null>(() => {
    const map = this.map() ?? this.injected;
    const camera = map?.camera() ?? null;
    const pointer = map?.pointer() ?? null;
    const position = pointer ?? camera?.center ?? null;
    if (!position) return null;
    const place = coordinateText(position, camera, this.format(), this.decimals());
    return { text: this.showZoom() && camera ? `${place} · z ${camera.zoom.toFixed(1)}` : place, position, pointing: !!pointer, camera };
  });
  protected readonly description = computed(() => {
    const readout = this.readout();
    return readout ? (readout.pointing ? this.texts().pointer : this.texts().centre) : null;
  });

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}
