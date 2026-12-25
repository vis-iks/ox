import { Component, Directive, booleanAttribute, computed, inject, input } from '@angular/core';
import { Tag } from '@openng/optimus-ui/tag';
import { OxPersonAvatar, type PersonAvatarSize } from 'optimus-ext/person-avatar';
import { Issues } from './issues';
import type { Issue, Kind, Priority } from './model';
import { KINDS, PRIORITIES } from './names';
import { Project } from './project';

/** A link that opens an issue. With a router this is your `routerLink`. */
@Directive({ selector: 'a[oxIssue]', host: { '[attr.href]': "'#/' + oxIssue()", '(click)': 'go($event)' } })
export class IssueLinkTo {
  private readonly project = inject(Project);
  readonly oxIssue = input.required<string>();

  protected go(event: MouseEvent): void {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    this.project.open(this.oxIssue());
  }
}

/** Who does it, or an empty place while nobody does. */
@Component({
  selector: 'ox-tracker-face',
  imports: [OxPersonAvatar],
  template: `<ox-person-avatar [decorative]="!alone()" [name]="name()" [size]="size()" />`,
  styles: `:host { display: inline-flex; flex: none; }`,
})
export class Face {
  private readonly project = inject(Project);
  readonly id = input.required<string | null>();
  readonly size = input<PersonAvatarSize>('normal');
  /** Without the name beside it: a screen reader says it, and it shows on hover. */
  readonly alone = input(false, { transform: booleanAttribute });
  protected readonly name = computed(() => (this.id() ? this.project.person(this.id()).name : null));
}

/** What kind of issue it is. */
@Component({ selector: 'ox-tracker-kind', template: `<i [class]="look().icon" [style.color]="look().color" role="img" [attr.aria-label]="look().name" [attr.title]="look().name"></i>`, styles: `:host { display: inline-flex; flex: none; }` })
export class KindIcon {
  readonly kind = input.required<Kind>();
  protected readonly look = computed(() => KINDS[this.kind()]);
}

@Component({ selector: 'ox-tracker-priority', template: `<i [class]="look().icon" [style.color]="look().color" role="img" [attr.aria-label]="look().name + ' priority'" [attr.title]="look().name + ' priority'"></i>`, styles: `:host { display: inline-flex; flex: none; }` })
export class PriorityIcon {
  readonly priority = input.required<Priority>();
  protected readonly look = computed(() => PRIORITIES[this.priority()]);
}

const SEVERITY = { open: 'secondary', busy: 'info', done: 'success' } as const;
/** The column it is in, coloured by what that means. */
@Component({ selector: 'ox-tracker-status', imports: [Tag], template: `<p-tag [severity]="severity()" [value]="status().name" />`, styles: `:host { display: inline-flex; min-width: 0; } p-tag { --p-tag-font-weight: 500; --p-tag-font-size: 0.8125rem; white-space: nowrap; }` })
export class StatusTag {
  private readonly project = inject(Project);
  readonly id = input.required<string>();
  protected readonly status = computed(() => this.project.status(this.id()));
  protected readonly severity = computed(() => SEVERITY[this.status().group]);
}

/** The epic of an issue, in its colour. */
@Component({
  selector: 'ox-tracker-epic',
  imports: [Tag],
  template: `@if (epic(); as epic) { <p-tag [style.background]="'color-mix(in srgb, ' + epic.color + ' 14%, transparent)'" [style.color]="'color-mix(in srgb, ' + epic.color + ' 70%, var(--p-text-color))'" [title]="epic.title"><span class="cut">{{ epic.title }}</span></p-tag> }`,
  styles: `
    :host { display: inline-flex; min-width: 0; }
    p-tag { min-width: 0; --p-tag-font-weight: 500; --p-tag-font-size: 0.8125rem; }
    .cut { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  `,
})
export class EpicTag {
  private readonly issues = inject(Issues);
  readonly id = input.required<string | null>();
  protected readonly epic = computed(() => this.issues.get(this.id()));
}

/** A label, with its colour as a dot. */
@Component({
  selector: 'ox-tracker-label',
  imports: [Tag],
  template: `@if (label(); as label) { <p-tag severity="secondary" [rounded]="true"><span class="dot" [style.background]="label.color"></span>{{ label.label }}</p-tag> }`,
  styles: `
    :host { display: inline-flex; }
    p-tag { --p-tag-font-weight: 500; --p-tag-font-size: 0.8125rem; --p-tag-padding: 0.125rem 0.5rem; white-space: nowrap; }
    .dot { width: 0.5rem; height: 0.5rem; border-radius: 50%; }
  `,
})
export class LabelTag {
  private readonly project = inject(Project);
  readonly id = input.required<string>();
  protected readonly label = computed(() => this.project.label(this.id()));
}

/** Why an issue does not move: somebody flagged it, or something else has to be finished first. */
@Component({
  selector: 'ox-tracker-stuck',
  template: `
    @if (issue().flagged) { <i class="pi pi-flag-fill" role="img" aria-label="Flagged" title="Flagged: it cannot go on"></i> }
    @if (blocker(); as other) { <i class="pi pi-ban" role="img" [attr.aria-label]="'Blocked by ' + other.key" [title]="'Blocked by ' + other.key + ': ' + other.title"></i> }
  `,
  styles: `:host { display: inline-flex; flex: none; gap: 0.375rem; color: var(--p-red-500); } :host:empty { display: none; }`,
})
export class Stuck {
  private readonly issues = inject(Issues);
  readonly issue = input.required<Issue>();
  protected readonly blocker = computed(() => (this.issues.isDone(this.issue()) ? undefined : this.issues.blocker(this.issue())));
}
