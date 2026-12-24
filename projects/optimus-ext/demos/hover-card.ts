import { Component } from '@angular/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { OxHoverCard } from 'optimus-ext/hover-card';
import { OxNameColor } from 'optimus-ext/name-color';

/**
 * Basic
 * Rest on the name, or reach it with Tab. The pointer can go into the card, and Escape closes it.
 */
@Component({
  selector: 'ox-demo-hover-card-basic',
  imports: [Avatar, OxHoverCard, OxNameColor],
  template: `
    <p style="margin: 0; min-height: 9rem">Reviewed by <a href="#ada" [oxHoverCard]="card" (click)="$event.preventDefault()" style="color: var(--p-primary-color); font-weight: 600">Ada Vermeer</a> this morning.</p>
    <ng-template #card>
      <div style="display: flex; gap: 0.75rem">
        <p-avatar label="AV" shape="circle" size="large" oxNameColor="Ada Vermeer" />
        <div>
          <strong>Ada Vermeer</strong>
          <div style="color: var(--p-text-muted-color); font-size: 0.875rem">Designer · Utrecht</div>
          <div style="margin-top: 0.5rem; font-size: 0.875rem">Works on the map and its icons.</div>
        </div>
      </div>
    </ng-template>
  `,
})
export class HoverCardBasicDemo {}
