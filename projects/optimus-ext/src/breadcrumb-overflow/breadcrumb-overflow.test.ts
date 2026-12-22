import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Breadcrumb } from '@openng/optimus-ui/breadcrumb';
import { Optimus, provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@openng/optimus-ui-themes/aura';
import { BREADCRUMB_OVERFLOW_TRANSLATION_KEYS, OxBreadcrumbOverflow } from './breadcrumb-overflow';

const trail = (count: number): MenuItem[] => Array.from({ length: count }, (_, i) => ({ label: `Level ${i + 1}`, url: `/l${i + 1}` }));

@Component({
  imports: [Breadcrumb, OxBreadcrumbOverflow],
  template: `<div [style.width.px]="width()"><p-breadcrumb [oxOverflow]="items()" [oxOverflowMax]="max()" /></div>`,
})
class Host {
  readonly items = signal<MenuItem[]>(trail(6));
  readonly max = signal(4);
  readonly width = signal(800);
}

function render() {
  TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
  const fixture = TestBed.createComponent(Host);
  document.body.append(fixture.nativeElement);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const labels = () => Array.from(el.querySelectorAll('.p-breadcrumb-item')).map((li) => li.textContent?.trim());
  return { fixture, el, labels };
}

const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

describe('p-breadcrumb[oxOverflow]', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('shows a short trail whole', () => {
    const { fixture, labels } = render();
    fixture.componentInstance.items.set(trail(3));
    fixture.detectChanges();
    expect(labels()).toEqual(['Level 1', 'Level 2', 'Level 3']);
  });

  it('folds the middle of a long trail into a button, keeping the first and last levels', () => {
    const { fixture, el, labels } = render();
    expect(labels()).toEqual(['Level 1', '…', 'Level 5', 'Level 6']);
    const more = el.querySelector('.ox-breadcrumb-overflow-more a') as HTMLElement;
    expect(more.getAttribute('aria-label')).toBe('3 more levels');
    expect(more.getAttribute('aria-expanded')).toBe('false');
    const links = el.querySelectorAll('.p-breadcrumb-item-link');
    expect(links[links.length - 1].getAttribute('aria-current')).toBe('page');
    fixture.componentInstance.max.set(3);
    fixture.detectChanges();
    expect(labels()).toEqual(['Level 1', '…', 'Level 6']);
  });

  it('opens the folded levels as links', () => {
    const { fixture, el } = render();
    (el.querySelector('.ox-breadcrumb-overflow-more a') as HTMLElement).click();
    fixture.detectChanges();
    const menu = document.querySelector('.p-menu') as HTMLElement;
    expect(menu).not.toBeNull();
    expect(Array.from(menu.querySelectorAll('.p-menu-item-label')).map((n) => n.textContent?.trim())).toEqual(['Level 2', 'Level 3', 'Level 4']);
    expect((el.querySelector('.ox-breadcrumb-overflow-more a') as HTMLElement).getAttribute('aria-expanded')).toBe('true');
  });

  it('folds more levels while the trail does not fit its width', async () => {
    const { fixture, labels } = render();
    fixture.componentInstance.max.set(10);
    fixture.componentInstance.width.set(60);
    fixture.detectChanges();
    for (let i = 0; i < 8; i++) {
      await frame();
      fixture.detectChanges();
    }
    expect(labels()).toEqual(['Level 1', '…', 'Level 6']);
  });

  it('takes its texts from the translation', () => {
    const { fixture, el } = render();
    TestBed.inject(Optimus).setTranslation({ aria: { [BREADCRUMB_OVERFLOW_TRANSLATION_KEYS.more]: 'Nog {count}' } } as never);
    fixture.detectChanges();
    expect((el.querySelector('.ox-breadcrumb-overflow-more a') as HTMLElement).getAttribute('aria-label')).toBe('Nog 3');
  });
});
