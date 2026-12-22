import { Component } from '@angular/core';
import { Skeleton } from '@openng/optimus-ui/skeleton';

@Component({
  selector: 'sc-scene-p-skeleton',
  imports: [Skeleton],
  template: `
    <div><p-skeleton shape="circle" size="3.5rem" /><div class="lines"><p-skeleton width="60%" /><p-skeleton width="40%" /></div></div>
    <p-skeleton height="3.5rem" />
  `,
  styles: `
    :host { display: grid; gap: 1rem; }
    div { display: flex; align-items: center; gap: 1rem; }
    .lines { display: grid; flex: 1; gap: 0.5rem; }
  `,
})
export class SkeletonScene {}
