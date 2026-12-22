import { ChangeDetectionStrategy, Component, DestroyRef, Directive, ElementRef, InjectionToken, TemplateRef, ViewEncapsulation, afterNextRender, computed, contentChild, effect, inject, input, model, output, signal, untracked } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { map } from 'rxjs';
import { filmstripScrollTarget, filmstripTarget } from './filmstrip-model';
import { FilmstripStyle } from './filmstrip-style';

/** One thumbnail of the strip. */
export interface FilmstripItem {
  readonly id: string;
  /** The item's name: what a screen reader says, and the caption when there is none. */
  readonly label: string;
  /** The picture's address, drawn by the default thumbnail. */
  readonly src?: string;
  /** The short line under the thumbnail, such as a time or a size. */
  readonly caption?: string;
  /** The picture's text alternative; empty (decorative) when absent, as `label` already names the item. */
  readonly alt?: string;
}

/** What a thumbnail slot gets. */
export interface FilmstripThumbContext {
  /** The item. */
  readonly $implicit: FilmstripItem;
  readonly index: number;
  /** It is the current item. */
  readonly current: boolean;
}

/**
 * Draws a thumbnail's picture, in place of the `<img>` from the item's `src`: generated art, a
 * canvas, a video frame. It is only made once the frame comes near the viewport.
 */
@Directive({ selector: 'ng-template[oxFilmstripThumb]' })
export class OxFilmstripThumb {
  /** The slot's template. */
  readonly template = inject<TemplateRef<FilmstripThumbContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxFilmstripThumb, context: unknown): context is FilmstripThumbContext {
    void context;
    return true;
  }
}

/** Says once, the first time its element comes near the viewport, and then stops watching. */
@Directive({ selector: '[oxFilmstripNear]' })
export class OxFilmstripNear {
  /** The element came near the viewport (within 200 px). */
  readonly oxFilmstripNear = output<void>();

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let observer: IntersectionObserver | undefined;
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') {
        this.oxFilmstripNear.emit();
        return;
      }
      observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          observer?.disconnect();
          this.oxFilmstripNear.emit();
        },
        { rootMargin: '200px' },
      );
      observer.observe(element);
    });
    inject(DestroyRef).onDestroy(() => observer?.disconnect());
  }
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface FilmstripPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  strip?: Record<string, unknown>;
  frame?: Record<string, unknown>;
  thumb?: Record<string, unknown>;
  image?: Record<string, unknown>;
  caption?: Record<string, unknown>;
  button?: Record<string, unknown>;
}

/** Every text it speaks. */
export interface FilmstripTexts {
  /** The list's name. */
  label: string;
  previous: string;
  next: string;
}

/** The texts, keys of Optimus's `translation.aria` (set them with `Optimus.setTranslation`). */
export const FILMSTRIP_TRANSLATION_KEYS = { label: 'oxFilmstripLabel', previous: 'oxFilmstripPrevious', next: 'oxFilmstripNext' } as const;

const DEFAULT_TEXTS: FilmstripTexts = { label: 'Filmstrip', previous: 'Previous item', next: 'Next item' };

const FILMSTRIP_INSTANCE = new InjectionToken<OxFilmstrip>('FILMSTRIP_INSTANCE');

/**
 * A horizontal strip of thumbnails with the current one marked: the assets of a collection, or
 * moments of a recording (`caption` holds the time). Click, Enter or Space picks one; Left and
 * Right, Home and End move the current one and it scrolls into view (the strip only, never the
 * page). Thumbnails are drawn as they scroll near, by default an `<img>` from the item's `src`.
 *
 * ```html
 * <ox-filmstrip [items]="photos" [(currentId)]="currentId" />
 * ```
 */
@Component({
  selector: 'ox-filmstrip',
  imports: [Bind, NgTemplateOutlet, ButtonModule, OxFilmstripNear],
  template: `
    @let t = text();
    <p-button
      type="button"
      size="small"
      severity="secondary"
      [text]="true"
      [rounded]="true"
      icon="pi pi-chevron-left"
      [styleClass]="cx('button')"
      [ariaLabel]="t.previous"
      [disabled]="index() <= 0"
      (onClick)="go(-1)"
    />
    <div [class]="cx('strip')" [pBind]="ptm('strip')" role="listbox" aria-orientation="horizontal" [attr.aria-label]="ariaLabel() ?? t.label">
      @for (item of items(); track item.id; let i = $index) {
        <div
          [class]="cx('frame', { current: item.id === currentId() })"
          [pBind]="ptm('frame')"
          role="option"
          [attr.data-id]="item.id"
          [attr.aria-selected]="item.id === currentId()"
          [attr.aria-label]="item.caption ? item.label + ', ' + item.caption : item.label"
          [tabindex]="i === tabIndexOf() ? 0 : -1"
          (click)="pick(item)"
          (keydown)="onKey($event, i)"
          (oxFilmstripNear)="markNear(item.id)"
        >
          <div [class]="cx('thumb')" [pBind]="ptm('thumb')">
            @if (near().has(item.id)) {
              @if (thumbSlot(); as slot) {
                <ng-container *ngTemplateOutlet="slot; context: { $implicit: item, index: i, current: item.id === currentId() }" />
              } @else if (item.src) {
                <img [class]="cx('image')" [pBind]="ptm('image')" [src]="item.src" [alt]="item.alt ?? ''" loading="lazy" draggable="false" />
              }
            }
          </div>
          <span [class]="cx('caption')" [pBind]="ptm('caption')" aria-hidden="true">{{ item.caption ?? item.label }}</span>
        </div>
      }
    </div>
    <p-button
      type="button"
      size="small"
      severity="secondary"
      [text]="true"
      [rounded]="true"
      icon="pi pi-chevron-right"
      [styleClass]="cx('button')"
      [ariaLabel]="t.next"
      [disabled]="index() >= items().length - 1"
      (onClick)="go(1)"
    />
  `,
  providers: [FilmstripStyle, { provide: FILMSTRIP_INSTANCE, useExisting: OxFilmstrip }, { provide: PARENT_INSTANCE, useExisting: OxFilmstrip }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxFilmstrip extends BaseComponent<FilmstripPassThrough> {
  componentName = 'OxFilmstrip';
  $pcOxFilmstrip: OxFilmstrip | undefined = inject(FILMSTRIP_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(FilmstripStyle);

  /** The thumbnails, left to right. */
  readonly items = input.required<readonly FilmstripItem[]>();
  /** The id of the current item (two-way); none when `null`. */
  readonly currentId = model<string | null>(null);
  /** The list's accessible name; by default the `oxFilmstripLabel` text. */
  readonly ariaLabel = input<string | null>(null);
  /** Texts from the caller instead of the translation (any subset). */
  readonly texts = input<Partial<FilmstripTexts>>({});
  /** Draws a thumbnail's picture; the same as an `oxFilmstripThumb` template inside the element. */
  readonly thumbTemplate = input<TemplateRef<FilmstripThumbContext> | null>(null);
  /** An item was picked by click or key; `currentId` has changed as well. */
  readonly onPick = output<FilmstripItem>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly slotDirective = contentChild(OxFilmstripThumb);
  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  protected readonly text = computed<FilmstripTexts>(() => ({ ...this.translated(), ...this.texts() }));
  protected readonly thumbSlot = computed(() => this.thumbTemplate() ?? this.slotDirective()?.template ?? null);
  /** The thumbnails that came near the viewport, and so are drawn. */
  protected readonly near = signal<ReadonlySet<string>>(new Set());
  protected readonly index = computed(() => this.items().findIndex((item) => item.id === this.currentId()));
  /** The thumbnail that takes Tab: the current one, else the first. */
  protected readonly tabIndexOf = computed(() => Math.max(0, this.index()));

  constructor() {
    super();
    // Scrolls the strip only (never the page) to keep the current thumbnail in view.
    effect(() => {
      const id = this.currentId();
      if (!id) return;
      untracked(() => afterNextRender(() => this.reveal(id), { injector: this.injector }));
    });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected markNear(id: string): void {
    this.near.update((set) => new Set(set).add(id));
  }

  protected pick(item: FilmstripItem): void {
    this.currentId.set(item.id);
    this.onPick.emit(item);
  }

  protected go(step: number): void {
    const items = this.items();
    if (items.length === 0) return;
    this.pick(items[Math.min(Math.max(this.index() + step, 0), items.length - 1)]);
  }

  protected onKey(event: KeyboardEvent, index: number): void {
    const items = this.items();
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.pick(items[index]);
      return;
    }
    const target = filmstripTarget(event.key, index, items.length);
    if (target === null) return;
    event.preventDefault();
    this.pick(items[target]);
    this.frame(items[target].id)?.focus();
  }

  private frame(id: string): HTMLElement | null {
    return this.host.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`);
  }

  private reveal(id: string): void {
    const strip = this.host.querySelector<HTMLElement>('[role="listbox"]');
    const frame = this.frame(id);
    if (!strip || !frame) return;
    const target = filmstripScrollTarget(frame.offsetLeft, frame.offsetWidth, strip.scrollLeft, strip.clientWidth);
    if (target === null) return;
    const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    strip.scrollTo({ left: target, behavior: reduced ? 'auto' : 'smooth' });
  }

  private readTexts(): FilmstripTexts {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    return {
      label: aria[FILMSTRIP_TRANSLATION_KEYS.label] ?? DEFAULT_TEXTS.label,
      previous: aria[FILMSTRIP_TRANSLATION_KEYS.previous] ?? DEFAULT_TEXTS.previous,
      next: aria[FILMSTRIP_TRANSLATION_KEYS.next] ?? DEFAULT_TEXTS.next,
    };
  }
}
