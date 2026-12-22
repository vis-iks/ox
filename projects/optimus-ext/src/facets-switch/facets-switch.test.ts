import { TestBed } from '@angular/core/testing';
import { OxFacetsSwitch } from './facets-switch';

describe('OxFacetsSwitch', () => {
  it('names the switch, shows the count, and dims at zero until it is on', async () => {
    const fixture = TestBed.createComponent(OxFacetsSwitch);
    fixture.componentRef.setInput('label', 'In stock');
    fixture.componentRef.setInput('count', 0);
    fixture.detectChanges();
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const input = host.querySelector('input') as HTMLInputElement;
    expect(host.querySelector('label')?.htmlFor).toBe(input.id);
    expect(host.querySelector('.ox-facets-switch-count')?.textContent).toBe('0');
    expect(host.classList).toContain('ox-facets-switch-empty');
    input.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.checked()).toBe(true);
    expect(host.classList).not.toContain('ox-facets-switch-empty');
  });
});
