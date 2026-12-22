import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  model,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { type FramePlayerFrame, type FramePlayerTexts, OxFramePlayer } from 'optimus-ext/frame-player';
import { type MapSlot, drawingId, injectDrawing, removeDrawing, syncLayer, syncSource, tileUrls } from 'optimus-ext/maplibre';
import { map } from 'rxjs';
import { FRAME_OPACITY, type MapFramesFrame, clampFrame, frameLayerId, frameOpacities, goneFrames, playerFrames } from './map-frames-model';
import { MapFramesStyle } from './map-frames-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MapFramesPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  player?: Record<string, unknown>;
  empty?: Record<string, unknown>;
}

/**
 * The texts of `ox-map-frames`: `empty` is a top-level key of Optimus's `translation`, `label`
 * (the group's name) is under `translation.aria`. The player's own come from its keys.
 */
export const MAP_FRAMES_TRANSLATION_KEYS = { empty: 'oxMapFramesEmpty', label: 'oxMapFramesLabel' } as const;
type TextKey = keyof typeof MAP_FRAMES_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = { empty: 'No frames to show.', label: 'Map animation' };

/** What the player template draws from and calls. */
export interface MapFramesPlayerContext {
  /** The frames without their tiles. */
  readonly $implicit: readonly FramePlayerFrame[];
  readonly index: number;
  readonly playing: boolean;
  /** Shows another frame. */
  readonly setIndex: (index: number) => void;
  /** Starts or stops the loop. */
  readonly setPlaying: (playing: boolean) => void;
}

/** Draws the player yourself (a slider, a row of buttons) in place of `ox-frame-player`; the frames and the loop stay the component's. */
@Directive({ selector: 'ng-template[oxMapFramesPlayer]' })
export class OxMapFramesPlayer {
  readonly template = inject<TemplateRef<MapFramesPlayerContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapFramesPlayer, context: unknown): context is MapFramesPlayerContext {
    void context;
    return true;
  }
}

const MAP_FRAMES_INSTANCE = new InjectionToken<OxMapFrames>('MAP_FRAMES_INSTANCE');

/**
 * Raster tiles that change over time: a rain radar, a cloud or wave loop. Each frame is a layer of
 * its own that loads from the start, and only the one on show is opaque, so stepping or playing is an
 * opacity change and never flickers. The player (`ox-frame-player`: play, step, scrub, Space and
 * the arrows) is its panel; `oxCorner` puts it in a corner, `controls="false"` hides it and leaves
 * `index` to you. Put it inside `ox-map`.
 *
 * ```html
 * <ox-map [basemap]="style">
 *   <ox-map-frames oxCorner="bottom-left" [frames]="frames()" [(index)]="index" [(playing)]="playing" />
 * </ox-map>
 * ```
 */
@Component({
  selector: 'ox-map-frames',
  imports: [Bind, NgTemplateOutlet, OxFramePlayer],
  template: `
    @if (frames().length) {
      @if (ownPlayer(); as own) {
        <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="context()" />
      } @else {
        <ox-frame-player
          [class]="cx('player')"
          [pt]="part('player')"
          [frames]="shown()"
          [(index)]="index"
          [(playing)]="playing"
          [(loop)]="loop"
          [interval]="interval()"
          [endPause]="endPause()"
          [now]="now()"
          [utcOffsetSeconds]="utcOffsetSeconds()"
          [locale]="locale()"
          [globalKeys]="globalKeys()"
          [ariaLabel]="ariaLabel() ?? texts().label"
          [texts]="playerTexts()"
        />
      }
    } @else {
      <p [class]="cx('empty')" [pBind]="ptm('empty')" role="status">{{ texts().empty }}</p>
    }
  `,
  providers: [MapFramesStyle, { provide: MAP_FRAMES_INSTANCE, useExisting: OxMapFrames }, { provide: PARENT_INSTANCE, useExisting: OxMapFrames }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxMapFrames extends BaseComponent<MapFramesPassThrough> {
  componentName = 'OxMapFrames';
  $pcOxMapFrames: OxMapFrames | undefined = inject(MAP_FRAMES_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapFramesStyle);

  /** The pictures in time order: `id`, `time` (epoch ms), `tiles` (one URL template or an array of servers) and `future` for a forecast. */
  readonly frames = input<readonly MapFramesFrame[]>([]);
  /** The frame on show; two-way. */
  readonly index = model(0);
  /** Whether it steps through the frames on its own; two-way. */
  readonly playing = model(false);
  /** Whether the loop wraps from the last frame to the first; two-way. */
  readonly loop = model(true);
  /** How opaque the frame on show is, 0 to 1. */
  readonly opacity = input(FRAME_OPACITY);
  /** Milliseconds each frame stays while playing. */
  readonly interval = input(600);
  /** Extra milliseconds on the last frame before the loop starts again. */
  readonly endPause = input(1400);
  /** The instant "now" (epoch ms) the player counts from; the last frame that is not a forecast when null. */
  readonly now = input<number | null>(null);
  /** Shows clock times at this offset from UTC; the browser's zone when null. */
  readonly utcOffsetSeconds = input<number | null>(null);
  /** The language of the clock times; the browser's when absent. */
  readonly locale = input<string | undefined>(undefined);
  /** Space and the arrows work anywhere on the page, not only with focus in the player. */
  readonly globalKeys = input(false, { transform: booleanAttribute });
  /** The group's accessible name (already translated). */
  readonly ariaLabel = input<string | null>(null);
  /** Texts of the player from you instead of the translation (any subset). */
  readonly playerTexts = input<Partial<FramePlayerTexts>>({});
  /** The panel with the player; `false` draws only the frames and leaves `index` to you. */
  readonly controls = input(true, { transform: booleanAttribute });
  /** The credit the tiles ask for. */
  readonly attribution = input<string>();
  /** CSS pixels of a tile's side. */
  readonly tileSize = input(256);
  /** The first zoom that has tiles. */
  readonly minZoom = input<number>();
  /** The deepest zoom that has tiles; further in they are scaled up. */
  readonly maxZoom = input<number>();
  /** The id prefix of the frames' sources and layers on the MapLibre map. */
  readonly layerId = input(drawingId('frames'));
  /** Its place among what is drawn; by default under the basemap's labels. */
  readonly slot = input<MapSlot>('below-labels');
  /** Its place in the slot: lower is further down. */
  readonly rank = input(10);
  /** `oxMapFramesPlayer` as an input, for a wrapper that passes its own content on. */
  readonly playerTemplate = input<TemplateRef<MapFramesPlayerContext> | null>(null);

  private readonly player = contentChild(OxMapFramesPlayer);
  protected readonly ownPlayer = computed(() => this.playerTemplate() ?? this.player()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly shown = computed(() => playerFrames(this.frames()));
  protected readonly context = computed<MapFramesPlayerContext>(() => ({
    $implicit: this.shown(),
    index: clampFrame(this.index(), this.frames().length),
    playing: this.playing(),
    setIndex: (index) => this.index.set(index),
    setPlaying: (playing) => this.playing.set(playing),
  }));
  /** The frame on show, or `null` without frames. */
  readonly current = computed<MapFramesFrame | null>(() => this.frames()[clampFrame(this.index(), this.frames().length)] ?? null);

  constructor() {
    super();
    const drawn = new Set<string>();
    injectDrawing(
      (map) => {
        const id = this.layerId();
        const frames = this.frames();
        const gone = goneFrames(drawn, frames);
        removeDrawing(map, gone.map((one) => frameLayerId(id, one)), gone.map((one) => frameLayerId(id, one)));
        for (const one of gone) drawn.delete(one);
        const opacity = frameOpacities(frames, this.index(), this.opacity());
        for (const frame of frames) {
          const layer = frameLayerId(id, frame.id);
          syncSource(map, layer, {
            type: 'raster',
            tiles: tileUrls(frame.tiles),
            tileSize: this.tileSize(),
            ...(this.attribution() ? { attribution: this.attribution() } : {}),
            ...(this.minZoom() !== undefined ? { minzoom: this.minZoom() } : {}),
            ...(this.maxZoom() !== undefined ? { maxzoom: this.maxZoom() } : {}),
          });
          syncLayer(map, { id: layer, type: 'raster', source: layer, paint: { 'raster-opacity': opacity.get(frame.id) ?? 0, 'raster-fade-duration': 0, 'raster-resampling': 'linear' } }, this.slot(), this.rank());
          drawn.add(frame.id);
        }
      },
      (map) => {
        const ids = [...drawn].map((one) => frameLayerId(this.layerId(), one));
        removeDrawing(map, ids, ids);
        drawn.clear();
      },
    );
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected part(name: keyof MapFramesPassThrough): Record<string, unknown> {
    return this.ptm(name) as Record<string, unknown>;
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    const pick = (source: Readonly<Record<string, unknown>>, key: TextKey): string => {
      const value = source[MAP_FRAMES_TRANSLATION_KEYS[key]];
      return typeof value === 'string' ? value : DEFAULT_TEXTS[key];
    };
    return { empty: pick(translation, 'empty'), label: pick(aria, 'label') };
  }
}
