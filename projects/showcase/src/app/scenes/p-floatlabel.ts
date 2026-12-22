import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FloatLabel } from '@openng/optimus-ui/floatlabel';
import { InputText } from '@openng/optimus-ui/inputtext';

@Component({
  selector: 'sc-scene-p-floatlabel',
  imports: [FloatLabel, FormsModule, InputText],
  template: `
    <p-floatlabel><input pInputText id="over" [(ngModel)]="harbour" /><label for="over">Harbour</label></p-floatlabel>
    <p-floatlabel variant="in"><input pInputText id="in" [(ngModel)]="harbour" /><label for="in">Harbour</label></p-floatlabel>
    <p-floatlabel variant="on"><input pInputText id="on" [(ngModel)]="harbour" /><label for="on">Harbour</label></p-floatlabel>
  `,
  styles: `
    :host { display: grid; gap: 1.25rem; padding-top: 1rem; }
    input { width: 100%; box-sizing: border-box; }
  `,
})
export class FloatlabelScene {
  readonly harbour = signal('Harlingen');
}
