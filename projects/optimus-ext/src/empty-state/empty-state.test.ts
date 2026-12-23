import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { type EmptyStateInfo, OxEmptyState, OxEmptyStateContent, emptyStateTranslationKey, provideEmptyStateViews } from './empty-state';

function render(inputs: Record<string, unknown>) {
  TestBed.resetTestingModule();
  const fixture = TestBed.createComponent(OxEmptyState);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  return { fixture, host: fixture.nativeElement as HTMLElement };
}

describe('OxEmptyState', () => {
  it('shows each kind with its default title and text', () => {
    const { host } = render({ kind: 'no-results' });
    expect(host.classList).toContain('ox-empty-state-no-results');
    expect(host.querySelector('.ox-empty-state-title')?.textContent).toBe('No results');
    expect(host.querySelector('.ox-empty-state-body')?.textContent).toBe('Nothing matches these filters.');
    expect(host.getAttribute('role')).toBe('status');
  });

  it('announces an error as an alert and offers Try again', () => {
    const { fixture, host } = render({ kind: 'error' });
    expect(host.getAttribute('role')).toBe('alert');
    let pressed = 0;
    fixture.componentInstance.onAction.subscribe(() => pressed++);
    const button = host.querySelector('button') as HTMLButtonElement;
    expect(button.textContent).toContain('Try again');
    button.click();
    expect(pressed).toBe(1);
  });

  it('offers no action to empty and permission, unless it is given a label or hidden', () => {
    expect(render({ kind: 'empty' }).host.querySelector('button')).toBeNull();
    expect(render({ kind: 'permission' }).host.querySelector('button')).toBeNull();
    expect(render({ kind: 'empty', actionLabel: 'Add one' }).host.querySelector('button')?.textContent).toContain('Add one');
    expect(render({ kind: 'error', showActionButton: false }).host.querySelector('button')).toBeNull();
  });

  it('gives the action an icon only where the kind has one, or the one it is given', () => {
    const icon = (inputs: Record<string, unknown>) => render(inputs).host.querySelector('button .pi')?.className ?? null;
    expect(icon({ kind: 'empty', actionLabel: 'Add one' })).toBeNull();
    expect(icon({ kind: 'empty', actionLabel: 'Add one', actionIcon: 'pi pi-plus' })).toContain('pi-plus');
    expect(icon({ kind: 'error' })).toContain('pi-');
    expect(icon({ kind: 'error', actionIcon: '' })).toBeNull();
  });

  it('replaces the title and text, and shows no default text for an empty state with its own title', () => {
    const own = render({ kind: 'empty', title: 'No incidents in this range' }).host;
    expect(own.querySelector('.ox-empty-state-title')?.textContent).toBe('No incidents in this range');
    expect(own.querySelector('.ox-empty-state-body')).toBeNull();
    const text = render({ kind: 'error', text: 'The mail could not be loaded.' }).host;
    expect(text.querySelector('.ox-empty-state-body')?.textContent).toBe('The mail could not be loaded.');
    expect(render({ kind: 'error', text: '' }).host.querySelector('.ox-empty-state-body')).toBeNull();
  });

  it('is one row when compact, and the stale bar always is', () => {
    expect(render({ kind: 'empty', compact: true }).host.classList).toContain('ox-empty-state-compact');
    expect(render({ kind: 'stale' }).host.classList).toContain('ox-empty-state-stale');
  });

  it('shows a loading skeleton at once with delay 0, and none before the delay', () => {
    const now = render({ kind: 'loading', delay: 0, lines: 3 });
    expect(now.host.querySelectorAll('p-skeleton')).toHaveLength(3);
    expect(now.host.querySelector('[role="status"]')?.getAttribute('aria-busy')).toBe('true');
    expect(now.host.hasAttribute('role')).toBe(false);
    expect(render({ kind: 'loading', delay: 5000 }).host.querySelector('p-skeleton')).toBeNull();
  });

  it('shows a loading spinner or a table skeleton', () => {
    expect(render({ kind: 'loading', delay: 0, loadingShape: 'spinner' }).host.querySelector('p-progressspinner')).not.toBeNull();
    const table = render({ kind: 'loading', delay: 0, loadingShape: 'table', lines: 2, columns: 3 }).host;
    expect(table.querySelectorAll('.ox-empty-state-skeleton-row')).toHaveLength(2);
    expect(table.querySelectorAll('p-skeleton')).toHaveLength(6);
  });

  it("takes its texts from Optimus's translation", () => {
    TestBed.resetTestingModule();
    TestBed.inject(Optimus).setTranslation({ [emptyStateTranslationKey('error', 'Title')]: 'Laden mislukt' } as never);
    const fixture = TestBed.createComponent(OxEmptyState);
    fixture.componentRef.setInput('kind', 'error');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.ox-empty-state-title')?.textContent).toBe('Laden mislukt');
  });

  it('passes attributes through to an element with pt', () => {
    expect(render({ kind: 'empty', pt: { title: { 'data-test': 't' } } }).host.querySelector('.ox-empty-state-title')?.getAttribute('data-test')).toBe('t');
  });
});

@Component({ template: `<b class="mine">{{ state().title }}</b><button type="button" (click)="state().act()">{{ state().actionLabel }}</button>` })
class MyError {
  readonly state = input.required<EmptyStateInfo>();
}

@Component({
  imports: [OxEmptyState, OxEmptyStateContent],
  template: `
    <ox-empty-state kind="error" text="Why" (onAction)="pressed = pressed + 1">
      <ng-template oxEmptyStateContent let-state><i class="own">{{ state.title }}: {{ state.text }}</i><button type="button" (click)="state.act()">{{ state.actionLabel }}</button></ng-template>
    </ox-empty-state>
  `,
})
class OwnContent {
  pressed = 0;
}

describe('OxEmptyState, drawn by the app', () => {
  it('draws a template with the resolved texts and still announces and emits', () => {
    const fixture = TestBed.createComponent(OwnContent);
    fixture.detectChanges();
    const host = fixture.nativeElement.querySelector('ox-empty-state') as HTMLElement;
    expect(host.querySelector('.own')?.textContent).toBe('Could not load this: Why');
    expect(host.querySelector('.ox-empty-state-icon')).toBeNull();
    expect(host.className).toBe('ox-empty-state-custom');
    expect(host.getAttribute('role')).toBe('alert');
    host.querySelector('button')?.click();
    expect(fixture.componentInstance.pressed).toBe(1);
  });

  it('draws the provided component for its kind only, and `view` for one use', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideEmptyStateViews({ error: MyError })] });
    const fixture = TestBed.createComponent(OxEmptyState);
    const host = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('kind', 'error');
    fixture.detectChanges();
    expect(host.querySelector('.mine')?.textContent).toBe('Could not load this');
    let pressed = 0;
    fixture.componentInstance.onAction.subscribe(() => pressed++);
    host.querySelector('button')?.click();
    expect(pressed).toBe(1);

    fixture.componentRef.setInput('kind', 'empty');
    fixture.detectChanges();
    expect(host.querySelector('.mine')).toBeNull();
    expect(host.querySelector('.ox-empty-state-title')).not.toBeNull();

    fixture.componentRef.setInput('view', MyError);
    fixture.detectChanges();
    expect(host.querySelector('.mine')?.textContent).toBe('Nothing here yet');
  });
});
