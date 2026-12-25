import { Component, computed, inject } from '@angular/core';
import { MeterGroup } from '@openng/optimus-ui/metergroup';
import { Tag } from '@openng/optimus-ui/tag';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Code } from './code';
import { LANGUAGES, kindOf } from './highlight';
import { LOOK } from './look';
import { Face, Go } from './parts';
import { Repo } from './repo';

/** Beside the files: what this is, its last release, who made it and in which languages. */
@Component({
  selector: 'ox-code-host-about',
  imports: [Face, Go, MeterGroup, OxTimeAgo, Tag],
  template: `
    <section>
      <h3>About</h3>
      <p>{{ repo.about() }}</p>
      <div class="line wrap">@for (topic of repo.topics(); track topic) { <p-tag severity="secondary" [rounded]="true" [value]="topic" /> }</div>
      <ul class="facts small muted">
        @if (code.files().has('LICENSE')) { <li><i class="pi pi-verified" aria-hidden="true"></i><a class="link" [oxGo]="{ tab: 'code', path: 'LICENSE' }">MIT licence</a></li> }
        @if (code.files().has('CONTRIBUTING.md')) { <li><i class="pi pi-heart" aria-hidden="true"></i><a class="link" [oxGo]="{ tab: 'code', path: 'CONTRIBUTING.md' }">Helping out</a></li> }
        <li><i class="pi pi-star" aria-hidden="true"></i>{{ repo.stars().toLocaleString('en') }} stars</li>
        <li><i class="pi pi-eye" aria-hidden="true"></i>{{ repo.watchers() }} watching</li>
        <li><i class="pi pi-clone" aria-hidden="true"></i>{{ repo.forks() }} forks</li>
      </ul>
    </section>
    @if (code.releases()[0]; as last) {
      <section>
        <h3><a class="link" [oxGo]="{ tab: 'code', view: 'releases' }">Releases</a>&ngsp;<span class="muted small">{{ code.releases().length }}</span></h3>
        <a class="link line" [oxGo]="{ tab: 'code', view: 'releases' }"><i class="pi pi-tag good" aria-hidden="true"></i><span class="strong">{{ last.tag }}</span><ox-time-ago class="muted small" [at]="last.at" /></a>
      </section>
    }
    <section>
      <h3><a class="link" [oxGo]="{ tab: 'insights' }">People</a>&ngsp;<span class="muted small">{{ people().length }}</span></h3>
      <div class="line wrap">@for (person of people(); track person) { <a [oxGo]="{ tab: 'code', view: 'commits', section: person }" [attr.aria-label]="'Commits of ' + repo.person(person).name"><ox-code-host-face [id]="person" /></a> }</div>
    </section>
    <section>
      <h3>Languages</h3>
      <p-metergroup [value]="languages()" />
    </section>
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; align-content: start; gap: 1.5rem; }
      section { display: grid; gap: 0.75rem; justify-items: start; }
      section + section { padding-top: 1.5rem; border-top: 1px solid var(--p-content-border-color); }
      p { line-height: 1.6; }
      p-metergroup { width: 100%; }
      .facts { display: grid; gap: 0.5rem; }
      .facts li { display: flex; align-items: center; gap: 0.625rem; }
      a { border-radius: 1rem; }
    `,
  ],
})
export class About {
  protected readonly repo = inject(Repo);
  protected readonly code = inject(Code);
  protected readonly people = computed(() => {
    const commits = this.code.commits(this.code.main());
    const many = (id: string) => commits.filter(({ author }) => author === id).length;
    return [...new Set(commits.map(({ author }) => author))].sort((a, b) => many(b) - many(a));
  });
  protected readonly languages = computed(() => {
    const sizes = new Map<string, number>();
    for (const [path, text] of this.code.files()) if (kindOf(path) in LANGUAGES && path !== 'README.md') sizes.set(kindOf(path), (sizes.get(kindOf(path)) ?? 0) + text.length);
    const total = [...sizes.values()].reduce((sum, size) => sum + size, 0);
    return [...sizes].sort(([, a], [, b]) => b - a).map(([kind, size]) => ({ label: LANGUAGES[kind].name, color: LANGUAGES[kind].color, value: Math.max(1, Math.round((size / total) * 100)) }));
  });
}
