import { Component, computed, input, output, viewChild } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Menu } from '@openng/optimus-ui/menu';
import { CALLOUTS, calloutKind } from './callout-kinds';

/** The first line of a callout while you write: its kind, its title, and whether it can be folded. */
@Component({
  selector: 'ox-notes-callout-head',
  imports: [Menu],
  template: `
    <button type="button" class="kind" [attr.aria-label]="'Kind of callout: ' + own().name" aria-haspopup="menu" (click)="menu().toggle($event)"><i [class]="own().icon" aria-hidden="true"></i></button>
    <input #name type="text" [value]="title()" [placeholder]="own().name" aria-label="Title of the callout" (change)="onTitle.emit(name.value.trim())" (keydown.enter)="onTitle.emit(name.value.trim()); onLeave.emit()" (keydown.arrowdown)="onLeave.emit()" />
    @if (fold()) {
      <button type="button" class="fold" [class.closed]="folded()" [attr.aria-expanded]="!folded()" [attr.aria-label]="folded() ? 'Unfold' : 'Fold'" (click)="onFolded.emit(!folded())"><i class="pi pi-chevron-down" aria-hidden="true"></i></button>
    }
    <p-menu [model]="items()" [popup]="true" appendTo="body" [style]="{ maxHeight: '22rem', overflow: 'auto' }" />
  `,
  styles: `
    :host { display: flex; align-items: center; gap: 0.25rem; }
    p-menu { display: contents; }
    button { display: grid; flex: none; place-items: center; width: 1.75rem; height: 1.75rem; margin-inline-start: -0.375rem; padding: 0; border: 0 none; border-radius: var(--p-content-border-radius); background: transparent; color: var(--p-text-muted-color); cursor: pointer; }
    button:hover { background: color-mix(in srgb, var(--hue), transparent 85%); }
    .kind { color: var(--hue); }
    .fold .pi { font-size: 0.75rem; transition: transform var(--p-transition-duration); }
    .fold.closed .pi { transform: rotate(-90deg); }
    input { flex: 1; min-width: 0; padding: 0; border: 0 none; outline: 0 none; background: transparent; color: inherit; font: inherit; font-weight: 600; }
    input::placeholder { color: inherit; opacity: 1; }
    input:focus::placeholder { opacity: 0.5; }
    button:focus-visible { outline: var(--p-focus-ring-width) var(--p-focus-ring-style) var(--p-focus-ring-color); outline-offset: 1px; box-shadow: var(--p-focus-ring-shadow); }
    @media (prefers-reduced-motion: reduce) { .fold .pi { transition: none; } }
  `,
})
export class CalloutHead {
  readonly kind = input('note');
  readonly title = input('');
  readonly fold = input('');
  /** Folded now, on this screen; the text says how it begins. */
  readonly folded = input(false);
  readonly onKind = output<string>();
  readonly onTitle = output<string>();
  readonly onFold = output<'' | '+' | '-'>();
  readonly onFolded = output<boolean>();
  readonly onRemove = output<void>();
  /** The caret goes to the text under it. */
  readonly onLeave = output<void>();
  protected readonly menu = viewChild.required(Menu);
  protected readonly own = computed(() => calloutKind(this.kind()));
  protected readonly items = computed<MenuItem[]>(() => [
    { label: 'Kind', items: CALLOUTS.map(({ id, name, icon }) => ({ label: name, icon, command: () => this.onKind.emit(id) })) },
    { label: 'Folding', items: [
      { label: 'Always open', icon: this.fold() === '' ? 'pi pi-check' : 'pi', command: () => this.onFold.emit('') },
      { label: 'Can be folded', icon: this.fold() === '+' ? 'pi pi-check' : 'pi', command: () => this.onFold.emit('+') },
      { label: 'Begins folded', icon: this.fold() === '-' ? 'pi pi-check' : 'pi', command: () => this.onFold.emit('-') },
      { separator: true },
      { label: 'Take the box away', icon: 'pi pi-times', command: () => this.onRemove.emit() },
    ] },
  ]);
}
