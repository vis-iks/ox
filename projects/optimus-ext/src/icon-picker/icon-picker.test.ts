import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { OxIconPicker, OxIconPickerIcon } from './icon-picker';
import { ICON_PICKER_COLUMNS, type IconSet, browseIcons, iconGridTarget, iconPickerValue, parseIconPickerValue, searchIcons } from './icon-picker-model';

const NAMES = ['car', 'car_wash', 'local_car_wash', 'carpenter', 'mail', 'envelope', 'star', 'sword', 'home'];
for (let i = 0; i < 200; i++) NAMES.push(`zz_${String(i).padStart(3, '0')}`);

describe('icon picker model', () => {
  it('ranks an exact name, then a prefix, then the rest, and needs every word', () => {
    expect(searchIcons(NAMES, 'car').slice(0, 4)).toEqual(['car', 'car_wash', 'carpenter', 'local_car_wash']);
    expect(searchIcons(NAMES, 'car wash')).toEqual(['car_wash', 'local_car_wash']);
    expect(searchIcons(NAMES, '  ')).toEqual([]);
  });

  it('finds a keyword last', () => {
    const keywords = new Map([['envelope', ['mail', 'letter']]]);
    expect(searchIcons(NAMES, 'mail', keywords)).toEqual(['mail', 'envelope']);
    expect(searchIcons(NAMES, 'mail')).toEqual(['mail']);
  });

  it('browses suggestions first, then the rest', () => {
    expect(browseIcons(['star', 'car'], ['car', 'home', 'star'])).toEqual(['star', 'car', 'home']);
    expect(browseIcons(['star'], null)).toEqual(['star']);
  });

  it('gives a value to the set with the longest prefix it starts with', () => {
    const material: IconSet = { id: 'm', label: 'M', loadNames: () => Promise.resolve([]) };
    const game: IconSet = { id: 'g', label: 'G', prefix: 'game:', loadNames: () => Promise.resolve([]) };
    expect(parseIconPickerValue([material, game], 'game:sword')).toMatchObject({ set: game, name: 'sword' });
    expect(parseIconPickerValue([material, game], 'star')).toMatchObject({ set: material, name: 'star' });
    expect(parseIconPickerValue([game], 'star')).toBeNull();
    expect(parseIconPickerValue([material], '')).toBeNull();
    expect(iconPickerValue(game, 'sword')).toBe('game:sword');
  });

  it('moves a tile or a row and stops at the ends', () => {
    expect(['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'x'].map((key) => iconGridTarget(10, key, 100))).toEqual([11, 9, 10 + ICON_PICKER_COLUMNS, 10 - ICON_PICKER_COLUMNS, null]);
    expect([iconGridTarget(0, 'ArrowLeft', 100), iconGridTarget(98, 'ArrowDown', 100), iconGridTarget(0, 'ArrowDown', 0)]).toEqual([0, 99, null]);
  });

  it('keeps the column between the suggestions and the rest', () => {
    // Ten suggestions, a row of eight and two, then the rest.
    const go = (index: number, key: string) => iconGridTarget(index, key, 30, 10);
    expect([go(1, 'ArrowDown'), go(9, 'ArrowDown'), go(5, 'ArrowDown')]).toEqual([9, 11, 9]);
    expect([go(11, 'ArrowUp'), go(15, 'ArrowUp'), go(18, 'ArrowUp'), go(9, 'ArrowUp')]).toEqual([9, 9, 10, 1]);
  });
});

const MATERIAL: IconSet = { id: 'material', label: 'Material', suggestions: ['star', 'home'], loadNames: () => Promise.resolve(NAMES) };
const GAME: IconSet = { id: 'game', label: 'Game', prefix: 'game:', loadNames: () => Promise.resolve(['sword', 'shield']) };

@Component({
  imports: [OxIconPicker, OxIconPickerIcon, FormsModule],
  template: `
    <ox-icon-picker [sets]="sets()" [(ngModel)]="value" [compact]="compact()" placeholder="home" inputId="pick" (onChange)="events.push($event.value)">
      <ng-template oxIconPickerIcon let-name let-size="size"><b class="drawn" [attr.data-size]="size">{{ name }}</b></ng-template>
    </ox-icon-picker>
  `,
})
class Host {
  readonly sets = signal<readonly IconSet[]>([MATERIAL]);
  readonly compact = signal(false);
  value: string | null = 'star';
  readonly events: (string | null)[] = [];
}

@Component({ imports: [OxIconPicker, ReactiveFormsModule], template: `<ox-icon-picker [sets]="sets" [formControl]="control" />` })
class FormHost {
  readonly sets = [MATERIAL];
  readonly control = new FormControl<string | null>(null);
}

describe('OxIconPicker', () => {
  const setup = async (configure?: (host: Host) => void) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(Host);
    configure?.(fixture.componentInstance);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const trigger = () => root.querySelector<HTMLButtonElement>('.ox-icon-picker-trigger')!;
    const open = async () => {
      trigger().click();
      fixture.detectChanges();
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve, 20));
      fixture.detectChanges();
    };
    const panel = () => document.body.querySelector<HTMLElement>('.ox-icon-picker-panel')!;
    const tiles = () => [...panel().querySelectorAll<HTMLElement>('[role="option"]')];
    const search = () => panel().querySelector<HTMLInputElement>('input')!;
    const type = async (text: string) => {
      search().value = text;
      search().dispatchEvent(new Event('input'));
      fixture.detectChanges();
      await fixture.whenStable();
    };
    const key = async (name: string) => {
      search().dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
      fixture.detectChanges();
      await fixture.whenStable();
    };
    return { fixture, host: fixture.componentInstance, root, trigger, open, panel, tiles, search, type, key };
  };

  afterEach(() => document.body.querySelectorAll('.p-popover').forEach((element) => element.remove()));

  it('shows the icon through the slot, its name, and a named button', async () => {
    const { root, trigger } = await setup();
    expect(trigger().getAttribute('aria-label')).toBe('Change');
    expect(trigger().id).toBe('pick');
    expect(root.querySelector('.ox-icon-picker-name')!.textContent).toBe('star');
    expect(root.querySelector('.ox-icon-picker-preview .drawn')!.textContent).toBe('star');
    expect(root.querySelector('ox-icon-picker')!.hasAttribute('id')).toBe(false);
  });

  it('shows the faded placeholder icon and "Choose icon" while empty', async () => {
    const { root, trigger } = await setup((host) => (host.value = null));
    expect(trigger().getAttribute('aria-label')).toBe('Choose icon');
    expect(root.querySelector('.ox-icon-picker-name')!.textContent).toBe('Choose icon');
    expect(root.querySelector('.ox-icon-picker-preview-placeholder .drawn')!.textContent).toBe('home');
  });

  it('opens on the suggestions first, then all names, a page at a time, with the search focused', async () => {
    const { open, tiles, search, panel } = await setup();
    await open();
    expect(tiles().slice(0, 2).map((tile) => tile.getAttribute('aria-label'))).toEqual(['star', 'home']);
    expect(tiles()).toHaveLength(96);
    expect(tiles()[0].getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(search());
    expect(panel().querySelector('.ox-icon-picker-hint')!.textContent).toBe('209 icons');
    expect([...panel().querySelectorAll('.ox-icon-picker-group-label')].map((label) => label.textContent)).toEqual(['Suggested', 'All icons']);
  });

  it('draws the next page when the grid is scrolled to its end', async () => {
    const { fixture, open, panel, tiles } = await setup();
    await open();
    const grid = panel().querySelector<HTMLElement>('.ox-icon-picker-scroll')!;
    grid.scrollTop = grid.scrollHeight;
    grid.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    expect(tiles()).toHaveLength(192);
  });

  it('searches, says how many match, and says when nothing does', async () => {
    const { panel, open, tiles, type } = await setup();
    await open();
    await type('car wash');
    expect(tiles().map((tile) => tile.getAttribute('aria-label'))).toEqual(['car_wash', 'local_car_wash']);
    expect(panel().querySelector('.ox-icon-picker-hint')!.textContent).toBe('Matching icons: 2');
    await type('qqq');
    expect(tiles()).toHaveLength(0);
    expect(panel().querySelector('.ox-icon-picker-hint')!.textContent).toBe('No icon matches “qqq”.');
  });

  it('walks the grid by arrow keys, picks with Enter, and closes with focus back on the field', async () => {
    const { fixture, host, open, key, tiles, trigger, search } = await setup();
    await open();
    await key('ArrowRight');
    expect(search().getAttribute('aria-activedescendant')).toBe(tiles()[1].id);
    await key('Enter');
    await new Promise((resolve) => setTimeout(resolve, 400));
    fixture.detectChanges();
    expect(host.value).toBe('home');
    expect(host.events).toEqual(['home']);
    expect(document.activeElement).toBe(trigger());
  });

  it('removes the icon with the cross, and in a compact field from the popup', async () => {
    const { fixture, host, root, open, panel } = await setup();
    root.querySelector<HTMLElement>('.ox-icon-picker-clear')!.click();
    fixture.detectChanges();
    expect(host.value).toBeNull();
    host.value = 'star';
    host.compact.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(root.querySelector('.ox-icon-picker-clear')).toBeNull();
    expect(root.querySelector('.ox-icon-picker-name')).toBeNull();
    await open();
    panel().querySelector<HTMLElement>('.ox-icon-picker-remove')!.click();
    fixture.detectChanges();
    expect(host.value).toBeNull();
  });

  it('offers a switch for two sets and stores the other set with its prefix', async () => {
    const { fixture, host, open, panel, tiles } = await setup((h) => h.sets.set([MATERIAL, GAME]));
    await open();
    expect(panel().querySelector('.ox-icon-picker-sets')).not.toBeNull();
    const second = panel().querySelectorAll<HTMLElement>('.p-togglebutton')[1];
    second.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(tiles().map((tile) => tile.getAttribute('aria-label'))).toEqual(['sword', 'shield']);
    tiles()[0].click();
    fixture.detectChanges();
    expect(host.value).toBe('game:sword');
  });

  it('is a reactive form control that disables with it', async () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(FormHost);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    fixture.componentInstance.control.setValue('star');
    await fixture.whenStable();
    expect(root.querySelector('.ox-icon-picker-name')!.textContent).toBe('star');
    fixture.componentInstance.control.disable();
    await fixture.whenStable();
    expect(root.querySelector<HTMLButtonElement>('.ox-icon-picker-trigger')!.disabled).toBe(true);
  });
});
