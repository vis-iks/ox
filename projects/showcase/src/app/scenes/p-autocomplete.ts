import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AutoComplete } from '@openng/optimus-ui/autocomplete';

@Component({
  selector: 'sc-scene-p-autocomplete',
  imports: [AutoComplete, FormsModule],
  template: `
    <p-autocomplete [(ngModel)]="harbours" [suggestions]="found()" (completeMethod)="find($event.query)" [multiple]="true" [dropdown]="true" ariaLabel="Harbours" fluid />
  `,
})
export class AutocompleteScene {
  readonly harbours = signal(['Harlingen', 'Vlieland']);
  readonly found = signal<string[]>([]);

  find(text: string): void {
    this.found.set(['Den Helder', 'Harlingen', 'Holwerd', 'Lauwersoog', 'Vlieland'].filter((harbour) => harbour.toLowerCase().includes(text.toLowerCase())));
  }
}
