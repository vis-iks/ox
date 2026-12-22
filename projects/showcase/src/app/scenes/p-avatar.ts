import { Component } from '@angular/core';
import { Avatar } from '@openng/optimus-ui/avatar';

@Component({
  selector: 'sc-scene-p-avatar',
  imports: [Avatar],
  template: `
    <p-avatar label="I" size="xlarge" shape="circle" />
    <p-avatar icon="pi pi-user" size="large" shape="circle" />
    <p-avatar label="T" size="large" />
    <p-avatar icon="pi pi-users" />
  `,
  styles: `
    :host { display: flex; align-items: center; gap: 0.75rem; }
  `,
})
export class AvatarScene {}
