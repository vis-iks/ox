import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, inject, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { FacetsSwitchStyle } from './facets-switch-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface FacetsSwitchPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  toggle?: Record<string, unknown>;
  label?: Record<string, unknown>;
  count?: Record<string, unknown>;
}

const FACETS_SWITCH_INSTANCE = new InjectionToken<OxFacetsSwitch>('FACETS_SWITCH_INSTANCE');
let nextId = 0;

/**
 * A yes/no facet: a switch, its label and how many it would match, dimmed at zero. The body of an
 * `ox-facets` group with `heading: false`, or on its own.
 *
 * ```html
 * <ng-template oxFacet="inStock" let-facet><ox-facets-switch [label]="facet.label" [count]="12" [(checked)]="inStock" /></ng-template>
 * ```
 */
@Component({
  selector: 'ox-facets-switch',
  imports: [Bind, FormsModule, ToggleSwitch],
  template: `
    <p-toggleswitch [autofocus]="false" [inputId]="id" [pt]="{ root: ptm('toggle') }" [ngModel]="checked()" [ngModelOptions]="{ standalone: true }" (ngModelChange)="checked.set($event)" />
    <label [class]="cx('label')" [pBind]="ptm('label')" [for]="id">{{ label() }}</label>
    @if (count() !== null) {
      <span [class]="cx('count')" [pBind]="ptm('count')">{{ count() }}</span>
    }
  `,
  providers: [FacetsSwitchStyle, { provide: FACETS_SWITCH_INSTANCE, useExisting: OxFacetsSwitch }, { provide: PARENT_INSTANCE, useExisting: OxFacetsSwitch }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxFacetsSwitch extends BaseComponent<FacetsSwitchPassThrough> {
  componentName = 'OxFacetsSwitch';
  $pcOxFacetsSwitch: OxFacetsSwitch | undefined = inject(FACETS_SWITCH_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(FacetsSwitchStyle);

  /** The switch's label, already translated; clicking it toggles the switch. */
  readonly label = input.required<string>();
  /** How many it would match; `null` shows none. */
  readonly count = input<number | null>(null);
  /** Whether the switch is on (two-way). */
  readonly checked = model(false);

  protected readonly id = `ox-facets-switch-${nextId++}`;

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}
