import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxAvatarStack } from 'optimus-ext/avatar-stack';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { LOOK } from './look';
import { ME, type Topic, type Verdict } from './model';
import { Face, Go, StateIcon } from './parts';
import { Pickers } from './pickers';
import { Pulls } from './pulls';
import { Repo } from './repo';
import { Topics } from './topics';

const VERDICTS: Readonly<Record<Verdict, { readonly icon: string; readonly text: string }>> = {
  waiting: { icon: 'pi pi-clock muted', text: 'Has not reviewed it yet' },
  approved: { icon: 'pi pi-check-circle good', text: 'Approved' },
  changes: { icon: 'pi pi-exclamation-circle warn', text: 'Asked for changes' },
  comment: { icon: 'pi pi-comment muted', text: 'Left a comment' },
};

/** Beside the talk: who reviews it, who does it, what it belongs to, and whether you hear about it. */
@Component({
  selector: 'ox-code-host-side',
  imports: [Button, Face, Go, OxAvatarStack, OxItemPicker, Pickers, StateIcon],
  template: `
    @let own = topic();
    @if (own.change; as change) {
      <section>
        <div class="line"><h3 class="grow">Reviewers</h3>@if (own.state === 'open') { <ox-item-picker label="Change reviewers" iconOnly multiple [items]="reviewers()" [selected]="asked()" (selectedChange)="pulls.ask(own.number, $event)" /> }</div>
        @for (id of asked(); track id) {
          @let verdict = verdicts[change.reviewers[id]];
          <div class="line small">
            <ox-code-host-face size="small" [id]="id" /><span class="grow cut">{{ repo.person(id).name }}</span>
            @if (own.state === 'open' && change.reviewers[id] !== 'waiting' && id !== me) { <p-button class="again" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-refresh" [ariaLabel]="'Ask ' + repo.person(id).name + ' again'" title="Ask again" (onClick)="pulls.again(own.number, id)" /> }
            <i [class]="verdict.icon" role="img" [attr.aria-label]="verdict.text" [attr.title]="verdict.text"></i>
          </div>
        } @empty { <span class="muted small">Nobody yet</span> }
      </section>
    }
    <ox-code-host-pickers [assignees]="own.assignees" (assigneesChange)="topics.assign(own.number, $event)" [labels]="own.labels" (labelsChange)="topics.tag(own.number, $event)" [milestone]="own.milestone ?? null" (milestoneChange)="topics.plan(own.number, $event)" />
    <section>
      <div class="line"><h3 class="grow">{{ own.change ? 'Linked issues' : 'Linked pull requests' }}</h3><ox-item-picker label="Link" iconOnly multiple [items]="others()" [selected]="links()" (selectedChange)="link($event)" /></div>
      @for (other of topics.linked(own); track other.number) { <div class="line small linked"><ox-code-host-state [topic]="other" /><a class="link grow" [oxGo]="{ tab: other.change ? 'pulls' : 'issues', topic: other.number }">{{ other.title }}&ngsp;<span class="muted">#{{ other.number }}</span></a></div> }
      @empty { <span class="muted small">None yet</span> }
    </section>
    <section>
      <h3>Notifications</h3>
      <p-button size="small" severity="secondary" [outlined]="true" [icon]="own.followed ? 'pi pi-bell-slash' : 'pi pi-bell'" [label]="own.followed ? 'Unsubscribe' : 'Subscribe'" (onClick)="topics.patch(own.number, { followed: !own.followed })" />
      <span class="muted small">{{ own.followed ? 'You hear about every answer.' : 'You only hear about it when someone names you.' }}</span>
    </section>
    <section>
      <h3>In this talk</h3>
      <ox-avatar-stack [people]="people()" [max]="8" />
    </section>
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; }
      section { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.5rem; justify-items: start; padding-block: 0.75rem 1rem; border-bottom: 1px solid var(--p-content-border-color); }
      section > .line { width: 100%; }
      section:last-child { border-bottom: 0; }
      section:first-child { padding-top: 0; }
      ox-code-host-pickers:not(:first-child) { padding-top: 0.75rem; }
      h3 { color: var(--p-text-muted-color); font-size: 0.875rem; }
      .linked { align-items: baseline; }
      .again { margin-block: -0.375rem; }
    `,
  ],
})
export class TopicSide {
  protected readonly repo = inject(Repo);
  protected readonly topics = inject(Topics);
  protected readonly pulls = inject(Pulls);
  readonly topic = input.required<Topic>();
  protected readonly me = ME;
  protected readonly verdicts = VERDICTS;
  protected readonly asked = computed(() => Object.keys(this.topic().change?.reviewers ?? {}));
  protected readonly reviewers = computed(() => this.repo.people.filter(({ id }) => id !== this.topic().author).map(({ id, name, role }) => ({ id, label: name, detail: role })));
  protected readonly links = computed(() => (this.topic().links ?? []).map(String));
  protected readonly others = computed(() => (this.topic().change ? this.topics.issues() : this.topics.pulls()).map(({ number, title }) => ({ id: String(number), label: title, detail: `#${number}` })));
  protected readonly people = computed(() => [...new Set([this.topic().author, ...this.topic().entries.map(({ author }) => author)])].map((id) => this.repo.person(id)));
  protected link(ids: readonly string[]): void {
    this.topics.link(this.topic().number, ids.map(Number));
  }
}
