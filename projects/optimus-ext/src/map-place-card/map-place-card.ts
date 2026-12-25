import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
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
import { toSignal } from '@angular/core/rxjs-interop';
import type { MenuItem } from '@openng/optimus-ui/api';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { SkeletonModule } from '@openng/optimus-ui/skeleton';
import { type MapPlace, fillText, formatDistance, readMapTexts } from 'optimus-ext/geo';
import { map as mapTo } from 'rxjs';
import { type MapPlaceAction, type MapPlaceFact, coordinateText, splitActions } from './map-place-card-model';
import { MapPlaceCardStyle } from './map-place-card-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MapPlaceCardPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  photo?: Record<string, unknown>;
  head?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  heading?: Record<string, unknown>;
  title?: Record<string, unknown>;
  subtitle?: Record<string, unknown>;
  tools?: Record<string, unknown>;
  body?: Record<string, unknown>;
  fact?: Record<string, unknown>;
  lines?: Record<string, unknown>;
  note?: Record<string, unknown>;
  coordinates?: Record<string, unknown>;
  skeleton?: Record<string, unknown>;
  sections?: Record<string, unknown>;
  actions?: Record<string, unknown>;
  hidden?: Record<string, unknown>;
}

/**
 * The texts it shows, as keys of Optimus's `translation`: `point`, `whatsHere`, `noAddress` and
 * `away` (`{distance}`) are top-level; `more`, `close`, `details`, `copy`, `copied`, `looking` and
 * `loading` are spoken, so they are under `translation.aria`.
 */
export const MAP_PLACE_CARD_TRANSLATION_KEYS = {
  point: 'oxMapPlaceCardPoint',
  whatsHere: 'oxMapPlaceCardWhatsHere',
  noAddress: 'oxMapPlaceCardNoAddress',
  away: 'oxMapPlaceCardAway',
  more: 'oxMapPlaceCardMore',
  moreLabel: 'oxMapPlaceCardMoreLabel',
  close: 'oxMapPlaceCardClose',
  details: 'oxMapPlaceCardDetails',
  copy: 'oxMapPlaceCardCopy',
  copied: 'oxMapPlaceCardCopied',
  looking: 'oxMapPlaceCardLooking',
  loading: 'oxMapPlaceCardLoading',
} as const;

type TextKey = keyof typeof MAP_PLACE_CARD_TRANSLATION_KEYS;
const SPOKEN: readonly TextKey[] = ['more', 'close', 'details', 'copy', 'copied', 'looking', 'loading'];
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  point: 'Dropped pin',
  whatsHere: "What's here?",
  noAddress: 'No address nearby',
  away: '{distance} away',
  more: 'More actions',
  moreLabel: 'More',
  close: 'Close',
  details: 'Show details',
  copy: 'Copy coordinates',
  copied: 'Coordinates copied',
  looking: 'Looking up the address',
  loading: 'Loading place',
};

/** What the sections template gets: the place and the card's mode. */
export interface MapPlaceCardSectionsContext<T = unknown> {
  readonly $implicit: MapPlace<T>;
  readonly mode: 'compact' | 'full';
}

/** Draws your own sections under the facts (opening hours, reviews, a form), above the actions. */
@Directive({ selector: 'ng-template[oxMapPlaceCardSections]' })
export class OxMapPlaceCardSections<T = unknown> {
  readonly template = inject<TemplateRef<MapPlaceCardSectionsContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(_directive: OxMapPlaceCardSections<T>, context: unknown): context is MapPlaceCardSectionsContext<T> {
    void context;
    return true;
  }
}

const MAP_PLACE_CARD_INSTANCE = new InjectionToken<OxMapPlaceCard>('MAP_PLACE_CARD_INSTANCE');

/**
 * A place as a card: a compact one for a popup on the map, a full one for a side panel. An icon in
 * the place's colour, the title (a link when the place has an `href`), a line under it with the
 * distance, the address, further facts, the coordinates with a copy button, a photo and your own
 * sections. The actions are yours: the primary ones are buttons, the first the strongest, and the rest
 * wait in a "more" menu. In a side sheet the full card is the page of the place: no frame, edge to edge. While the place loads there is a skeleton; for a bare `point` it offers "What's here?".
 * It fetches and stores nothing: the copy, the actions and the close are outputs.
 *
 * ```html
 * <ox-map-place-card [place]="place" [facts]="facts" [actions]="actions" (onAction)="run($event)" />
 * ```
 */
@Component({
  selector: 'ox-map-place-card',
  imports: [Bind, NgTemplateOutlet, ButtonModule, Menu, SkeletonModule],
  template: `
    @let texts = texts$();
    @if (loading() || !place()) {
      <div [class]="cx('skeleton')" [pBind]="ptm('skeleton')" role="status" aria-busy="true" [attr.aria-label]="texts.loading">
        <p-skeleton height="1.25rem" width="60%" />
        <p-skeleton height="0.875rem" width="40%" />
        <p-skeleton height="0.875rem" width="80%" />
      </div>
    } @else {
      @let p = place()!;
      @let full = mode() === 'full';
      @if (photo() && full) {
        <img [class]="cx('photo')" [pBind]="ptm('photo')" [src]="photo()" [alt]="photoAlt()" loading="lazy" />
      }
      <div [class]="cx('head')" [pBind]="ptm('head')">
        @if (!photo() || !full) {
          <span [class]="cx('icon')" [pBind]="ptm('icon')" [style.--ox-place-color]="p.color ?? null" aria-hidden="true">
            <i [class]="p.icon ?? 'pi pi-map-marker'"></i>
          </span>
        }
        <div [class]="cx('heading')" [pBind]="ptm('heading')">
          <h3 [class]="cx('title')" [pBind]="ptm('title')">
            @if (p.href) {
              <a [href]="p.href">{{ title() }}</a>
            } @else {
              {{ title() }}
            }
          </h3>
          @if (line(); as line) {
            <span [class]="cx('subtitle')" [pBind]="ptm('subtitle')">{{ line }}</span>
          }
        </div>
        <div [class]="cx('tools')" [pBind]="ptm('tools')">
          @if (!full && showDetails()) {
            <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-window-maximize" [ariaLabel]="texts.details" (onClick)="onDetails.emit(p)" />
          }
          @if (closable()) {
            <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="texts.close" (onClick)="onClose.emit()" />
          }
        </div>
      </div>
      @if (full) {
        <ng-container [ngTemplateOutlet]="actionRow" />
      }
      <div [class]="cx('body')" [pBind]="ptm('body')">
        @if (p.address) {
          <div [class]="cx('fact')" [pBind]="ptm('fact')" data-fact="address">
            <i class="pi pi-map-marker" aria-hidden="true"></i>
            <span [class]="cx('lines')" [pBind]="ptm('lines')">
              <span>{{ p.address }}</span>
              @if (addressNote()) {
                <small [class]="cx('note')" [pBind]="ptm('note')">{{ addressNote() }}</small>
              }
            </span>
          </div>
        } @else if (lookingUp()) {
          <div [class]="cx('fact')" [pBind]="ptm('fact')" data-fact="address" role="status" [attr.aria-label]="texts.looking">
            <i class="pi pi-map-marker" aria-hidden="true"></i>
            <p-skeleton height="0.875rem" width="70%" />
          </div>
        } @else if (point()) {
          <div [class]="cx('fact')" [pBind]="ptm('fact')" data-fact="address">
            <i class="pi pi-map-marker" aria-hidden="true"></i>
            <span>{{ texts.noAddress }}</span>
          </div>
        }
        @for (fact of facts(); track $index) {
          <div [class]="cx('fact')" [pBind]="ptm('fact')">
            <i [class]="fact.icon" aria-hidden="true"></i>
            @if (fact.href) {
              <a [href]="fact.href">{{ fact.text }}</a>
            } @else {
              <span [class]="cx('lines')" [pBind]="ptm('lines')">{{ fact.text }}</span>
            }
          </div>
        }
        @if (showCoordinates()) {
          <div [class]="cx('fact')" [pBind]="ptm('fact')" data-fact="coordinates">
            <i class="pi pi-compass" aria-hidden="true"></i>
            <span [class]="cx('coordinates')" [pBind]="ptm('coordinates')">{{ coordinates() }}</span>
            <p-button
              type="button"
              size="small"
              severity="secondary"
              [text]="true"
              [rounded]="true"
              [icon]="copied() ? 'pi pi-check' : 'pi pi-copy'"
              [ariaLabel]="copied() ? texts.copied : texts.copy"
              (onClick)="copy()"
            />
          </div>
        }
      </div>
      @if (ownSections(); as sections) {
        <div [class]="cx('sections')" [pBind]="ptm('sections')">
          <ng-container [ngTemplateOutlet]="sections" [ngTemplateOutletContext]="{ $implicit: p, mode: mode() }" />
        </div>
      }
      @if (!full) {
        <ng-container [ngTemplateOutlet]="actionRow" />
      }

      <!-- Full: tiles, the icon over the word, right under the name. Compact: small buttons at the bottom. -->
      <ng-template #actionRow>
        @if (point() || split().primary.length || split().more.length) {
          <div [class]="cx('actions')" [pBind]="ptm('actions')">
            @if (point()) {
              <p-button type="button" size="small" severity="secondary" icon="pi pi-search" [iconPos]="iconPos()" [label]="texts.whatsHere" (onClick)="onWhatsHere.emit(p)" />
            }
            @for (action of split().primary; track action.id) {
              @if (action.href) {
                <a
                  class="p-button p-component p-button-sm"
                  [class.p-button-secondary]="$index > 0"
                  [class.p-button-vertical]="full"
                  [href]="action.href"
                  [attr.data-action]="action.id"
                  (click)="onLink($event, action)"
                >
                  @if (action.icon) {
                    <i [class]="'p-button-icon p-button-icon-' + iconPos() + ' ' + action.icon" aria-hidden="true"></i>
                  }
                  <span class="p-button-label">{{ action.label }}</span>
                </a>
              } @else {
                <p-button
                  type="button"
                  size="small"
                  [severity]="$index > 0 ? 'secondary' : null"
                  [icon]="action.icon"
                  [iconPos]="iconPos()"
                  [label]="action.label"
                  [disabled]="action.disabled ?? false"
                  [attr.data-action]="action.id"
                  (onClick)="run(action)"
                />
              }
            }
            @if (split().more.length) {
              <p-button
                type="button"
                size="small"
                severity="secondary"
                [text]="!full"
                [rounded]="!full"
                icon="pi pi-ellipsis-h"
                [iconPos]="iconPos()"
                [label]="full ? texts.moreLabel : undefined"
                [ariaLabel]="texts.more"
                [pt]="opensMenu"
                (onClick)="menu.toggle($event)"
              />
              <p-menu #menu [model]="moreItems()" [popup]="true" appendTo="body" [ariaLabel]="texts.more" />
            }
          </div>
        }
      </ng-template>
    }
  `,
  providers: [MapPlaceCardStyle, { provide: MAP_PLACE_CARD_INSTANCE, useExisting: OxMapPlaceCard }, { provide: PARENT_INSTANCE, useExisting: OxMapPlaceCard }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxMapPlaceCard<T = unknown> extends BaseComponent<MapPlaceCardPassThrough> {
  componentName = 'OxMapPlaceCard';
  $pcOxMapPlaceCard: OxMapPlaceCard | undefined = inject(MAP_PLACE_CARD_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapPlaceCardStyle);

  /** Says that the button opens a menu; on the `<button>` itself, which `p-button` only reaches through `pt`. */
  protected readonly opensMenu = { root: { 'aria-haspopup': 'menu' } };

  /** The place to describe; `null` shows the skeleton. */
  readonly place = input<MapPlace<T> | null>(null);
  /** `compact` is the popup on the map (no photo, a Details button); `full` the card of a side panel. */
  readonly mode = input<'compact' | 'full'>('full');
  /** The place is being loaded: a skeleton in place of its content. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** The place is a bare point of the map with nothing on it: "Dropped pin", and "What's here?" among the actions. */
  readonly point = input(false, { transform: booleanAttribute });
  /** The address of a bare point is being looked up: a skeleton line. */
  readonly lookingUp = input(false, { transform: booleanAttribute });
  /** A line under the address (where it comes from: "Nearest address, 40 m away"). */
  readonly addressNote = input<string | null>(null);
  /** Further lines: phone, website, opening state. */
  readonly facts = input<readonly MapPlaceFact[]>([]);
  /** The actions: the `primary` ones as labelled buttons, the others in a menu behind "…". */
  readonly actions = input<readonly MapPlaceAction[]>([]);
  /** How many primary actions show as buttons; further ones join the menu. */
  readonly maxPrimary = input(3);
  /** A picture of the place (full mode). */
  readonly photo = input<string | null>(null);
  /** The picture's description; empty marks it decorative. */
  readonly photoAlt = input('');
  /** The coordinates row with its copy button. */
  readonly showCoordinates = input(true, { transform: booleanAttribute });
  /** A close button. */
  readonly closable = input(false, { transform: booleanAttribute });
  /** The Details button of the compact card. */
  readonly showDetails = input(true, { transform: booleanAttribute });
  /** `oxMapPlaceCardSections` as an input, for a wrapper that passes its own content on. */
  readonly sectionsTemplate = input<TemplateRef<MapPlaceCardSectionsContext<T>> | null>(null);

  /** An action was pressed (a menu item too). A plain click on a link action is reported here too; a modified one opens its page. */
  readonly onAction = output<MapPlaceAction>();
  /** The close button was pressed. */
  readonly onClose = output<void>();
  /** The Details button of the compact card was pressed: show the full card. */
  readonly onDetails = output<MapPlace<T>>();
  /** "What's here?" was pressed on a bare point. */
  readonly onWhatsHere = output<MapPlace<T>>();
  /** The coordinates were copied; carries the text, so the page can say so. */
  readonly onCopy = output<string>();

  private readonly sectionsChild = contentChild(OxMapPlaceCardSections);
  protected readonly ownSections = computed(() => this.sectionsTemplate() ?? this.sectionsChild()?.template ?? null);
  protected readonly texts$ = toSignal(this.config.translationObserver.pipe(mapTo(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly copied = signal(false);
  private readonly copiedTimer = signal<ReturnType<typeof setTimeout> | undefined>(undefined);

  protected readonly split = computed(() => splitActions(this.actions(), this.maxPrimary()));
  protected readonly moreItems = computed<MenuItem[]>(() => this.split().more.map((action) => ({ label: action.label, icon: action.icon, disabled: action.disabled, command: () => this.run(action) })));
  protected readonly title = computed(() => this.place()?.title || (this.point() ? this.texts$().point : ''));
  protected readonly coordinates = computed(() => {
    const place = this.place();
    return place ? coordinateText(place.position) : '';
  });
  protected readonly iconPos = computed<'top' | 'left'>(() => (this.mode() === 'full' ? 'top' : 'left'));
  /** The line under the title: what it is and how far. */
  protected readonly line = computed(() => [this.place()?.subtitle ?? this.place()?.category, this.distanceText()].filter(Boolean).join(' · '));
  protected readonly distanceText = computed(() => {
    const metres = this.place()?.distance;
    return metres === undefined ? null : fillText(this.texts$().away, { distance: formatDistance(metres) });
  });

  constructor() {
    super();
    inject(DestroyRef).onDestroy(() => clearTimeout(this.copiedTimer()));
  }

  protected onLink(event: MouseEvent, action: MapPlaceAction): void {
    // A modified click on a link is the browser's (a new tab); a plain one is the page's action.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    this.run(action);
  }

  protected run(action: MapPlaceAction): void {
    this.onAction.emit(action);
  }

  /** Copies the coordinates to the clipboard, and says so with `onCopy`. */
  async copy(): Promise<void> {
    const text = this.coordinates();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // A page without clipboard rights still reports it, so the app can offer another way.
    }
    this.onCopy.emit(text);
    this.copied.set(true);
    clearTimeout(this.copiedTimer());
    this.copiedTimer.set(setTimeout(() => this.copied.set(false), 1500));
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    return readMapTexts(this.config.translation, MAP_PLACE_CARD_TRANSLATION_KEYS, DEFAULT_TEXTS, SPOKEN);
  }
}
