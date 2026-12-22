import { Component } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Tooltip } from '@openng/optimus-ui/tooltip';

@Component({
  selector: 'sc-scene-p-tooltip',
  imports: [Button, Tooltip],
  template: `
    <p-button label="Point at me" severity="secondary" pTooltip="Boarding closes at 09:05" tooltipPosition="bottom" />
  `,
})
export class TooltipScene {}
