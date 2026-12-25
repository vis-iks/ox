import { Component, computed, inject } from '@angular/core';
import { Desk } from './desk';
import { Links } from './links';
import { LOOK } from './look';
import { Vault } from './vault';
import { count } from './words';

/** How the open note is doing, in one line at the bottom. */
@Component({
  selector: 'ox-notes-status',
  template: `
    @if (desk.shown(); as file) {
      @if (file.kind === 'note') {
        <button type="button" class="plain focus" (click)="desk.panel('right', 'links', true)">{{ count(links.to(file.id).length, 'link') }} here</button>
        @if (open()) { <span>{{ count(open(), 'open task') }}</span> }
        <span>{{ count(facts()!.words, 'word') }}</span>
        <span>{{ count(facts()!.characters, 'character') }}</span>
      } @else { <button type="button" class="plain focus" (click)="desk.panel('right', 'links', true)">{{ count(links.to(file.id).length, 'link') }} here</button> }
    } @else if (graph()) { <span>{{ count(vault.notes().length, 'note') }}</span><span>{{ count(all(), 'link') }}</span> }
  `,
  styles: [LOOK, `
    :host { display: flex; flex: none; align-items: center; justify-content: flex-end; gap: 1.25rem; box-sizing: border-box; height: 1.75rem; padding-inline: 1rem; border-top: 1px solid var(--p-content-border-color); color: var(--p-text-muted-color); font-size: 0.75rem; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .plain { width: auto; border-radius: var(--p-content-border-radius); }
    .plain:hover { color: var(--p-text-color); }
  `],
})
export class StatusBar {
  protected readonly desk = inject(Desk);
  protected readonly links = inject(Links);
  protected readonly vault = inject(Vault);
  protected readonly count = count;
  protected readonly facts = computed(() => (this.desk.shown() ? this.links.facts(this.desk.shown()!) : null));
  protected readonly graph = computed(() => this.desk.tab().view.kind === 'graph');
  protected readonly all = computed(() => this.vault.notes().reduce((sum, note) => sum + this.links.facts(note).links.length, 0));
  protected readonly open = computed(() => this.facts()?.tasks.filter(({ done }) => !done).length ?? 0);
}
