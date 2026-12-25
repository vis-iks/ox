import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { Issues } from './issues';
import { LOOK } from './look';
import type { Issue, LinkKind } from './model';
import { KINDS, LINKS } from './names';
import { IssueLinkTo, KindIcon, StatusTag } from './parts';

/** Other issues this one has to do with: what it blocks, and what it waits for. */
@Component({
  selector: 'ox-tracker-links',
  imports: [Button, FormsModule, IssueLinkTo, KindIcon, OxItemPicker, Select, StatusTag],
  template: `
    <h3>Links</h3>
    @if (links().length) {
      <ul class="box">
        @for (link of links(); track link.issue.key) {
          <li>
            <span class="small how" [class.bad]="link.kind === 'blocked' && !issues.isDone(link.issue)">{{ names[link.kind] }}</span>
            <ox-tracker-kind [kind]="link.issue.kind" /><a class="link grow cut" [oxIssue]="link.issue.key" [title]="link.issue.title"><span class="muted small">{{ link.issue.key }}</span> {{ link.issue.title }}</a>
            <ox-tracker-status [id]="link.issue.status" />
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Take away the link with ' + link.issue.key" title="Take away" (onClick)="issues.unlink(issue().key, { kind: link.kind, key: link.issue.key })" />
          </li>
        }
      </ul>
    }
    <div class="line small"><span>This issue</span><p-select size="small" appendTo="body" ariaLabel="How they belong together" optionLabel="label" optionValue="value" [options]="kinds" [ngModel]="kind()" (ngModelChange)="kind.set($event)" /><ox-item-picker label="Choose an issue" icon="pi pi-link" [items]="others()" [selected]="[]" (selectedChange)="add($event[0])" /></div>
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.625rem; }
      li { display: flex; align-items: center; gap: 0.5rem; padding: 0.25rem 0.25rem 0.25rem 0.75rem; }
      li + li { border-top: 1px solid var(--p-content-border-color); }
      .how { flex: none; width: 6.5rem; color: var(--p-text-muted-color); }
      .how.bad { color: var(--p-red-500); }
    `,
  ],
})
export class LinksList {
  protected readonly issues = inject(Issues);
  readonly issue = input.required<Issue>();
  protected readonly names = LINKS;
  protected readonly kinds = (['blocks', 'blocked', 'relates'] as const).map((value) => ({ value, label: LINKS[value] }));
  protected readonly kind = signal<LinkKind>('blocks');
  protected readonly links = computed(() => this.issue().links.flatMap(({ kind, key }) => { const issue = this.issues.get(key); return issue ? [{ kind, issue }] : []; }));
  protected readonly others = computed(() => this.issues.work().filter(({ key }) => key !== this.issue().key && !this.issue().links.some((link) => link.key === key)).map(({ key, title, kind }) => ({ id: key, label: title, detail: key, icon: KINDS[kind].icon })));

  protected add(key: string | undefined): void {
    if (key) this.issues.link(this.issue().key, this.kind(), key);
  }
}
