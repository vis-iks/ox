import { ChangeDetectionStrategy, Component, Directive, InjectionToken, ViewEncapsulation, booleanAttribute, inject, input } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { RowListStyle } from './row-list-style';

/** The elements of an `oxRow`, through `pt`, as every Optimus component takes them. */
export interface RowPassThrough {
  host?: Record<string, unknown>;
  row?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  main?: Record<string, unknown>;
  name?: Record<string, unknown>;
  meta?: Record<string, unknown>;
}

/** Takes the bullets and gaps off a list of rows: `<ul oxRowList>`. */
@Directive({ selector: 'ul[oxRowList], ol[oxRowList]', host: { class: 'ox-row-list', role: 'list' } })
export class OxRowList {}

const ROW_INSTANCE = new InjectionToken<OxRow>('ROW_INSTANCE');

/**
 * One row of a list you go through (mails, places, documents), on a link or button of your own, so
 * it opens in a new tab like any link: an icon, a name, and under it one quiet line. One height for
 * one line, one for two. Something of your own before the name has the attribute `oxRowStart` (a
 * picture, a checkbox), the rest of the content goes at the end (a date, a tag). Optimus's `Listbox`
 * picks a value and its rows are no links.
 *
 * ```html
 * <ul oxRowList>
 *   @for (doc of docs(); track doc.id) {
 *     <li><a oxRow icon="pi pi-file" [name]="doc.title" [meta]="doc.author" [selected]="doc.id === open()" [routerLink]="doc.id">{{ doc.date }}</a></li>
 *   }
 * </ul>
 * ```
 */
@Component({
  selector: 'a[oxRow], button[oxRow]',
  imports: [Bind],
  template: `
    <ng-content select="[oxRowStart]" />
    @if (icon(); as name) {
      <i [class]="cx('icon') + ' ' + name" [pBind]="ptm('icon')" aria-hidden="true"></i>
    }
    <span [class]="cx('main')" [pBind]="ptm('main')">
      <span [class]="cx('name')" [pBind]="ptm('name')">{{ name() }}</span>
      @if (meta(); as line) {
        <span [class]="cx('meta')" [pBind]="ptm('meta')">{{ line }}</span>
      }
    </span>
    <ng-content />
  `,
  providers: [RowListStyle, { provide: ROW_INSTANCE, useExisting: OxRow }, { provide: PARENT_INSTANCE, useExisting: OxRow }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('row')", '[attr.aria-current]': "selected() ? 'true' : null" },
  hostDirectives: [Bind],
})
export class OxRow extends BaseComponent<RowPassThrough> {
  componentName = 'OxRow';
  $pcOxRow: OxRow | undefined = inject(ROW_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(RowListStyle);

  /** The row's name, already translated. */
  readonly name = input.required<string>();
  /** One quiet line under the name; with it the row is the two-line height. */
  readonly meta = input<string | null>(null);
  /** The icon's classes (`pi pi-file`). */
  readonly icon = input<string | null>(null);
  /** It is the open one. */
  readonly selected = input(false, { transform: booleanAttribute });
  /** A little lower, for long lists of short names. */
  readonly dense = input(false, { transform: booleanAttribute });

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'row']));
  }
}

/** Everything of `oxRowList`, for a standalone component's `imports`. */
export const OX_ROW_LIST_IMPORTS = [OxRowList, OxRow] as const;
