import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Popover } from '@openng/optimus-ui/popover';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Explorer, type Pane } from './explorer';

/** What was asked before, with a star on what you want to keep. Press one to ask it again. */
@Component({
  selector: 'ox-monitoring-asked',
  imports: [Button, OxFocusBack, OxTimeAgo, Popover],
  template: `
    <p-button size="small" severity="secondary" [text]="true" icon="pi pi-history" ariaLabel="Asked before" title="Asked before" (onClick)="list.toggle($event)" />
    <p-popover #list ariaLabel="Asked before" appendTo="body">
      <div class="list">
        @for (group of groups(); track group.name) {
          <p>{{ group.name }}</p>
          <ul>
            @for (own of group.all; track own.text) {
              <li>
                <p-button size="small" [severity]="own.starred ? 'warn' : 'secondary'" [text]="true" [rounded]="true" [icon]="own.starred ? 'pi pi-star-fill' : 'pi pi-star'" [ariaLabel]="own.starred ? 'Take the star off' : 'Star'" (onClick)="explorer.star(own.text)" />
                <button type="button" (click)="list.hide(); explorer.ask(own.kind, own.text, pane().id)"><code>{{ own.text }}</code><small><ox-time-ago [at]="own.at" /></small></button>
              </li>
            }
          </ul>
        } @empty { <p>Nothing yet</p> }
      </div>
    </p-popover>
  `,
  styles: `
    :host { display: contents; }
    p-popover { display: contents; }
    .list { width: min(30rem, 84vw); max-height: 24rem; overflow: auto; }
    p { margin: 0; padding: 0.25rem 0.5rem; color: var(--p-text-muted-color); font-size: 0.875rem; font-weight: 600; }
    ul { margin: 0 0 0.5rem; padding: 0; list-style: none; }
    li { display: flex; align-items: start; gap: 0.25rem; }
    li button { display: grid; flex: 1; gap: 0.125rem; min-width: 0; padding: 0.375rem 0.5rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    li button:hover { background: var(--p-content-hover-background); }
    code { font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace; font-size: 0.8125rem; overflow-wrap: anywhere; }
    small { color: var(--p-text-muted-color); font-size: 0.8125rem; }
  `,
})
export class AskedList {
  protected readonly explorer = inject(Explorer);
  readonly pane = input.required<Pane>();
  protected readonly groups = computed(() => {
    const all = this.explorer.asked().filter(({ kind }) => kind === this.pane().kind);
    return [{ name: 'With a star', all: all.filter(({ starred }) => starred) }, { name: 'Asked before', all: all.filter(({ starred }) => !starred) }].filter(({ all: own }) => own.length);
  });
}
