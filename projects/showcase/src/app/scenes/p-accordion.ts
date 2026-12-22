import { Component } from '@angular/core';
import { AccordionModule } from '@openng/optimus-ui/accordion';

@Component({
  selector: 'sc-scene-p-accordion',
  imports: [AccordionModule],
  template: `
    <p-accordion value="0">
      @for (question of questions; track question.title; let i = $index) {
        <p-accordion-panel [value]="'' + i">
          <p-accordion-header>{{ question.title }}</p-accordion-header>
          <p-accordion-content><p>{{ question.text }}</p></p-accordion-content>
        </p-accordion-panel>
      }
    </p-accordion>
  `,
  styles: `
    p { margin: 0; }
  `,
})
export class AccordionScene {
  readonly questions = [
    { title: 'Can I bring my bicycle?', text: 'Yes, with a bicycle ticket. Walk it on board.' },
    { title: 'When should I be there?', text: 'Boarding closes ten minutes before departure.' },
    { title: 'Are dogs allowed?', text: 'Yes, on a lead.' },
  ];
}
