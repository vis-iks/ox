import { Component } from '@angular/core';
import { ScrollTop } from '@openng/optimus-ui/scrolltop';

@Component({
  selector: 'sc-scene-p-scrolltop',
  imports: [ScrollTop],
  template: `
    <div>
      @for (time of times; track time) { <p>{{ time }} to Vlieland</p> }
      <p-scrolltop target="parent" [threshold]="60" />
    </div>
  `,
  styles: `
    div { height: 12rem; overflow: auto; padding: 0 1rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
  `,
})
export class ScrolltopScene {
  readonly times = ['07:00', '08:10', '09:15', '10:20', '11:30', '12:40', '13:50', '15:00', '16:05', '17:05', '18:15', '19:20'];
}
