import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Menu } from '@openng/optimus-ui/menu';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { Alerts } from './alerts';
import { Boards } from './boards';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Rule } from './model';
import { RuleRow } from './rule-row';

const SHOWN = [{ id: 'all', name: 'All' }, { id: 'open', name: 'Going off' }, { id: 'paused', name: 'Paused' }];

/** The rules in their folders. */
@Component({
  selector: 'ox-monitoring-rules',
  imports: [Button, FormsModule, IconField, InputIcon, InputText, Menu, OxEmptyState, RuleRow, SelectButton],
  template: `
    <div class="line wrap">
      <p-iconfield class="find"><p-inputicon class="pi pi-search" /><input pInputText type="search" placeholder="Search rules and labels" aria-label="Search rules and labels" [ngModel]="words()" (ngModelChange)="words.set($event)" /></p-iconfield>
      <p-selectbutton size="small" ariaLabel="Which rules" [options]="kinds" optionLabel="name" optionValue="id" [allowEmpty]="false" [ngModel]="kind()" (ngModelChange)="kind.set($event)" />
    </div>
    @for (group of groups(); track group.folder.id) {
      <section class="box">
        <header><i [class]="group.folder.icon" aria-hidden="true"></i><h2 class="sub grow">{{ group.folder.name }}</h2>
          @if (desk.edits() && watching(group.rules)) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-pause" label="Pause all" [ariaLabel]="'Pause all rules of ' + group.folder.name" (onClick)="alerts.pause(ids(group.rules), true)" /> }
        </header>
        <ul>@for (own of group.rules; track own.id) { <li><ox-monitoring-rule-row [rule]="own" (menu)="open(own, $event)" /></li> }</ul>
      </section>
    } @empty { <ox-empty-state kind="no-results" title="No rule like that" (onAction)="words.set(''); kind.set('all')" /> }
    <p-menu #menu [popup]="true" appendTo="body" [model]="items()" />
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; }
    .find { flex: 1 1 14rem; max-width: 24rem; }
    .find input { width: 100%; }
    li + li { border-top: 1px solid var(--p-content-border-color); }
  `],
})
export class RulesTab {
  protected readonly alerts = inject(Alerts);
  protected readonly desk = inject(Desk);
  private readonly boards = inject(Boards);
  protected readonly kinds = SHOWN;
  protected readonly kind = signal('all');
  protected readonly words = signal('');
  protected readonly groups = computed(() => {
    const words = this.words().toLowerCase().split(/\s+/).filter(Boolean);
    const open = new Set(this.alerts.open().map(({ rule }) => rule.id));
    const all = this.alerts.rules().filter((own) => (this.kind() === 'all' || (this.kind() === 'open' ? open.has(own.id) : own.paused)) && words.every((word) => [own.name, own.query, ...Object.entries(own.labels).flat()].join('\n').toLowerCase().includes(word)));
    return this.boards.folders().map((folder) => ({ folder, rules: all.filter((own) => own.folder === folder.id) })).filter(({ rules }) => rules.length);
  });
  private readonly menu = viewChild.required(Menu);
  private readonly asked = signal<Rule | null>(null);
  protected readonly items = computed<MenuItem[]>(() => {
    const own = this.asked();
    return !own ? [] : [
      { label: 'Change', icon: 'pi pi-pencil', command: () => this.alerts.editing.set(own) },
      { label: 'Make a copy', icon: 'pi pi-copy', command: () => this.alerts.editing.set({ ...own, id: undefined, name: `${own.name} (copy)` }) },
      { label: own.paused ? 'Watch again' : 'Pause', icon: own.paused ? 'pi pi-play' : 'pi pi-pause', command: () => this.alerts.pause([own.id], !own.paused) },
      { separator: true },
      { label: 'Delete', icon: 'pi pi-trash', command: () => this.alerts.removeRule(own.id) },
    ];
  });

  protected watching(rules: readonly Rule[]): boolean {
    return rules.some(({ paused }) => !paused);
  }
  protected ids(rules: readonly Rule[]): readonly string[] {
    return rules.filter(({ paused }) => !paused).map(({ id }) => id);
  }
  protected open(rule: Rule, event: Event): void {
    this.asked.set(rule);
    this.menu().toggle(event);
  }
}
