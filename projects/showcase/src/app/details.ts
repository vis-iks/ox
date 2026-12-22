import { Component, computed, input } from '@angular/core';
import type { ComponentDoc, EntryPoint } from './data/docs';
import { Rich } from './rich';

/** Inputs every Optimus component has; naming them once is enough. */
const SHARED = ['dt', 'pt', 'ptOptions', 'unstyled'];

interface Row {
  readonly name: string;
  readonly mark?: string;
  readonly type?: string;
  readonly text?: string;
  readonly start?: string;
}

/** The API of an entry point: what goes in, what comes out, and what can be drawn differently. */
@Component({
  selector: 'sc-details',
  imports: [Rich],
  template: `
    @for (part of parts(); track part.title) {
      <section>
        @if (part.title) { <h3>{{ part.title }} @if (part.selector) { <code class="nx-code">{{ part.selector }}</code> }</h3> }
        @for (group of part.groups; track group.title) {
          <h4>{{ group.title }}</h4>
          <dl>
            @for (row of group.rows; track row.name) {
              <div>
                <dt><code class="nx-code">{{ row.name }}</code>@if (row.mark) { <span>{{ row.mark }}</span> }</dt>
                <dd>
                  @if (row.text) { <p><sc-rich [text]="row.text" /></p> }
                  @if (row.type) { <code class="nx-code type">{{ row.type }}</code> }
                  @if (row.start) { <span class="start">Default <code class="nx-code">{{ row.start }}</code></span> }
                </dd>
              </div>
            }
          </dl>
        }
        @if (part.shared) { <p class="shared">It also takes <code class="nx-code">dt</code>, <code class="nx-code">pt</code>, <code class="nx-code">ptOptions</code> and <code class="nx-code">unstyled</code>, as every Optimus component does.</p> }
      </section>
    } @empty {
      <p class="shared">This component has nothing to set.</p>
    }
  `,
  styles: `
    :host { display: grid; gap: 2.5rem; color: var(--p-text-color); font-size: 0.9375rem; line-height: 1.5; }
    h3 { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.25rem 0.75rem; margin: 0; font-size: 1.0625rem; font-weight: 700; }
    h3 code { color: var(--p-text-muted-color); font-weight: 400; }
    h4 { margin: 1.25rem 0 0.25rem; color: var(--p-text-muted-color); font-size: 0.875rem; font-weight: 550; }
    dl { margin: 0; }
    dl > div { display: grid; grid-template-columns: minmax(9rem, 16rem) minmax(0, 1fr); gap: 0.25rem 1.5rem; padding: 0.75rem 0; border-top: 1px solid var(--p-content-border-color); }
    dt { font-weight: 600; overflow-wrap: anywhere; }
    dt span { margin-left: 0.5rem; color: var(--p-text-muted-color); font-size: 0.8125rem; font-weight: 400; }
    dd { margin: 0; }
    dd p { max-width: 44rem; margin: 0 0 0.25rem; }
    .type, .start { color: var(--p-text-muted-color); overflow-wrap: anywhere; }
    .start { margin-left: 1rem; font-size: 0.875rem; }
    .shared { margin: 0.75rem 0 0; color: var(--p-text-muted-color); }
    @media (max-width: 40rem) { dl > div { grid-template-columns: minmax(0, 1fr); } }
  `,
})
export class Details {
  readonly entry = input.required<EntryPoint>();

  protected readonly parts = computed(() => {
    const entry = this.entry();
    const declarations = (entry.declarations ?? []).map((part) => ({
      title: part.className,
      selector: part.selector,
      shared: part.inputs?.some((one) => SHARED.includes(one.name)) ?? false,
      groups: filled({
        Inputs: part.inputs?.filter((one) => !SHARED.includes(one.name)).map((one) => ({ name: one.name, mark: one.required ? 'required' : undefined, type: one.type, text: one.description, start: one.default })),
        Outputs: part.outputs?.map((one) => ({ name: one.name, type: one.payload, text: one.description })),
        Templates: part.templates?.map((one) => ({ name: one.name, type: one.context, text: one.description })),
      }),
    }));
    const functions = filled({ Functions: entry.functions?.map((one) => ({ name: one.name, type: one.signature, text: one.description })) });
    return [...declarations.filter((part) => part.groups.length), ...(functions.length ? [{ title: declarations.length ? 'Without the component' : '', selector: '', shared: false, groups: functions }] : [])];
  });
}

const filled = (groups: Record<string, readonly Row[] | undefined>): readonly { title: string; rows: readonly Row[] }[] =>
  Object.entries(groups).flatMap(([title, rows]) => (rows?.length ? [{ title, rows }] : []));

/** The design tokens with their defaults; a colour is drawn as well. */
@Component({
  selector: 'sc-tokens',
  template: `
    <p>Set these under <code class="nx-code">components</code> in your preset, or as CSS variables on any element.</p>
    <ul>
      @for (token of tokens(); track token.name) {
        <li>
          <code class="nx-code">{{ token.variable }}</code>
          <span>@if (isColor(token.name)) { <i [style.background]="css(token.default)"></i> }<code class="nx-code">{{ token.default }}</code></span>
        </li>
      }
    </ul>
  `,
  styles: `
    :host { display: block; color: var(--p-text-color); font-size: 0.9375rem; line-height: 1.5; }
    p { margin: 0 0 1rem; color: var(--p-text-muted-color); }
    ul { margin: 0; padding: 0; list-style: none; }
    li { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.25rem 1.5rem; padding: 0.5rem 0; border-top: 1px solid var(--p-content-border-color); }
    span { display: inline-flex; align-items: center; gap: 0.5rem; color: var(--p-text-muted-color); overflow-wrap: anywhere; }
    i { flex: none; width: 1rem; height: 1rem; border: 1px solid var(--p-content-border-color); border-radius: 0.25rem; }
  `,
})
export class Tokens {
  readonly tokens = input.required<NonNullable<ComponentDoc['tokens']>>();
  /** `{content.border.color}` is the preset's way to write `var(--p-content-border-color)`. */
  protected readonly css = (value: string): string => value.replace(/\{([^}]+)\}/g, (_, path: string) => `var(--p-${path.replaceAll('.', '-')})`);
  protected readonly isColor = (name: string): boolean => /(color|background)$/.test(name);
}
