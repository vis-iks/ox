import { Component, input, model } from '@angular/core';

/** One of a few kinds, each with an icon: a row of radio buttons that the arrow keys go through. */
@Component({
  selector: 'ox-trips-kind-choice',
  template: `
    @for (own of kinds(); track own.id) {
      <button type="button" role="radio" [attr.aria-checked]="kind() === own.id" [attr.tabindex]="kind() === own.id ? 0 : -1" (click)="kind.set(own.id)" (keydown)="move($event)"><i [class]="own.icon" [style.color]="own.hue && kind() !== own.id ? 'var(--p-' + own.hue + '-500)' : null" aria-hidden="true"></i><span>{{ own.name }}</span></button>
    }
  `,
  styles: `
    :host { display: grid; grid-template-columns: repeat(auto-fit, minmax(7.5rem, 1fr)); gap: 0.5rem; }
    button { display: flex; align-items: center; gap: 0.5rem; min-width: 0; padding: 0.5rem 0.625rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; font-size: 0.875rem; line-height: 1.3; text-align: start; cursor: pointer; }
    button:hover { background: var(--p-content-hover-background); }
    button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    [aria-checked='true'], [aria-checked='true']:hover { border-color: var(--p-primary-color); background: var(--p-highlight-background); color: var(--p-highlight-color); }
  `,
  host: { role: 'radiogroup', '[attr.aria-label]': 'label()' },
})
export class KindChoice {
  readonly kinds = input.required<readonly { readonly id: string; readonly name: string; readonly icon: string; readonly hue?: string }[]>();
  readonly label = input.required<string>();
  readonly kind = model.required<string>();

  protected move(event: KeyboardEvent): void {
    const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const all = this.kinds();
    const next = (all.findIndex(({ id }) => id === this.kind()) + step + all.length) % all.length;
    this.kind.set(all[next].id);
    ((event.target as HTMLElement).parentElement!.children[next] as HTMLElement).focus();
  }
}
