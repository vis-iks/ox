import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, inject, input } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ReferenceChipStyle } from './reference-chip-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface ReferenceChipPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  label?: Record<string, unknown>;
  number?: Record<string, unknown>;
  status?: Record<string, unknown>;
}

/** The colour of the icon: how the thing it points to is doing. */
export type ReferenceSeverity = 'success' | 'info' | 'warn' | 'danger' | 'secondary';

const REFERENCE_CHIP_INSTANCE = new InjectionToken<OxReferenceChip>('REFERENCE_CHIP_INSTANCE');

/**
 * An issue, a pull request, a task or a document inside a sentence: an icon in the colour of its
 * state, its title and its number, on a link or button of your own. A long title is cut, so the line
 * keeps its height. With `oxHoverCard` it says more when you rest on it.
 *
 * ```html
 * See <a oxReferenceChip href="/issues/42" icon="pi pi-check-circle" severity="success" status="Closed" label="Map flickers" number="#42"></a>.
 * ```
 */
@Component({
  selector: 'a[oxReferenceChip], button[oxReferenceChip]',
  imports: [Bind],
  template: `
    @if (icon(); as name) {
      <i [class]="cx('icon', { severity: severity() }) + ' ' + name" [pBind]="ptm('icon')" aria-hidden="true"></i>
    }
    @if (status()) {
      <span [class]="cx('status')" [pBind]="ptm('status')">{{ status() }}: </span>
    }
    <span [class]="cx('label')" [pBind]="ptm('label')">{{ label() }}</span>&ngsp;
    @if (number()) {
      <span [class]="cx('number')" [pBind]="ptm('number')">{{ number() }}</span>
    }
  `,
  providers: [ReferenceChipStyle, { provide: REFERENCE_CHIP_INSTANCE, useExisting: OxReferenceChip }, { provide: PARENT_INSTANCE, useExisting: OxReferenceChip }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxReferenceChip extends BaseComponent<ReferenceChipPassThrough> {
  componentName = 'OxReferenceChip';
  $pcOxReferenceChip: OxReferenceChip | undefined = inject(REFERENCE_CHIP_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(ReferenceChipStyle);

  /** The title of what it points to. */
  readonly label = input.required<string>();
  /** Its number or key (`#42`, `OX-17`). */
  readonly number = input<string | null>(null);
  /** An icon class for what it is and how it is doing (`pi pi-check-circle`). */
  readonly icon = input<string | null>(null);
  /** The icon's colour. */
  readonly severity = input<ReferenceSeverity>('secondary');
  /** The state in words ("Closed"), for whoever cannot see the icon. */
  readonly status = input<string | null>(null);

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}
