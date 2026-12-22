import { Component } from '@angular/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { OxNameColor } from 'optimus-ext/name-color';

@Component({
  selector: 'sc-scene-name-color',
  imports: [Avatar, OxNameColor],
  template: `
    @for (person of crew; track person.name) {
      <div class="person">
        <p-avatar [label]="person.initials" shape="circle" [oxNameColor]="person.name" />
        <span>{{ person.name }}<small>{{ person.role }}</small></span>
      </div>
    }
  `,
  styles: `
    :host { display: grid; gap: 0.75rem; }
    .person { display: flex; align-items: center; gap: 0.75rem; }
    small { display: block; color: var(--p-text-muted-color); font-size: 0.8125rem; }
  `,
})
export class NameColorScene {
  readonly crew = [
    { name: 'Ines Carvalho', initials: 'IC', role: 'Captain' },
    { name: 'Tom de Vries', initials: 'TV', role: 'First mate' },
    { name: 'Noor Bakker', initials: 'NB', role: 'Deck' },
  ];
}
