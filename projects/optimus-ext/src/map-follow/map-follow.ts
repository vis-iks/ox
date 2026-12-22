import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
} from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { type DeviceFix, type DeviceProblem, type LngLat, type MapInset, watchDevice } from 'optimus-ext/geo';
import { CONTROL_MOVE, OX_MAP, drawingId, injectDrawing, injectTexts, injectThemeVersion, removeDrawing, resolvePaint, syncLayer, syncSource } from 'optimus-ext/maplibre';
import type { LayerSpecification, Map as MapLibreMap } from 'maplibre-gl';
import { type FollowFix, type FollowState, followFeatures, nextFollowState, shouldTurn, zoomBucket } from './map-follow-model';
import { MapFollowStyle } from './map-follow-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MapFollowPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  card?: Record<string, unknown>;
  button?: Record<string, unknown>;
  stop?: Record<string, unknown>;
  problem?: Record<string, unknown>;
}

/**
 * The texts it shows, keys of Optimus's `translation`: `resume` is the visible word of the button while
 * paused, and the four reasons the device's position is not available are shown beside the button
 * (`denied`, `unavailable`, `timeout`, `unsupported`). Under `translation.aria` are the names of the
 * button in each state (`follow`, `following`, `resumeLabel`) and of Stop (`stop`).
 */
export const MAP_FOLLOW_TRANSLATION_KEYS = {
  follow: 'oxMapFollowFollow',
  following: 'oxMapFollowFollowing',
  resumeLabel: 'oxMapFollowResumeLabel',
  stop: 'oxMapFollowStop',
  resume: 'oxMapFollowResume',
  denied: 'oxMapFollowDenied',
  unavailable: 'oxMapFollowUnavailable',
  timeout: 'oxMapFollowTimeout',
  unsupported: 'oxMapFollowUnsupported',
} as const;
type TextKey = keyof typeof MAP_FOLLOW_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  follow: 'Follow my location',
  following: 'Following my location; press to stop',
  resumeLabel: 'Resume following my location',
  stop: 'Stop following',
  resume: 'Resume',
  denied: 'Location is blocked: allow it for this site in the browser settings to follow it.',
  unavailable: 'Your location is not available right now.',
  timeout: 'Finding your location took too long.',
  unsupported: 'This browser cannot tell where you are.',
};
const SPOKEN: readonly TextKey[] = ['follow', 'following', 'resumeLabel', 'stop'];

/** The button in its state, for a template that draws its icon. */
export interface MapFollowView {
  readonly state: FollowState;
  /** Icon classes. */
  readonly icon: string;
  /** The button's accessible name in this state. */
  readonly label: string;
}
export interface MapFollowContext {
  readonly $implicit: MapFollowView;
}

/** Draws the icon of the button, in place of the default arrow. The button keeps its name, state and focus. */
@Directive({ selector: 'ng-template[oxMapFollowIcon]' })
export class OxMapFollowIcon {
  readonly template = inject<TemplateRef<MapFollowContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapFollowIcon, context: unknown): context is MapFollowContext {
    void context;
    return true;
  }
}

const MAP_FOLLOW_INSTANCE = new InjectionToken<OxMapFollow>('MAP_FOLLOW_INSTANCE');
const NO_INSET: MapInset = { left: 0, right: 0, top: 0, bottom: 0 };

/**
 * Keeps a position in the middle of the map until the viewer drags the map away. The position is a
 * moving thing's (`position`, with its `heading` and `accuracy`: a vehicle, a runner) or, when there is
 * none, the device's own, which the browser is asked for only once the button is pressed. The button has
 * three states: off, following, and paused ("Resume"), which a drag causes; the dot, the accuracy circle
 * and the heading beam are drawn on the map. A refusal is told in words next to the button. It needs
 * `ox-map` (or a provider of `OX_MAP`): centring and drag detection are the map's own.
 *
 * ```html
 * <ox-map [basemap]="style">
 *   <ox-map-follow oxCorner="bottom-right" />
 *   <ox-map-follow oxCorner="top-right" [position]="bus().position" [heading]="bus().heading" [(state)]="following" />
 * </ox-map>
 * ```
 */
@Component({
  selector: 'ox-map-follow',
  imports: [Bind, ButtonModule, NgTemplateOutlet],
  template: `
    <div [class]="cx('card')" [pBind]="ptm('card')">
      <p-button
        type="button"
        severity="secondary"
        [text]="state() !== 'following'"
        [styleClass]="cx('button', { state: state() })"
        [pt]="buttonPt()"
        [ariaLabel]="view().label"
        [attr.data-state]="state()"
        (onClick)="press()"
      >
        @if (ownIcon(); as own) {
          <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view() }" />
        } @else {
          <i [class]="view().icon" aria-hidden="true"></i>
        }
        @if (state() === 'paused') {
          <span>{{ texts().resume }}</span>
        }
      </p-button>
      @if (state() === 'paused') {
        <p-button type="button" icon="pi pi-times" severity="secondary" [text]="true" [styleClass]="cx('stop')" [pt]="{ root: ptm('stop') }" [ariaLabel]="texts().stop" data-action="stop" (onClick)="stop()" />
      }
    </div>
    @if (problemText(); as text) {
      <p [class]="cx('problem')" [pBind]="ptm('problem')" role="status">{{ text }}</p>
    }
  `,
  providers: [MapFollowStyle, { provide: MAP_FOLLOW_INSTANCE, useExisting: OxMapFollow }, { provide: PARENT_INSTANCE, useExisting: OxMapFollow }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxMapFollow extends BaseComponent<MapFollowPassThrough> {
  componentName = 'OxMapFollow';
  $pcOxMapFollow: OxMapFollow | undefined = inject(MAP_FOLLOW_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapFollowStyle);

  /** The moving thing to follow. Leave it out for the device's own position, which is asked for only after a press; `null` is a thing whose position is not known yet. */
  readonly position = input<LngLat | null | undefined>(undefined);
  /** Degrees clockwise from north the moving thing faces; draws the beam, and turns the map with `headingUp`. */
  readonly heading = input<number | null>(null);
  /** The radius, in metres, of the circle the moving thing is somewhere in. */
  readonly accuracy = input<number | null>(null);
  /** `off`, `following` or `paused`; two-way. For the device, set it to `following` only when the viewer has asked: that asks the browser. */
  readonly state = model<FollowState>('off');
  /** While following, the map turns so that the heading points up. */
  readonly headingUp = input(false, { transform: booleanAttribute });
  /** The zoom the map goes to when following starts, at least: a closer view stays. */
  readonly followZoom = input(16);
  /** Pixels of the map covered by panels: the position is kept in the middle of the rest. */
  readonly inset = input<MapInset>(NO_INSET);
  /** Draws the dot of the position. */
  readonly showDot = input(true, { transform: booleanAttribute });
  /** Draws the accuracy circle, when it is known. */
  readonly showAccuracy = input(true, { transform: booleanAttribute });
  /** Draws the beam of the heading, when it is known. */
  readonly showBeam = input(true, { transform: booleanAttribute });
  /** `oxMapFollowIcon` as an input, for a wrapper that passes its own content on. */
  readonly iconTemplate = input<TemplateRef<MapFollowContext> | null>(null);

  /** The device reported its position (only without `position`). */
  readonly onFix = output<DeviceFix>();
  /** The device's position is not available, and why; following stops. */
  readonly onProblem = output<DeviceProblem>();

  private readonly slot = contentChild(OxMapFollowIcon);
  protected readonly ownIcon = computed(() => this.iconTemplate() ?? this.slot()?.template ?? null);
  protected readonly texts = injectTexts<TextKey>(this.config, MAP_FOLLOW_TRANSLATION_KEYS, DEFAULT_TEXTS, SPOKEN);
  private readonly ref = inject(OX_MAP);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly fix = signal<DeviceFix | null>(null);
  private readonly problem = signal<DeviceProblem | null>(null);
  private readonly external = computed(() => this.position() !== undefined);

  /** What is followed now: the moving thing, or the device; `null` before either has a position. */
  readonly current = computed<FollowFix | null>(() => {
    if (this.external()) {
      const position = this.position();
      return position ? { position, accuracy: this.accuracy(), heading: this.heading() } : null;
    }
    const fix = this.fix();
    return fix ? { position: fix.position, accuracy: fix.accuracy, heading: fix.heading } : null;
  });

  protected readonly view = computed<MapFollowView>(() => {
    const state = this.state();
    const texts = this.texts();
    return { state, icon: 'pi pi-send', label: state === 'following' ? texts.following : state === 'paused' ? texts.resumeLabel : texts.follow };
  });
  protected readonly problemText = computed(() => {
    const problem = this.problem();
    return problem ? this.texts()[problem] : null;
  });

  constructor() {
    super();
    const theme = injectThemeVersion();
    const watching = computed(() => !this.external() && this.state() !== 'off');
    const zoom = computed(() => zoomBucket(this.ref.controller.camera()?.zoom ?? null));
    const id = drawingId('follow');
    const layerIds = [`${id}-accuracy`, `${id}-ring`, `${id}-beam`, `${id}-halo`, `${id}-dot`];

    // The device, from the first press until following stops.
    effect((onCleanup) => {
      if (!watching()) return;
      const stop = watchDevice(
        (fix) => {
          this.problem.set(null);
          this.fix.set(fix);
          this.onFix.emit(fix);
        },
        (problem) => {
          this.problem.set(problem);
          this.state.set('off');
          this.onProblem.emit(problem);
        },
      );
      onCleanup(() => {
        stop();
        untracked(() => this.fix.set(null));
      });
    });

    // Keeping it in the middle: glide there when following starts, then follow every move, and with
    // `headingUp` turn the map to where it travels in the same move (a jump would stop a turn half done).
    let glide = true;
    let settling = false;
    const place = (map: MapLibreMap, now: FollowFix): void => {
      const inset = this.inset();
      const heading = this.headingUp() ? now.heading : null;
      if (heading !== null && shouldTurn(map.getBearing(), heading)) {
        map.easeTo({ center: [now.position[0], now.position[1]], padding: inset, bearing: heading, duration: 250 }, CONTROL_MOVE);
      } else {
        this.ref.controller.centerOn(now.position, inset);
      }
    };
    effect(() => {
      const map = this.ref.map();
      const state = this.state();
      const now = this.current();
      this.headingUp();
      this.inset();
      const minZoom = this.followZoom();
      if (!map) return;
      untracked(() => {
        if (state !== 'following') {
          glide = true;
          return;
        }
        if (!now) return;
        if (glide) {
          glide = false;
          settling = true;
          map.once('moveend', () => {
            settling = false;
            const latest = this.current();
            if (latest && this.state() === 'following') place(map, latest);
          });
          this.ref.controller.glideTo(now.position, minZoom, this.inset());
        } else if (!settling) {
          place(map, now);
        }
      });
    });

    // A drag is the viewer taking the map back.
    effect((onCleanup) => {
      if (!this.ref.map()) return;
      onCleanup(
        this.ref.controller.onDragStart(() => {
          this.state.update((state) => nextFollowState(state, 'drag'));
        }),
      );
    });

    // The dot, the accuracy circle and the beam.
    injectDrawing(
      (map) => {
        theme();
        const fix = this.current();
        const on = this.state() !== 'off' || this.external();
        const data = followFeatures(on ? fix : null, { zoom: zoom(), accuracy: this.showAccuracy(), beam: this.showBeam(), dot: this.showDot() });
        const tone = (name: string, fallback: string): string => `var(--p-oxmapfollow-${name}, ${fallback})`;
        const primary = 'var(--p-primary-color, #3b82f6)';
        const color = resolvePaint(this.host, tone('dot-color', primary));
        const accuracy = resolvePaint(this.host, tone('accuracy-color', primary));
        const beam = resolvePaint(this.host, tone('beam-color', primary));
        const halo = resolvePaint(this.host, tone('dot-halo-color', 'var(--p-content-background, #ffffff)'));
        const kind = (name: string): ['==', ['get', string], string] => ['==', ['get', 'kind'], name];
        syncSource(map, id, { type: 'geojson', data });
        const layers: LayerSpecification[] = [
          { id: layerIds[0], type: 'fill', source: id, filter: kind('accuracy'), paint: { 'fill-color': accuracy, 'fill-opacity': 0.15 } },
          { id: layerIds[1], type: 'line', source: id, filter: kind('accuracy'), paint: { 'line-color': accuracy, 'line-opacity': 0.5, 'line-width': 1 } },
          { id: layerIds[2], type: 'fill', source: id, filter: kind('beam'), paint: { 'fill-color': beam, 'fill-opacity': 0.4 } },
          { id: layerIds[3], type: 'circle', source: id, filter: kind('dot'), paint: { 'circle-radius': 10, 'circle-color': halo } },
          { id: layerIds[4], type: 'circle', source: id, filter: kind('dot'), paint: { 'circle-radius': 6, 'circle-color': color } },
        ];
        layers.forEach((layer, i) => syncLayer(map, layer, 'markers', 50 + i / 100));
      },
      (map) => removeDrawing(map, layerIds, [id]),
    );
  }

  protected buttonPt(): { root: Record<string, unknown> } {
    return { root: { ...this.ptm('button'), 'aria-pressed': this.state() === 'following' } };
  }

  /** A press on the button: follow, stop following, or resume. */
  press(): void {
    this.problem.set(null);
    this.state.update((state) => nextFollowState(state, 'press'));
  }

  /** Stops following, from any state. */
  stop(): void {
    this.state.set(nextFollowState(this.state(), 'stop'));
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}
