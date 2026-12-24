import { Component, Directive, computed, inject, input } from '@angular/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Tag } from '@openng/optimus-ui/tag';
import { OxNameColor } from 'optimus-ext/name-color';
import type { Place, RunCause, RunStatus, Topic } from './model';
import { Repo } from './repo';
import { fullDate, since } from './text-tools';
import { Topics } from './topics';

/** Where a page would be in the address bar. */
export function addressOf({ tab, view, topic, ref, path, sha, lines, run, job, section }: Place): string {
  const parts = tab === 'code' ? [view ?? (path ? 'files' : ''), sha ?? ref ?? (path ? 'main' : ''), path] : [tab, topic ?? run, view, job, section];
  return `/${parts.filter(Boolean).join('/')}${lines ? `#L${lines[0]}${lines[1] === lines[0] ? '' : `-L${lines[1]}`}` : ''}`;
}
export const linkTo = (repo: Repo, place: Place): string => `https://code.example.org/${repo.owner}/${repo.name()}${addressOf(place)}`;

/** A link to another page of the repository. With a router this is your `routerLink`. */
@Directive({ selector: 'a[oxGo]', host: { '[attr.href]': "'#' + address()", '(click)': 'go($event)' } })
export class Go {
  private readonly repo = inject(Repo);
  readonly oxGo = input.required<Place>();
  protected readonly address = computed(() => addressOf(this.oxGo()));

  protected go(event: MouseEvent): void {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    this.repo.go(this.oxGo());
  }
}

/** A moment as `3 hours ago`, with the whole date on hover. */
@Component({ selector: 'ox-code-host-ago', template: `<time [attr.datetime]="at()" [attr.title]="full()">{{ text() }}</time>`, styles: `:host { white-space: nowrap; }` })
export class Ago {
  readonly at = input.required<string>();
  protected readonly text = computed(() => since(this.at()));
  protected readonly full = computed(() => fullDate(this.at()));
}

/** Somebody's picture. */
@Component({
  selector: 'ox-code-host-face',
  imports: [Avatar, OxNameColor],
  template: `<p-avatar shape="circle" [size]="size() === 'large' ? 'large' : 'normal'" [label]="who().name.charAt(0)" [oxNameColor]="who().name" [attr.title]="who().name" />`,
  styles: `
    :host { display: inline-flex; flex: none; }
    :host(.small) { --p-avatar-width: 1.375rem; --p-avatar-height: 1.375rem; --p-avatar-font-size: 0.75rem; }
  `,
  host: { '[class.small]': "size() === 'small'" },
})
export class Face {
  private readonly repo = inject(Repo);
  readonly id = input.required<string>();
  readonly size = input<'small' | 'normal' | 'large'>('normal');
  protected readonly who = computed(() => this.repo.person(this.id()));
}

/** A label, with its colour as a dot. */
@Component({
  selector: 'ox-code-host-label',
  imports: [Tag],
  template: `
    @if (label(); as label) {
      <p-tag severity="secondary" [rounded]="true" [attr.title]="label.detail"><span class="dot" [style.background]="label.color"></span>{{ label.label }}</p-tag>
    }
  `,
  styles: `
    :host { display: inline-flex; }
    p-tag { --p-tag-font-weight: 500; --p-tag-font-size: 0.8125rem; --p-tag-padding: 0.125rem 0.5rem; }
    .dot { width: 0.5rem; height: 0.5rem; border-radius: 50%; }
  `,
})
export class LabelTag {
  private readonly topics = inject(Topics);
  readonly id = input.required<string>();
  protected readonly label = computed(() => this.topics.label(this.id()));
}

/** How the state of an issue or pull request looks, the same in a list, a card and a title. */
export function stateOf({ state, change, reason }: Topic): { readonly icon: string; readonly text: string; readonly severity: 'success' | 'info' | 'danger' | 'secondary'; readonly color: string } {
  if (state === 'merged') return { icon: 'pi pi-check-circle', text: 'Merged', severity: 'info', color: 'var(--p-violet-500)' };
  if (state === 'closed') return change ? { icon: 'pi pi-times-circle', text: 'Closed', severity: 'danger', color: 'var(--p-red-500)' } : { icon: reason === 'not planned' ? 'pi pi-ban' : 'pi pi-check-circle', text: reason === 'not planned' ? 'Not planned' : 'Done', severity: 'secondary', color: 'var(--p-text-muted-color)' };
  if (change?.draft) return { icon: 'pi pi-file-edit', text: 'Draft', severity: 'secondary', color: 'var(--p-text-muted-color)' };
  return { icon: change ? 'pi pi-arrow-right-arrow-left' : 'pi pi-circle', text: 'Open', severity: 'success', color: 'var(--p-green-500)' };
}

/** The state as an icon with its colour. */
@Component({ selector: 'ox-code-host-state', template: `<i [class]="look().icon" [style.color]="look().color" role="img" [attr.aria-label]="look().text" [attr.title]="look().text"></i>`, styles: `:host { display: inline-flex; flex: none; }` })
export class StateIcon {
  readonly topic = input.required<Topic>();
  protected readonly look = computed(() => stateOf(this.topic()));
}

/** Why a run began. */
export const CAUSES: Readonly<Record<RunCause, string>> = { push: 'pushed by', 'pull request': 'for a pull request of', 'by hand': 'started by', schedule: 'planned by' };
const RUN: Readonly<Record<RunStatus, { readonly icon: string; readonly text: string; readonly color: string }>> = {
  passed: { icon: 'pi pi-check-circle', text: 'Passed', color: 'var(--p-green-500)' },
  failed: { icon: 'pi pi-times-circle', text: 'Failed', color: 'var(--p-red-500)' },
  running: { icon: 'pi pi-spinner pi-spin', text: 'Running', color: 'var(--p-sky-500)' },
  queued: { icon: 'pi pi-clock', text: 'Waiting', color: 'var(--p-text-muted-color)' },
  skipped: { icon: 'pi pi-ban', text: 'Cancelled', color: 'var(--p-text-muted-color)' },
};
export const runLook = (status: RunStatus) => RUN[status];

/** How a run, a job or a step is doing. */
@Component({ selector: 'ox-code-host-run-icon', template: `<i [class]="look().icon" [style.color]="look().color" role="img" [attr.aria-label]="look().text" [attr.title]="look().text"></i>`, styles: `:host { display: inline-flex; flex: none; }` })
export class RunIcon {
  readonly status = input.required<RunStatus>();
  protected readonly look = computed(() => runLook(this.status()));
}
