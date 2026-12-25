import {
  ChangeDetectionStrategy,
  Component,
  InjectionToken,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { type MapPlace, fillText } from 'optimus-ext/geo';
import { map as mapTo } from 'rxjs';
import { type FavouriteList, type FavouriteToggle } from './map-favourites-model';
import { MapFavouriteButtonStyle } from './map-favourites-style';
import { readFavouriteTexts } from './map-favourites-texts';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MapFavouriteButtonPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  menu?: Record<string, unknown>;
  choice?: Record<string, unknown>;
  icon?: Record<string, unknown>;
}

/** The list used when a place is starred and the page has no lists of its own. */
export const DEFAULT_FAVOURITE_LIST = 'favourites';

const FAVOURITE_BUTTON_INSTANCE = new InjectionToken<OxMapFavouriteButton>('FAVOURITE_BUTTON_INSTANCE');

/**
 * The star of a place: filled when it is saved. With none or one list a press saves or removes it at
 * once; with several it opens a small menu to choose the lists, each a checkbox. It stores nothing:
 * the new state is `onToggle`, and `savedIn` is what you say is saved.
 *
 * ```html
 * <ox-map-favourite-button [place]="place" [lists]="lists" [savedIn]="ids" (onToggle)="save($event)" />
 * ```
 */
@Component({
  selector: 'ox-map-favourite-button',
  imports: [Bind, ButtonModule, OxFocusBack, Popover],
  template: `
    <p-button
      type="button"
      severity="secondary"
      [text]="true"
      [rounded]="true"
      [size]="size()"
      [icon]="saved() ? 'pi pi-star-fill' : 'pi pi-star'"
      [ariaLabel]="label()"
      [autofocus]="false"
      [buttonProps]="noAutofocus"
      [pt]="pressedPt()"
      (onClick)="press($event)"
    />
    @if (lists().length > 1) {
      <p-popover appendTo="body" [ariaLabel]="chooseLabel()">
        <div [class]="cx('menu')" [pBind]="ptm('menu')" role="group" [attr.aria-label]="chooseLabel()">
          @for (list of lists(); track list.id) {
            <button type="button" [class]="cx('choice')" [pBind]="ptm('choice')" role="menuitemcheckbox" [attr.aria-checked]="savedIn().includes(list.id)" (click)="toggle(list.id)">
              <span [class]="cx('icon')" [pBind]="ptm('icon')" [style.--ox-fav-color]="list.color ?? null" aria-hidden="true"><i [class]="list.icon ?? 'pi pi-star'"></i></span>
              <span>{{ list.name }}</span>
              @if (savedIn().includes(list.id)) {
                <i class="pi pi-check" aria-hidden="true"></i>
              }
            </button>
          }
        </div>
      </p-popover>
    }
  `,
  providers: [MapFavouriteButtonStyle, { provide: FAVOURITE_BUTTON_INSTANCE, useExisting: OxMapFavouriteButton }, { provide: PARENT_INSTANCE, useExisting: OxMapFavouriteButton }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root', { saved: saved() })" },
  hostDirectives: [Bind],
})
export class OxMapFavouriteButton<T = unknown> extends BaseComponent<MapFavouriteButtonPassThrough> {
  componentName = 'OxMapFavouriteButton';
  $pcOxMapFavouriteButton: OxMapFavouriteButton | undefined = inject(FAVOURITE_BUTTON_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapFavouriteButtonStyle);

  /** The place the star is for. */
  readonly place = input<MapPlace<T> | null>(null);
  /** The lists to choose from; with one or none a press saves or removes straight away. */
  readonly lists = input<readonly FavouriteList[]>([]);
  /** The ids of the lists the place is saved in. */
  readonly savedIn = input<readonly string[]>([]);
  /** The button's size. */
  readonly size = input<'small' | 'large' | undefined>('small');
  /** Disables the star. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** The place was put in or taken out of a list; `saved` is the new state. */
  readonly onToggle = output<FavouriteToggle<T>>();

  private readonly popover = viewChild(Popover);
  protected readonly texts$ = toSignal(this.config.translationObserver.pipe(mapTo(() => readFavouriteTexts(this.config.translation))), { initialValue: readFavouriteTexts(this.config.translation) });
  protected readonly saved = computed(() => this.savedIn().length > 0);
  private readonly name = computed(() => this.place()?.title ?? '');
  protected readonly label = computed(() => fillText(this.saved() ? this.texts$().unstar : this.texts$().star, { name: this.name() }));
  protected readonly chooseLabel = computed(() => fillText(this.texts$().chooseLists, { name: this.name() }));
  /** Optimus writes `autofocus` on every button unless told not to: the first star of a list took the focus of the page. */
  protected readonly noAutofocus = { autofocus: false };
  protected readonly pressedPt = computed(() => ({ root: { 'aria-pressed': this.saved(), disabled: this.disabled() || !this.place(), ...(this.lists().length > 1 ? { 'aria-haspopup': 'dialog' } : {}) } }));

  protected press(event: Event): void {
    if (this.lists().length > 1) {
      this.popover()?.toggle(event);
      return;
    }
    const listId = this.lists()[0]?.id ?? DEFAULT_FAVOURITE_LIST;
    this.toggle(listId, !this.savedIn().includes(listId));
  }

  protected toggle(listId: string, saved = !this.savedIn().includes(listId)): void {
    const place = this.place();
    if (place) this.onToggle.emit({ place, listId, saved });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}
