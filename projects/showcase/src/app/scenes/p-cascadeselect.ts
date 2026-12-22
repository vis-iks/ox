import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CascadeSelect } from '@openng/optimus-ui/cascadeselect';

@Component({
  selector: 'sc-scene-p-cascadeselect',
  imports: [CascadeSelect, FormsModule],
  template: `
    <p-cascadeselect [options]="regions" [(ngModel)]="harbour" optionLabel="name" optionValue="name" optionGroupLabel="name" [optionGroupChildren]="['harbours']" placeholder="Harbour" ariaLabel="Harbour" fluid />
  `,
})
export class CascadeselectScene {
  /** `any`: the component's own type for its options has no groups. */
  readonly regions: any[] = [
    { name: 'Mainland', harbours: [{ name: 'Harlingen' }, { name: 'Holwerd' }] },
    { name: 'Islands', harbours: [{ name: 'Vlieland' }, { name: 'Terschelling' }] },
  ];
  readonly harbour = signal(null);
}
