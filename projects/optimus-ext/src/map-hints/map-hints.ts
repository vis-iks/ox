import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, InjectionToken, TemplateRef, ViewEncapsulation, computed, contentChild, inject, input, output } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { MAP_CONTROLLER, type MapController } from 'optimus-ext/geo';
import { injectTexts } from 'optimus-ext/maplibre';
import { type MapHint, type MapHintTone, hintIcon, visibleHints } from './map-hints-model';
import { MapHintsStyle } from './map-hints-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MapHintsPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  hint?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  text?: Record<string, unknown>;
  action?: Record<string, unknown>;
}

/**
 * The texts it shows, keys of Optimus's `translation`: `zoomIn` is the label of the zoom button of a hint
 * with `minZoom`; under `translation.aria` are the name of the region (`label`) and the word a screen reader
 * hears before a warning (`warning`), since the tone is otherwise only a colour and an icon.
 */
export const MAP_HINTS_TRANSLATION_KEYS = {
  zoomIn: 'oxMapHintsZoomIn',
  label: 'oxMapHintsLabel',
  warning: 'oxMapHintsWarning',
} as const;
type TextKey = keyof typeof MAP_HINTS_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  zoomIn: 'Zoom in',
  label: 'Map messages',
  warning: 'Warning',
};

/** A hint with its words and icon resolved, for a template that draws it. */
export interface MapHintView {
  readonly hint: MapHint;
  readonly tone: MapHintTone;
  /** Icon classes. */
  readonly icon: string;
  /** The label of its button, `null` for none. */
  readonly actionLabel: string | null;
}
export interface MapHintContext {
  readonly $implicit: MapHintView;
}

/** What `onAction` reports: the hint, and which of its buttons: `zoom` for the built-in "Zoom in", else the `id` of its `action`. */
export interface MapHintPress {
  readonly hint: MapHint;
  readonly action: string;
}

/** Draws the icon and text of each hint, in place of the default. Its button, role and tone stay. */
@Directive({ selector: 'ng-template[oxMapHint]' })
export class OxMapHint {
  readonly template = inject<TemplateRef<MapHintContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxMapHint, context: unknown): context is MapHintContext {
    void context;
    return true;
  }
}

const MAP_HINTS_INSTANCE = new InjectionToken<OxMapHints>('MAP_HINTS_INSTANCE');

/**
 * Messages on the map: why a layer shows nothing ("Zoom in to see cafés"), that something failed. Several
 * sources stack in a fixed order by source, so the stack does not shuffle while zooming. A hint with
 * `minZoom` shows only while the map is zoomed out below it, with a "Zoom in" button if it asks for one;
 * one with an `action` has a button of its own, reported by `onAction`. The list is a polite live region:
 * a screen reader hears a hint appear without being moved to it.
 *
 * ```html
 * <ox-map [basemap]="style">
 *   <ox-map-hints oxCorner="top" [hints]="[{ id: 'cafes', text: 'Zoom in to see cafés', minZoom: 14, zoomIn: true }]" />
 * </ox-map>
 * ```
 */
@Component({
  selector: 'ox-map-hints',
  imports: [Bind, ButtonModule, NgTemplateOutlet],
  template: `
    @for (view of views(); track view.hint.id) {
      <p [class]="cx('hint')" [pBind]="ptm('hint')" [attr.data-hint]="view.hint.id" [attr.data-tone]="view.tone">
        @if (own(); as own) {
          <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view }" />
        } @else {
          <i [class]="cx('icon') + ' ' + view.icon" [pBind]="ptm('icon')" aria-hidden="true"></i>
          @if (view.tone === 'warn') {
            <span [class]="cx('hidden')">{{ texts().warning }}:</span>
          }
          <span [class]="cx('text')" [pBind]="ptm('text')">{{ view.hint.text }}</span>
        }
        @if (view.actionLabel; as label) {
          <p-button type="button" size="small" severity="secondary" [text]="true" [label]="label" [styleClass]="cx('action')" [pt]="{ root: ptm('action') }" (onClick)="press(view)" />
        }
      </p>
    }
  `,
  providers: [MapHintsStyle, { provide: MAP_HINTS_INSTANCE, useExisting: OxMapHints }, { provide: PARENT_INSTANCE, useExisting: OxMapHints }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", role: 'status', 'aria-live': 'polite', '[attr.aria-label]': 'texts().label' },
  hostDirectives: [Bind],
})
export class OxMapHints extends BaseComponent<MapHintsPassThrough> {
  componentName = 'OxMapHints';
  $pcOxMapHints: OxMapHints | undefined = inject(MAP_HINTS_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapHintsStyle);

  /** The messages, one per source (`id`); several stack in order of their ids. */
  readonly hints = input<readonly MapHint[]>([]);
  /** The map whose zoom decides which hints with a `minZoom` show; inside `ox-map` leave it out. */
  readonly map = input<MapController | null>(null);
  /** `oxMapHint` as an input, for a wrapper that passes its own content on. */
  readonly hintTemplate = input<TemplateRef<MapHintContext> | null>(null);

  /** A button of a hint was pressed. */
  readonly onAction = output<MapHintPress>();

  private readonly slot = contentChild(OxMapHint);
  protected readonly own = computed(() => this.hintTemplate() ?? this.slot()?.template ?? null);
  protected readonly texts = injectTexts<TextKey>(this.config, MAP_HINTS_TRANSLATION_KEYS, DEFAULT_TEXTS, ['label', 'warning']);
  private readonly injected = inject(MAP_CONTROLLER, { optional: true });
  private readonly controller = computed(() => this.map() ?? this.injected);

  /** The hints on screen now, with their words. */
  protected readonly views = computed<readonly MapHintView[]>(() => {
    const zoom = this.controller()?.camera()?.zoom ?? null;
    const texts = this.texts();
    return visibleHints(this.hints(), zoom).map((hint) => ({
      hint,
      tone: hint.tone ?? 'info',
      icon: hintIcon(hint.tone ?? 'info'),
      actionLabel: hint.action?.label ?? (hint.zoomIn && hint.minZoom !== undefined ? texts.zoomIn : null),
    }));
  });

  protected press(view: MapHintView): void {
    const { hint } = view;
    if (hint.action) return this.onAction.emit({ hint, action: hint.action.id });
    const map = this.controller();
    if (map && hint.minZoom !== undefined) map.flyTo(map.camera()?.center ?? [0, 0], hint.minZoom);
    this.onAction.emit({ hint, action: 'zoom' });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}
