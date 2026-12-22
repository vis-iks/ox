import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@openng/optimus-ui-themes/aura';
import { Toolbar } from '@openng/optimus-ui/toolbar';
import { OxFloatingToolbar, type ToolbarFloatingPosition } from './floating-toolbar';

@Component({
  imports: [Toolbar, OxFloatingToolbar],
  template: `
    <div class="stage" style="position: relative; width: 400px; height: 200px">
      <p-toolbar oxFloating [oxFloatingPosition]="position()" ariaLabelledBy="t"><button [attr.aria-label]="label"></button></p-toolbar>
    </div>
  `,
})
class Host {
  readonly label = 'zoom';
  readonly position = signal<ToolbarFloatingPosition>('bottom');
}

function render(position: ToolbarFloatingPosition = 'bottom') {
  TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
  const fixture = TestBed.createComponent(Host);
  fixture.componentInstance.position.set(position);
  fixture.detectChanges();
  const stage = fixture.nativeElement.querySelector('.stage') as HTMLElement;
  const toolbar = fixture.nativeElement.querySelector('p-toolbar') as HTMLElement;
  document.body.append(fixture.nativeElement);
  return { fixture, stage, toolbar };
}

describe('p-toolbar[oxFloating]', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('keeps the toolbar as it is and adds its floating classes', () => {
    const { toolbar } = render('top-end');
    expect(toolbar.classList.contains('p-toolbar')).toBe(true);
    expect(toolbar.getAttribute('role')).toBe('toolbar');
    expect(toolbar.classList.contains('ox-floating-toolbar')).toBe(true);
    expect(toolbar.classList.contains('ox-floating-toolbar-top-end')).toBe(true);
  });

  it('floats inside the nearest positioned ancestor, by the position', () => {
    const { stage, toolbar } = render('bottom-start');
    const s = stage.getBoundingClientRect();
    const t = toolbar.getBoundingClientRect();
    expect(getComputedStyle(toolbar).position).toBe('absolute');
    expect(Math.round(t.left - s.left)).toBe(8);
    expect(Math.round(s.bottom - t.bottom)).toBe(8);
  });

  it('centres on the edge for top and bottom, and follows a change of position', () => {
    const { fixture, stage, toolbar } = render('top');
    const centre = () => {
      const s = stage.getBoundingClientRect();
      const t = toolbar.getBoundingClientRect();
      return Math.abs(Math.round(t.left + t.width / 2 - (s.left + s.width / 2)));
    };
    expect(centre()).toBe(0);
    expect(Math.round(toolbar.getBoundingClientRect().top - stage.getBoundingClientRect().top)).toBe(8);
    fixture.componentInstance.position.set('bottom');
    fixture.detectChanges();
    expect(toolbar.classList.contains('ox-floating-toolbar-top')).toBe(false);
    expect(centre()).toBe(0);
  });

  it('leaves placing to the page with none', () => {
    const { toolbar } = render('none');
    expect(getComputedStyle(toolbar).position).not.toBe('absolute');
  });

  it('is raised with a shadow', () => {
    const { toolbar } = render();
    expect(getComputedStyle(toolbar).boxShadow).not.toBe('none');
  });
});
