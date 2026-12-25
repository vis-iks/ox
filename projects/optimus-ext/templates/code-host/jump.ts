import { Component, computed, inject, signal } from '@angular/core';
import { OxCommandPalette, type PaletteGroup } from 'optimus-ext/command-palette';
import { isTypingTarget } from 'optimus-ext/shortcuts';
import { Code } from './code';
import { Jump } from './jump-state';
import type { Place, Tab } from './model';
import { stateOf } from './parts';
import { Repo } from './repo';
import { Topics } from './topics';

const TABS: Readonly<Record<string, Tab>> = { c: 'code', i: 'issues', p: 'pulls', r: 'runs', n: 'insights', s: 'settings' };

/** The search over everything, and the keys that take you somewhere without it. */
@Component({
  selector: 'ox-code-host-jump',
  imports: [OxCommandPalette],
  template: `
    <ox-command-palette [(visible)]="jump.visible" [groups]="groups()" [placeholder]="jump.scope() === 'files' ? 'Go to a file' : 'Search or go to'" (onPick)="run($event.item.id)" />
  `,
  host: { '(document:keydown)': 'keys($event)' },
})
export class JumpPalette {
  protected readonly jump = inject(Jump);
  private readonly repo = inject(Repo);
  private readonly code = inject(Code);
  private readonly topics = inject(Topics);
  /** Set for a moment after `g`: the next letter says where to. */
  private readonly going = signal(0);

  private readonly places: Readonly<Record<string, { readonly label: string; readonly icon: string; readonly place: Place }>> = {
    code: { label: 'Code', icon: 'pi pi-code', place: { tab: 'code' } },
    issues: { label: 'Issues', icon: 'pi pi-circle', place: { tab: 'issues' } },
    pulls: { label: 'Pull requests', icon: 'pi pi-arrow-right-arrow-left', place: { tab: 'pulls' } },
    runs: { label: 'Runs', icon: 'pi pi-play-circle', place: { tab: 'runs' } },
    commits: { label: 'Commits', icon: 'pi pi-history', place: { tab: 'code', view: 'commits' } },
    branches: { label: 'Branches', icon: 'pi pi-share-alt', place: { tab: 'code', view: 'branches' } },
    releases: { label: 'Releases', icon: 'pi pi-tag', place: { tab: 'code', view: 'releases' } },
    labels: { label: 'Labels', icon: 'pi pi-tags', place: { tab: 'issues', view: 'labels' } },
    milestones: { label: 'Milestones', icon: 'pi pi-flag', place: { tab: 'issues', view: 'milestones' } },
    insights: { label: 'Insights', icon: 'pi pi-chart-bar', place: { tab: 'insights' } },
    settings: { label: 'Settings', icon: 'pi pi-cog', place: { tab: 'settings' } },
    'new-issue': { label: 'New issue', icon: 'pi pi-plus', place: { tab: 'issues', view: 'new' } },
    'new-pull': { label: 'New pull request', icon: 'pi pi-plus', place: { tab: 'pulls', view: 'new' } },
    'new-file': { label: 'New file', icon: 'pi pi-file-plus', place: { tab: 'code', view: 'edit' } },
    'new-branch': { label: 'New branch', icon: 'pi pi-plus', place: { tab: 'code', view: 'branches', section: 'new' } },
    'new-release': { label: 'New release', icon: 'pi pi-plus', place: { tab: 'code', view: 'releases', section: 'new' } },
  };

  protected readonly groups = computed<readonly PaletteGroup[]>(() => {
    if (!this.jump.visible()) return [];
    const files = [...this.code.files().keys()].map((path) => ({ id: `file:${path}`, label: path, icon: 'pi pi-file' }));
    if (this.jump.scope() === 'files') return [{ id: 'files', label: `Files on ${this.code.ref()}`, items: files }];
    const topics = (all: ReturnType<Topics['all']>) => [...all].sort((a, b) => Number(b.state === 'open') - Number(a.state === 'open')).map((topic) => ({ id: `topic:${topic.number}`, label: topic.title, detail: `#${topic.number}`, icon: stateOf(topic).icon }));
    return [
      { id: 'places', label: 'Go to', items: Object.entries(this.places).map(([id, { label, icon }]) => ({ id: `place:${id}`, label, icon })) },
      { id: 'pulls', label: 'Pull requests', items: topics(this.topics.pulls()) },
      { id: 'issues', label: 'Issues', items: topics(this.topics.issues()) },
      { id: 'files', label: 'Files', items: files },
      { id: 'branches', label: 'Branches', items: this.code.branches().map(({ name }) => ({ id: `ref:${name}`, label: name, icon: 'pi pi-share-alt' })) },
    ];
  });

  protected run(id: string): void {
    const [kind, ...rest] = id.split(':');
    const value = rest.join(':');
    if (kind === 'file') this.repo.go({ tab: 'code', ref: this.repo.place().ref, path: value });
    else if (kind === 'topic') this.topics.open(Number(value));
    else if (kind === 'ref') this.repo.go({ tab: 'code', ref: value });
    else this.repo.go(this.places[value].place);
  }

  protected keys(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'k' && !(event.target as Element).closest?.('ox-rich-text')) {
      event.preventDefault();
      return this.jump.open();
    }
    if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented || isTypingTarget(event.target) || (event.target as Element).closest?.('[role=dialog], [role=listbox], [role=menu]')) return;
    const place = this.repo.place();
    const key = event.key;
    if (Date.now() - this.going() < 1200 && key in TABS) this.repo.show(TABS[key]);
    else if (key === 'g') this.going.set(Date.now());
    else if (key === 't') this.jump.open('files');
    else if (key === 'c') this.repo.go({ tab: 'issues', view: 'new' });
    else if (key === '/') {
      const field = document.querySelector<HTMLElement>('ox-code-host-page main input[type=search]');
      if (field) field.focus();
      else this.jump.open();
    } else if (place.tab === 'code' && place.path && this.code.files().has(place.path) && place.view !== 'edit' && (key === 'b' || key === 'e')) {
      if (key === 'b') this.repo.go({ ...place, view: place.view === 'blame' ? undefined : 'blame' });
      else if (this.code.isBranch(this.code.ref())) this.repo.go({ ...place, view: 'edit' });
    } else return;
    if (key !== 'g') this.going.set(0);
    event.preventDefault();
  }
}
