import { Component } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';

@Component({
  selector: 'sc-scene-p-button',
  imports: [Button],
  template: `
    <div>
      <p-button label="Save" icon="pi pi-check" />
      <p-button label="Cancel" severity="secondary" />
      <p-button label="Delete" severity="danger" />
    </div>
    <div>
      <p-button label="Outlined" [outlined]="true" />
      <p-button label="Text" [text]="true" />
      <p-button label="Raised" [raised]="true" />
      <p-button label="Rounded" [rounded]="true" />
    </div>
    <div>
      <p-button icon="pi pi-bell" [rounded]="true" severity="info" ariaLabel="Notifications" />
      <p-button icon="pi pi-heart" [rounded]="true" [outlined]="true" severity="help" ariaLabel="Favourite" />
      <p-button label="Loading" [loading]="true" />
    </div>
  `,
  styles: `
    :host { display: grid; gap: 1rem; }
    div { display: flex; flex-wrap: wrap; gap: 0.75rem; }
  `,
})
export class ButtonScene {}
