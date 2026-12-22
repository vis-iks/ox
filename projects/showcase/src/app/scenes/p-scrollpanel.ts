import { Component } from '@angular/core';
import { ScrollPanel } from '@openng/optimus-ui/scrollpanel';

@Component({
  selector: 'sc-scene-p-scrollpanel',
  imports: [ScrollPanel],
  template: `
    <p-scrollpanel [style]="{ width: '100%', height: '9rem' }">
      @for (rule of rules; track rule) { <p>{{ rule }}</p> }
    </p-scrollpanel>
  `,
  styles: `
    p { margin: 0 1rem 0.75rem 0; }
  `,
})
export class ScrollpanelScene {
  readonly rules = ['Stay seated while the ship moors.', 'Keep the stairs free.', 'Smoke on the open deck only.', 'Keep dogs on a lead.', 'Return to your car when asked.', 'Follow the crew in an emergency.'];
}
