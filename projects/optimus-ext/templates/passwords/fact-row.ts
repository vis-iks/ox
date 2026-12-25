import { Component, booleanAttribute, input, output } from '@angular/core';
import { Letters } from './letters';
import { LOOK } from './look';
import { Act } from './parts';

/** One thing you know: what it is, what it says, and what you can do with it. A hidden one asks before it shows. */
@Component({
  selector: 'ox-passwords-fact',
  imports: [Act, Letters],
  template: `
    <div class="two-lines">
      <span class="muted small">{{ label() }}</span>
      @if (blocked(); as why) { <span class="line muted"><i class="pi pi-eye-slash" aria-hidden="true"></i>{{ why }}</span> }
      @else if (secret() && !shown()) { <span class="dots"><span aria-hidden="true">••••••••••••</span><span class="hidden">Hidden</span></span> }
      @else if (mono()) { <ox-passwords-letters [class.area]="area()" [text]="value()" /> }
      @else { <span class="value" [class.area]="area()">{{ value() }}</span> }
      <ng-content />
    </div>
    <div class="line acts">
      <ng-content select="[acts]" />
      @if (!blocked()) {
        @if (secret()) { <ox-passwords-act [icon]="shown() ? 'pi pi-eye-slash' : 'pi pi-eye'" [label]="(shown() ? 'Hide: ' : 'Show: ') + label()" (press)="show.emit(!shown())" /> }
        @if (mono() && !area()) { <ox-passwords-act icon="pi pi-expand" [label]="'In large letters: ' + label()" (press)="enlarge.emit()" /> }
        <ox-passwords-act icon="pi pi-copy" [label]="'Copy: ' + label()" (press)="copy.emit()" />
      }
    </div>
  `,
  styles: [LOOK, `
    :host { display: flex; align-items: center; gap: 0.5rem; box-sizing: border-box; min-height: 3.75rem; padding: 0.5rem 0.5rem 0.5rem 1rem; }
    :host(:hover) { background: color-mix(in srgb, var(--p-content-hover-background) 50%, transparent); }
    .value { overflow-wrap: anywhere; }
    .area { font-size: 0.875rem; white-space: pre-wrap; }
    .dots { letter-spacing: 0.1em; }
    .acts { flex: none; gap: 0; align-self: center; }
  `],
})
export class FactRow {
  readonly label = input.required<string>();
  readonly value = input('');
  readonly secret = input(false, { transform: booleanAttribute });
  readonly mono = input(false, { transform: booleanAttribute });
  readonly area = input(false, { transform: booleanAttribute });
  /** Why it cannot be seen at all. */
  readonly blocked = input<string | null>(null);
  readonly shown = input(false);
  /** Somebody wants to see or hide it. */
  readonly show = output<boolean>();
  readonly enlarge = output<void>();
  readonly copy = output<void>();
}
