import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxPropertyList, OxPropertyValue, PROPERTY_LIST_TRANSLATION_KEYS, type PropertySection } from './property-list';

const SECTIONS: PropertySection[] = [
  {
    heading: 'Contact',
    items: [
      { label: 'Email', value: 'a@b.c', copyable: true },
      { label: 'Id', value: 'abc-123', kind: 'mono' },
      { label: 'Site', value: 'example.org', href: 'https://example.org' },
      { label: 'Owner', value: 'Ada', href: '/people/1' },
      { label: 'Phone', value: '' },
      { label: 'Tags', chips: [{ label: 'a' }, { label: 'b' }, { label: 'c' }, { label: 'd' }, { label: 'e' }] },
      { label: 'Notes', value: 'hidden at first', more: true },
    ],
  },
];

@Component({
  imports: [OxPropertyList, OxPropertyValue],
  template: `
    <ox-property-list [sections]="sections" (onLinkClick)="clicked = $event.item.label" (onCopy)="copies.push($event.text)">
      <ng-template oxPropertyValue="custom"><b class="mine" [title]="'mine'"></b></ng-template>
    </ox-property-list>
  `,
})
class Host {
  sections: PropertySection[] = [...SECTIONS, { items: [{ id: 'custom', label: 'Custom' }] }];
  clicked = '';
  copies: string[] = [];
}

function render(): { host: HTMLElement; fixture: ReturnType<typeof TestBed.createComponent<Host>> } {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  return { host: fixture.nativeElement as HTMLElement, fixture };
}

describe('OxPropertyList', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('is a description list with a heading, label and value per row', () => {
    const { host } = render();
    expect(host.querySelector('[role="heading"]')?.textContent).toContain('Contact');
    expect(host.querySelectorAll('dt').length).toBe(7);
    expect(host.querySelector('dd')?.textContent).toContain('a@b.c');
  });

  it('shows a dash with a spoken name for an empty value, and a +N chip past maxChips', () => {
    const { host } = render();
    const empty = host.querySelector('.ox-property-list-empty');
    expect(empty?.getAttribute('aria-label')).toBe('No value');
    expect(host.querySelectorAll('.ox-property-list-chip').length).toBe(4);
    expect(host.textContent).toContain('+2');
  });

  it('opens external links in a new tab and raises onLinkClick for the others', () => {
    const { host, fixture } = render();
    const links = [...host.querySelectorAll<HTMLAnchorElement>('a')];
    expect(links[0].target).toBe('_blank');
    expect(links[0].rel).toContain('noopener');
    links[1].addEventListener('click', (event) => event.preventDefault());
    links[1].click();
    expect(fixture.componentInstance.clicked).toBe('Owner');
  });

  it('folds rows marked more behind a toggle', () => {
    const { host, fixture } = render();
    expect(host.textContent).not.toContain('hidden at first');
    const toggle = host.querySelector<HTMLButtonElement>('.ox-property-list-more')!;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    toggle.click();
    fixture.detectChanges();
    expect(host.textContent).toContain('hidden at first');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
  });

  it('copies a value and says so, offering Copy by default for mono', async () => {
    const { host, fixture } = render();
    const writes: string[] = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (text: string) => (writes.push(text), Promise.resolve()) } });
    const buttons = host.querySelectorAll<HTMLButtonElement>('.ox-property-list-copy button');
    expect(buttons.length).toBe(2);
    expect(buttons[0].getAttribute('aria-label')).toBe('Copy Email');
    buttons[1].click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(writes).toEqual(['abc-123']);
    expect(fixture.componentInstance.copies).toEqual(['abc-123']);
    expect(host.querySelector('[role="status"]')?.textContent).toContain('Copied');
  });

  it('puts a projected template in the row of its id', () => {
    const { host } = render();
    expect(host.querySelector('.mine')?.getAttribute('title')).toBe('mine');
  });

  it("reads its texts from Optimus's translation, visible ones at the top level", () => {
    const config = TestBed.inject(Optimus);
    config.setTranslation({ aria: { [PROPERTY_LIST_TRANSLATION_KEYS.noValue]: 'Geen waarde' }, [PROPERTY_LIST_TRANSLATION_KEYS.showAll]: 'Alles tonen' } as never);
    const { host } = render();
    expect(host.querySelector('.ox-property-list-empty')?.getAttribute('aria-label')).toBe('Geen waarde');
    expect(host.querySelector('.ox-property-list-more')?.textContent).toContain('Alles tonen');
  });
});
