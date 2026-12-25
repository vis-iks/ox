import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  computed,
  contentChild,
  inject,
  input,
  linkedSignal,
  model,
  output,
} from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { Popover } from '@openng/optimus-ui/popover';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { MAP_CONTROLLER, fillText } from 'optimus-ext/geo';
import { injectTexts } from 'optimus-ext/maplibre';
import { type BasemapSwitchLayout, type MapBasemapOption, nextOption, resolveLayout, tileThumbnail } from './map-basemap-switch-model';
import { MapBasemapSwitchStyle } from './map-basemap-switch-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MapBasemapSwitchPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  button?: Record<string, unknown>;
  thumb?: Record<string, unknown>;
  label?: Record<string, unknown>;
  panel?: Record<string, unknown>;
  option?: Record<string, unknown>;
}

/**
 * The texts it shows, keys of Optimus's `translation`: `switchHint` (`{name}`) is the tooltip of the
 * toggle; under `translation.aria` are the toggle's name, `switchTo` (`{name}`), the opener's,
 * `trigger` (`{name}`), and the panel's, `label`.
 */
export const MAP_BASEMAP_SWITCH_TRANSLATION_KEYS = {
  switchHint: 'oxMapBasemapSwitchSwitchHint',
  switchTo: 'oxMapBasemapSwitchSwitchTo',
  trigger: 'oxMapBasemapSwitchTrigger',
  label: 'oxMapBasemapSwitchLabel',
} as const;
type TextKey = keyof typeof MAP_BASEMAP_SWITCH_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  switchHint: 'Switch to {name}',
  switchTo: 'Basemap: switch to {name}',
  trigger: 'Basemap: {name}',
  label: 'Basemap',
};

/** An option with its picture worked out, for a template that draws it. */
export interface MapBasemapView<T extends string = string> {
  readonly option: MapBasemapOption<T>;
  /** The picture's URL, `null` for a plain swatch. */
  readonly thumbnail: string | null;
  /** This is the basemap on the map now. */
  readonly current: boolean;
}
export interface MapBasemapContext<T extends string = string> {
  readonly $implicit: MapBasemapView<T>;
}

/** Draws the picture of each basemap (in the toggle, the opener and the panel), in place of the thumbnail. The button around it keeps its name, state and focus. */
@Directive({ selector: 'ng-template[oxMapBasemapThumb]' })
export class OxMapBasemapThumb {
  readonly template = inject<TemplateRef<MapBasemapContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapBasemapThumb, context: unknown): context is MapBasemapContext {
    void context;
    return true;
  }
}

const MAP_BASEMAP_SWITCH_INSTANCE = new InjectionToken<OxMapBasemapSwitch>('MAP_BASEMAP_SWITCH_INSTANCE');

/**
 * A basemap switch, as map viewers have one in a corner. With two basemaps it is a thumbnail of the
 * *other* one (the one used before, else the first different one) that swaps in one press; with more it
 * is a button showing the current one that opens a panel (a grid of thumbnails) or a menu (a list) of
 * all. `value` is two-way; each option carries the `basemap` to draw (a style URL, tile URL(s), a
 * style object), which `onChange` reports with the option.
 *
 * ```html
 * <ox-map [basemap]="basemap()">
 *   <ox-map-basemap-switch oxCorner="bottom-left" [options]="options" [(value)]="chosen" (onChange)="basemap.set($event.basemap ?? null)" />
 * </ox-map>
 * ```
 */
@Component({
  selector: 'ox-map-basemap-switch',
  imports: [Bind, NgTemplateOutlet, OxFocusBack, Popover, Tooltip],
  template: `
    <ng-template #thumbOf let-view>
      @if (ownThumb(); as own) {
        <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view }" />
      } @else {
        <span [class]="cx('thumb', { toned: view.option.toned })" [pBind]="ptm('thumb')" [style.background-image]="view.thumbnail ? 'url(' + view.thumbnail + ')' : null">
          @if (!view.thumbnail) {
            <i class="pi pi-map" aria-hidden="true"></i>
          }
        </span>
      }
    </ng-template>

    @switch (kind()) {
      @case ('toggle') {
        @if (nextView(); as next) {
          <!-- custom-visual: a basemap thumbnail is a picture of the map, not a labelled button -->
          <button
            type="button"
            [class]="cx('button')"
            [pBind]="ptm('button')"
            [pTooltip]="fill(texts().switchHint, next.option.label)"
            [attr.aria-label]="fill(texts().switchTo, next.option.label)"
            (click)="choose(next.option)"
          >
            <ng-container [ngTemplateOutlet]="thumbOf" [ngTemplateOutletContext]="{ $implicit: next }" />
            <span [class]="cx('label')" [pBind]="ptm('label')">{{ next.option.label }}</span>
          </button>
        }
      }
      @case ('none') {}
      @default {
        @if (currentView(); as current) {
          <!-- custom-visual: a basemap thumbnail is a picture of the map, not a labelled button -->
          <button
            type="button"
            [class]="cx('button')"
            [pBind]="ptm('button')"
            aria-haspopup="dialog"
            [attr.aria-label]="fill(texts().trigger, current.option.label)"
            (click)="popover.toggle($event)"
          >
            <ng-container [ngTemplateOutlet]="thumbOf" [ngTemplateOutletContext]="{ $implicit: current }" />
            <span [class]="cx('label')" [pBind]="ptm('label')">{{ current.option.label }}</span>
          </button>
        }
      }
    }
    <p-popover #popover appendTo="body" [ariaLabel]="texts().label">
      <ul [class]="cx('panel', { layout: kind() })" [pBind]="ptm('panel')">
        @for (view of views(); track view.option.value) {
          <li>
            <button type="button" [class]="cx('option')" [pBind]="ptm('option')" [attr.aria-pressed]="view.current" (click)="choose(view.option); popover.hide()">
              <ng-container [ngTemplateOutlet]="thumbOf" [ngTemplateOutletContext]="{ $implicit: view }" />
              <span [class]="cx('label')" [pBind]="ptm('label')">{{ view.option.label }}</span>
            </button>
          </li>
        }
      </ul>
    </p-popover>
  `,
  providers: [MapBasemapSwitchStyle, { provide: MAP_BASEMAP_SWITCH_INSTANCE, useExisting: OxMapBasemapSwitch }, { provide: PARENT_INSTANCE, useExisting: OxMapBasemapSwitch }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxMapBasemapSwitch<T extends string = string> extends BaseComponent<MapBasemapSwitchPassThrough> {
  componentName = 'OxMapBasemapSwitch';
  $pcOxMapBasemapSwitch: OxMapBasemapSwitch | undefined = inject(MAP_BASEMAP_SWITCH_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapBasemapSwitchStyle);

  /** The basemaps to choose from; fewer than two draws nothing. */
  readonly options = input<readonly MapBasemapOption<T>[]>([]);
  /** The `value` of the basemap on the map; two-way. `null` before one is chosen. */
  readonly value = model<T | null>(null);
  /** `toggle` (one press swaps to the other), `menu` (a list), `panel` (a grid of thumbnails), or `auto`: a toggle for two, a panel for more. */
  readonly layout = input<BasemapSwitchLayout>('auto');
  /** `oxMapBasemapThumb` as an input, for a wrapper that passes its own content on. */
  readonly thumbTemplate = input<TemplateRef<MapBasemapContext> | null>(null);

  /** A basemap was chosen, with its `basemap` to draw. */
  readonly onChange = output<MapBasemapOption<T>>();

  private readonly slot = contentChild(OxMapBasemapThumb);
  protected readonly ownThumb = computed(() => this.thumbTemplate() ?? this.slot()?.template ?? null);
  protected readonly texts = injectTexts<TextKey>(this.config, MAP_BASEMAP_SWITCH_TRANSLATION_KEYS, DEFAULT_TEXTS, ['switchTo', 'trigger', 'label']);
  private readonly controller = inject(MAP_CONTROLLER, { optional: true });

  /** The basemap shown before the current one: what a press on the toggle goes back to. */
  private readonly previous = linkedSignal<T | null, T | null>({
    source: () => this.value(),
    computation: (_value, prior) => prior?.source ?? null,
  });

  protected readonly kind = computed(() => resolveLayout(this.layout(), this.options().length));
  protected readonly views = computed<readonly MapBasemapView<T>[]>(() => {
    const center = this.controller?.camera()?.center;
    const current = this.value();
    return this.options().map((option) => ({
      option,
      thumbnail: option.thumbnail ?? tileThumbnail(option.basemap, center),
      current: option.value === current,
    }));
  });
  protected readonly currentView = computed(() => this.views().find((view) => view.current) ?? this.views()[0] ?? null);
  protected readonly nextView = computed(() => {
    const next = nextOption(this.options(), this.value(), this.previous());
    return this.views().find((view) => view.option === next) ?? null;
  });

  protected fill(text: string, name: string): string {
    return fillText(text, { name });
  }

  /** Chooses `option`, as a press does. */
  choose(option: MapBasemapOption<T>): void {
    this.value.set(option.value);
    this.onChange.emit(option);
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}
