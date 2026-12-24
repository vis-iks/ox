import { Component, input } from '@angular/core';
import type { CarShape } from './data';

/** A car from the side, in the shape and colour of its kind. */
@Component({
  selector: 'ox-ride-car',
  template: `
    <svg viewBox="0 0 64 32" aria-hidden="true">
      @switch (shape()) {
        @case ('bike') {
          <g fill="none" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="17" cy="22" r="7" stroke="var(--p-text-muted-color)" /><circle cx="46" cy="22" r="7" stroke="var(--p-text-muted-color)" /><path d="M17 22 25 11h15M32 22H17M25 11l7 11 8-11M46 22 39 7h5M22 8h6" [attr.stroke]="color()" /></g>
          <rect x="6" y="3" width="13" height="10" rx="2" [attr.fill]="color()" />
        }
        @case ('van') {
          <path d="M5 25V9a4 4 0 0 1 4-4h33c3 0 5 1 7 3.500l5 6.500 5 1.500a3 3 0 0 1 2 3V25z" [attr.fill]="color()" />
          <path d="M10 8.500h11v6.500H10zM24 8.500h11v6.500H24zM38 8.500h4.500c1.500 0 2.500.500 3.500 2l3 4.500H38z" fill="var(--p-content-background)" opacity="0.85" />
        }
        @case ('long') {
          <path d="M3 25v-5c0-2 1-3 3-3.500l9-1.500 7-6c1.500-1.300 3-2 5-2h12c2.500 0 4 .700 6 2l7 5.500 6 1.500c2 .500 3 2 3 4V25z" [attr.fill]="color()" />
          <path d="m20 15 5-4.500c.800-.700 1.500-1 2.500-1H32V15zM35 9.500h4c1.500 0 2.500.300 3.500 1L49 15H35z" fill="var(--p-content-background)" opacity="0.85" />
        }
        @default {
          <path d="M6 25v-7c0-2 1-3 2-4l5-6c1.200-1.400 2.500-2 4.500-2H35c2.500 0 4 .600 6 2.200l7 5.800 6 1.500c2 .500 3 2 3 4V25z" [attr.fill]="color()" />
          <path d="m13 14 3.500-4c.700-.800 1.500-1 2.500-1h7v5zM29 9h6c1.500 0 2.500.300 3.500 1.200L44 14H29z" fill="var(--p-content-background)" opacity="0.85" />
        }
      }
      @if (shape() !== 'bike') {
        <g fill="var(--p-surface-800)"><circle cx="17" cy="25" r="5" /><circle [attr.cx]="shape() === 'van' ? 50 : 47" cy="25" r="5" /></g>
        <g fill="var(--p-surface-300)"><circle cx="17" cy="25" r="2" /><circle [attr.cx]="shape() === 'van' ? 50 : 47" cy="25" r="2" /></g>
      }
    </svg>
  `,
  styles: `
    :host { display: block; flex: none; width: 3.5rem; }
    svg { display: block; width: 100%; }
  `,
})
export class CarPicture {
  readonly shape = input<CarShape>('small');
  readonly color = input('var(--p-slate-400)');
}
