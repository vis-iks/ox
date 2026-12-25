import { Component, computed, inject, input, model } from '@angular/core';
import { _IdGenerator } from '@angular/cdk/a11y';
import { LOOK } from './look';
import { MARK_WORDS } from './names';

/** A mark from one to five, with what it means in words. */
@Component({
  selector: 'ox-hrm-mark',
  template: `
    <span class="small strong" [id]="key">{{ name() }}</span>
    <span class="line dots" role="radiogroup" [attr.aria-labelledby]="key">
      @for (own of [1, 2, 3, 4, 5]; track own) { <button type="button" role="radio" [disabled]="disabled()" [attr.aria-checked]="value() === own" [attr.tabindex]="own === (value() ?? 1) ? 0 : -1" [attr.aria-label]="own + ', ' + words[own]" [title]="words[own]" (click)="value.set(own)" (keydown)="move($event)">{{ own }}</button> }
    </span>
    <span class="small muted word">{{ word() }}</span>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 0.25rem 1rem; }
    .word { grid-column: 1 / -1; min-height: 1.25rem; }
    .dots { gap: 0.25rem; }
    button { width: 2rem; height: 2rem; padding: 0; border: 1px solid var(--p-content-border-color); border-radius: 50%; background: none; color: inherit; font: inherit; font-size: 0.875rem; cursor: pointer; }
    button:disabled { cursor: default; }
    button:not(:disabled):hover { background: var(--p-content-hover-background); }
    button[aria-checked='true'] { border-color: var(--p-primary-color); background: var(--p-primary-color); color: var(--p-primary-contrast-color); font-weight: 600; }
  `],
})
export class MarkInput {
  readonly name = input.required<string>();
  readonly value = model<number | undefined>(undefined);
  readonly disabled = input(false);
  protected readonly key = inject(_IdGenerator).getId('hrm-mark-');
  protected readonly words = MARK_WORDS;
  protected readonly word = computed(() => MARK_WORDS[this.value() ?? 0]);

  protected move(event: KeyboardEvent): void {
    const step = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = Math.min(5, Math.max(1, (this.value() ?? 1) + step));
    this.value.set(next);
    ((event.target as HTMLElement).parentElement!.children[next - 1] as HTMLElement).focus();
  }
}
