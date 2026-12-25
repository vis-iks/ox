import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { type Level, DAY, lastPost } from './model';
import { LevelPicker } from './parts';
import { Forum } from './store';

/** Every category with what is happening in it. */
@Component({
  selector: 'ox-forum-categories',
  imports: [Button, LevelPicker, OxTimeAgo],
  template: `
    <header><h1>Categories</h1><p-button size="small" severity="secondary" [text]="true" icon="pi pi-list" label="All topics" (onClick)="forum.go({ page: 'list', view: 'latest' })" /></header>
    <ul>
      @for (row of rows(); track row.own.id) {
        <li [style.border-inline-start-color]="row.own.color">
          <div class="what">
            <button type="button" class="name" (click)="forum.go({ page: 'list', view: 'latest', category: row.own.id })">{{ row.own.name }}</button>
            <span class="muted">{{ row.own.text }}</span>
            <span class="muted small">{{ row.count }} topics, {{ row.week }} this week</span>
          </div>
          <ul class="latest">
            @for (topic of row.latest; track topic.id) {
              <li><button type="button" (click)="forum.go({ page: 'topic', id: topic.id })">{{ topic.title }}</button><ox-time-ago class="muted small" [at]="last(topic).at" format="narrow" /></li>
            }
          </ul>
          <ox-forum-level [level]="forum.levels()[row.own.id] ?? 'normal'" [change]="row.follow" />
        </li>
      }
    </ul>
  `,
  styles: `
    :host { display: grid; gap: 1rem; max-width: 72rem; margin: 0 auto; padding: 1.25rem 1.5rem 5rem; }
    header { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
    h1 { margin: 0; font-size: 1.375rem; font-weight: 600; }
    ul { display: grid; gap: 0.75rem; margin: 0; padding: 0; list-style: none; }
    :host > ul > li { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr) 8.5rem; align-items: start; gap: 1.5rem; padding: 1rem; border: 1px solid var(--p-content-border-color); border-inline-start-width: 4px; border-radius: var(--p-content-border-radius); }
    ox-forum-level { justify-self: end; }
    .what { display: grid; justify-items: start; gap: 0.25rem; }
    .muted { color: var(--p-text-muted-color); }
    .small { font-size: 0.875rem; }
    button { padding: 0; border: 0; border-radius: var(--p-border-radius-sm); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    button:hover { color: var(--p-primary-color); }
    button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .name { font-size: 1.125rem; font-weight: 600; }
    .latest { grid-template-columns: minmax(0, 1fr); gap: 0.5rem; }
    .latest li { display: flex; align-items: baseline; justify-content: space-between; gap: 1rem; }
    .latest button { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    @media (max-width: 56rem) { :host { padding: 0.75rem 0.75rem 5rem; } :host > ul > li { grid-template-columns: minmax(0, 1fr) auto; gap: 0.75rem; } .latest { grid-column: 1 / -1; grid-row: 2; } }
  `,
})
export class CategoriesPage {
  protected readonly forum = inject(Forum);
  protected readonly last = lastPost;
  protected readonly rows = computed(() =>
    this.forum.categories.map((own) => {
      const topics = this.forum.list('latest', own.id);
      return { own, count: topics.length, week: topics.filter((topic) => topic.posts[0].at > Date.now() - 7 * DAY).length, latest: topics.slice(0, 3), follow: (level: Level) => this.forum.followCategory(own.id, level) };
    }),
  );
}
