import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { OxFilmstrip, OxFilmstripThumb, type FilmstripItem } from './filmstrip';
import { filmstripScrollTarget, filmstripTarget } from './filmstrip-model';

describe('filmstrip model', () => {
  it('walks by key and stays inside the list', () => {
    expect(['ArrowRight', 'ArrowLeft', 'Home', 'End', 'x'].map((key) => filmstripTarget(key, 2, 5))).toEqual([3, 1, 0, 4, null]);
    expect(filmstripTarget('ArrowLeft', 0, 5)).toBe(0);
    expect(filmstripTarget('ArrowRight', 4, 5)).toBe(4);
    expect(filmstripTarget('End', 0, 0)).toBeNull();
  });

  it('scrolls only as far as the frame needs', () => {
    expect(filmstripScrollTarget(100, 50, 0, 300)).toBeNull();
    expect(filmstripScrollTarget(50, 50, 100, 300)).toBe(50);
    expect(filmstripScrollTarget(350, 50, 100, 300)).toBeNull();
    expect(filmstripScrollTarget(400, 50, 100, 300)).toBe(150);
  });
});

const ITEMS: readonly FilmstripItem[] = [
  { id: 'a', label: 'Harbour', src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', caption: '09:00' },
  { id: 'b', label: 'Dock' },
  { id: 'c', label: 'Gate', caption: '09:10' },
];

@Component({
  imports: [OxFilmstrip],
  template: `<ox-filmstrip [items]="items" [(currentId)]="current" (onPick)="picks.push($event.id)" />`,
})
class Host {
  readonly items = ITEMS;
  readonly current = signal<string | null>('b');
  readonly picks: string[] = [];
}

@Component({
  imports: [OxFilmstrip, OxFilmstripThumb],
  template: `
    <ox-filmstrip [items]="items" currentId="a">
      <ng-template oxFilmstripThumb let-item let-current="current"><b class="mine">{{ item.label }}|{{ current }}</b></ng-template>
    </ox-filmstrip>
  `,
})
class SlotHost {
  readonly items = ITEMS;
}

const settle = (ms = 60): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

describe('OxFilmstrip', () => {
  const setup = async () => {
    const fixture = TestBed.createComponent(Host);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    return { fixture, root, option: (id: string) => root.querySelector<HTMLElement>(`[data-id="${id}"]`)! };
  };

  it('is a listbox of options with the current one selected and one tab stop', async () => {
    const { root, option } = await setup();
    expect(root.querySelector('[role=listbox]')?.getAttribute('aria-label')).toBe('Filmstrip');
    expect(option('b').getAttribute('aria-selected')).toBe('true');
    expect(option('a').getAttribute('aria-selected')).toBe('false');
    expect(option('a').getAttribute('aria-label')).toBe('Harbour, 09:00');
    expect([...root.querySelectorAll('[role=option][tabindex="0"]')].map((el) => el.getAttribute('data-id'))).toEqual(['b']);
  });

  it('picks by click and by key, moving focus with the current one', async () => {
    const { fixture, option } = await setup();
    option('a').click();
    await fixture.whenStable();
    expect(fixture.componentInstance.current()).toBe('a');
    option('a').dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.current()).toBe('c');
    expect(document.activeElement).toBe(option('c'));
    option('c').dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }));
    expect(fixture.componentInstance.picks).toEqual(['a', 'c', 'a']);
  });

  it('steps with its buttons, which stop at the ends', async () => {
    const { fixture, root } = await setup();
    const [previous, next] = [...root.querySelectorAll<HTMLButtonElement>('button')];
    expect(previous.getAttribute('aria-label')).toBe('Previous item');
    next.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.current()).toBe('c');
    expect(next.disabled).toBe(true);
  });

  it('draws the item picture once it is near, or what a slot draws', async () => {
    const { root } = await setup();
    await settle();
    expect(root.querySelector('img')?.getAttribute('src')).toContain('data:image/gif');
    const fixture = TestBed.createComponent(SlotHost);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    await settle();
    await fixture.whenStable();
    expect([...(fixture.nativeElement as HTMLElement).querySelectorAll('.mine')].map((el) => el.textContent)).toEqual(['Harbour|true', 'Dock|false', 'Gate|false']);
  });
});
