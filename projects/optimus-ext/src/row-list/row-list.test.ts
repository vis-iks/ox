import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@openng/optimus-ui-themes/aura';
import { OX_ROW_LIST_IMPORTS } from './row-list';

@Component({
  imports: [OX_ROW_LIST_IMPORTS],
  template: `
    <ul oxRowList style="width: 240px">
      <li><a oxRow href="#1" class="mine" icon="pi pi-file" name="A very long name that does not fit in the row at all" [meta]="meta()" selected><b>12 Dec</b></a></li>
      <li><button type="button" oxRow dense name="Short"><i oxRowStart class="own"></i></button></li>
    </ul>
  `,
})
class Host {
  readonly meta = signal<string | null>(null);
}

async function render() {
  TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
  const fixture = TestBed.createComponent(Host);
  document.body.append(fixture.nativeElement);
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, host: fixture.componentInstance, link: el.querySelector('a') as HTMLElement, button: el.querySelector('button') as HTMLElement };
}

describe('OxRow', () => {
  it('is your own link, with its icon, name and end', async () => {
    const { link, button } = await render();
    expect(link.classList).toContain('mine');
    expect(link.getAttribute('aria-current')).toBe('true');
    expect(link.lastElementChild?.textContent).toBe('12 Dec');
    expect(button.firstElementChild?.className).toBe('own');
  });

  it('has one height for a line and one for two, and cuts a long name', async () => {
    const { fixture, host, link, button } = await render();
    const one = link.offsetHeight;
    const name = link.querySelector('.ox-row-name') as HTMLElement;
    expect(button.offsetHeight).toBeLessThan(one);
    expect(link.offsetWidth).toBe(240);
    expect(name.scrollWidth).toBeGreaterThan(name.clientWidth);
    host.meta.set('Noor Bakker');
    await fixture.whenStable();
    expect(link.offsetHeight).toBeGreaterThan(one);
  });
});
