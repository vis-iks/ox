import { Directive, inject } from '@angular/core';
import { BaseComponent } from '@openng/optimus-ui/basecomponent';
import { ToggleButton } from '@openng/optimus-ui/togglebutton';
import { DenseTogglebuttonStyle } from './dense-togglebutton-style';

/**
 * A third, denser size for `p-togglebutton`, below `size="small"`: for a row of toggle chips (the
 * layers of a map, the filters of a toolbar) where `small` is still a full form control. It
 * changes padding, height, radius and font size only; colours, states and keys stay the toggle
 * button's. A mark or a count goes in the `content` template.
 *
 * ```html
 * <p-togglebutton oxDense [ngModel]="on()" (onChange)="set($event.checked)" ariaLabel="Vehicles">
 *   <ng-template #content><span class="dot"></span> Vehicles</ng-template>
 * </p-togglebutton>
 * ```
 */
@Directive({
  selector: 'p-togglebutton[oxDense], p-toggleButton[oxDense], p-toggle-button[oxDense]',
  providers: [DenseTogglebuttonStyle],
  host: { '[class]': "cx('root')" },
})
export class OxDenseToggleButton extends BaseComponent {
  componentName = 'OxDenseToggleButton';
  _componentStyle = inject(DenseTogglebuttonStyle);
}

/**
 * `ToggleButton` with `oxDense`, for a standalone component's `imports`. Needed only here: it lets
 * a file that must not import Optimus itself (the app kit's rule) use the directive. Optimus's own
 * option on `ToggleButton` would need no such list.
 */
export const OX_DENSE_TOGGLEBUTTON = [ToggleButton, OxDenseToggleButton] as const;
