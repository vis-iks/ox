import { Component } from '@angular/core';
import { Badge } from '@openng/optimus-ui/badge';

@Component({
  selector: 'sc-scene-p-badge',
  imports: [Badge],
  template: `
    <p-badge value="2" />
    <p-badge value="8" severity="success" />
    <p-badge value="4" severity="warn" />
    <p-badge value="3" severity="danger" />
    <p-badge value="12" size="large" severity="info" />
  `,
  styles: `
    :host { display: flex; align-items: center; gap: 0.75rem; }
  `,
})
export class BadgeScene {}
