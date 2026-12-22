import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OxInspectorSection, OxInspectorSectionHeading } from './inspector-section';

@Component({
  imports: [OxInspectorSection, OxInspectorSectionHeading],
  template: `
    <ox-inspector-section [heading]="'Details'" [count]="2" [(collapsed)]="collapsed"><p class="body">{{ 'Owner' }}</p></ox-inspector-section>
    <ox-inspector-section [heading]="'History'">
      <ng-template oxInspectorSectionHeading let-view><b class="own">{{ view.heading }} {{ view.open }}</b></ng-template>
      <p>{{ 'Nothing' }}</p>
    </ox-inspector-section>
  `,
})
class Host {
  readonly collapsed = signal(false);
}

describe('OxInspectorSection', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<Host>>;
  let host: HTMLElement;

  beforeEach(() => {
    TestBed.resetTestingModule();
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
  });

  it('has a heading button that folds the body and says so', () => {
    const button = host.querySelector<HTMLButtonElement>('button') as HTMLButtonElement;
    const body = host.querySelector<HTMLElement>('.ox-inspector-section-body') as HTMLElement;
    expect(button.textContent).toContain('Details');
    expect(host.querySelector('.ox-inspector-section-count')?.textContent).toBe('2');
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(button.getAttribute('aria-controls')).toBe(body.id);
    button.click();
    fixture.detectChanges();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(body.hidden).toBe(true);
    expect(fixture.componentInstance.collapsed()).toBe(true);
    fixture.componentInstance.collapsed.set(false);
    fixture.detectChanges();
    expect(body.hidden).toBe(false);
  });

  it('draws the heading you give it inside the same button', () => {
    const own = host.querySelector('.own') as HTMLElement;
    expect(own.textContent).toBe('History true');
    expect(own.closest('button')?.getAttribute('aria-expanded')).toBe('true');
    own.click();
    fixture.detectChanges();
    expect(own.textContent).toBe('History false');
  });
});
