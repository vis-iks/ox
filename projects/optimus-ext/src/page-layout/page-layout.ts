import { ChangeDetectionStrategy, Component, Directive, InjectionToken, ViewEncapsulation, booleanAttribute, inject, input, model } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { mediaMatches } from 'optimus-ext/app-shell';
import { PageLayoutStyle } from './page-layout-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. The parts are elements of your own. */
export interface PageLayoutPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
}

/** The default media query under which the parts no longer fit beside each other. */
export const PAGE_LAYOUT_NARROW_QUERY = '(max-width: 62rem)';
/** In a narrow window: under each other (`stack`), one at a time (`one`, a list and its open item), or the main part first and the list under it (`main-first`, a map). */
export type PageLayoutNarrow = 'stack' | 'one' | 'main-first';

/** The list, menu or filters at the side. It scrolls on its own. */
@Directive({ selector: '[oxPageSide]', host: { class: 'ox-page-layout-side' } })
export class OxPageSide {}

/** The open item, between the side and the main part, so the list stays in view; leave it out while nothing is open. */
@Directive({ selector: '[oxPageDetail]', host: { class: 'ox-page-layout-detail' } })
export class OxPageDetail {}

/** The main part. It scrolls on its own. */
@Directive({ selector: '[oxPageMain]', host: { class: 'ox-page-layout-main', '[class.ox-page-layout-flush]': 'flush()' } })
export class OxPageMain {
  /** Edge to edge, without padding or gaps (a table, a map). */
  readonly flush = input(false, { transform: booleanAttribute });
}

const PAGE_LAYOUT_INSTANCE = new InjectionToken<OxPageLayout>('PAGE_LAYOUT_INSTANCE');

/**
 * The body of a page: a side column, an open item and the main part, each scrolling on its own, so
 * the page never does. The parts are elements of your own (`<aside oxPageSide>`), any of them may be
 * left out. In a narrow window they go under each other, show one at a time, or put the main part
 * first (`narrow`). Give it a parent that is a flex column with a height.
 *
 * ```html
 * <ox-page-layout narrow="one" [(view)]="view">
 *   <aside oxPageSide>…list…</aside>
 *   <section oxPageMain><button oxPageBack aria-label="Back to the list"><i class="pi pi-arrow-left"></i></button>…item…</section>
 * </ox-page-layout>
 * ```
 */
@Component({
  selector: 'ox-page-layout',
  template: `<ng-content />`,
  providers: [PageLayoutStyle, { provide: PAGE_LAYOUT_INSTANCE, useExisting: OxPageLayout }, { provide: PARENT_INSTANCE, useExisting: OxPageLayout }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxPageLayout extends BaseComponent<PageLayoutPassThrough> {
  componentName = 'OxPageLayout';
  $pcOxPageLayout: OxPageLayout | undefined = inject(PAGE_LAYOUT_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(PageLayoutStyle);

  /** The side column's width: `normal`, or `wide` for rows with two lines and more. */
  readonly side = input<'normal' | 'wide'>('normal');
  /** Takes the side column away (a writer's focus). */
  readonly sideHidden = input(false, { transform: booleanAttribute });
  /** What happens in a narrow window. */
  readonly narrow = input<PageLayoutNarrow>('stack');
  /** With `narrow="one"`: which part a narrow window shows; two-way. */
  readonly view = model<'side' | 'main'>('side');
  /** The media query of a narrow window. */
  readonly narrowQuery = input(PAGE_LAYOUT_NARROW_QUERY);

  /** Whether the window is narrow. */
  readonly isNarrow = mediaMatches(this.narrowQuery, PAGE_LAYOUT_NARROW_QUERY);

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}

/** The way back to the list, on a button or link of your own; it only shows where the parts show one at a time. */
@Directive({ selector: 'a[oxPageBack], button[oxPageBack]', host: { class: 'ox-page-layout-back', '(click)': "layout?.view.set('side')" } })
export class OxPageBack {
  protected readonly layout = inject(OxPageLayout, { optional: true });
}

/** Everything of `ox-page-layout`, for a standalone component's `imports`. */
export const OX_PAGE_LAYOUT_IMPORTS = [OxPageLayout, OxPageSide, OxPageDetail, OxPageMain, OxPageBack] as const;
