import { Component } from '@angular/core';

/** The mark of OX: a big O, Optimus UI, with a small one bonded to it, as in oxygen. */
@Component({
  selector: 'sc-logo',
  template: `
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <mask id="sc-logo-bond" maskUnits="userSpaceOnUse" x="0" y="0" width="32" height="32"><path fill="#fff" d="M0 0h32v32H0z" /><circle cx="25" cy="7" r="6.8" /></mask>
      <circle class="o" cx="13" cy="18.5" r="9.2" mask="url(#sc-logo-bond)" />
      <circle class="x" cx="25" cy="7" r="4.6" />
    </svg>
  `,
  styles: `
    :host { display: block; flex: none; width: 1.75rem; height: 1.75rem; }
    svg { display: block; width: 100%; height: 100%; }
    .o { fill: none; stroke: var(--p-primary-color); stroke-width: 5.6; }
    .x { fill: color-mix(in srgb, var(--p-primary-color) 65%, var(--p-content-background)); }
  `,
})
export class Logo {}
