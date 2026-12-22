import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@openng/optimus-ui-themes/aura';
import { ToggleButton } from '@openng/optimus-ui/togglebutton';
import { OxDenseToggleButton } from './dense-togglebutton';

@Component({
  imports: [ToggleButton, OxDenseToggleButton, FormsModule],
  template: `
    <p-togglebutton class="plain" size="small" [ngModel]="on()" onLabel="Layer" offLabel="Layer" ariaLabel="plain" />
    <p-togglebutton class="dense" oxDense [ngModel]="on()" (onChange)="on.set($event.checked)" ariaLabel='Vehicles'>
      <ng-template #content><span class="mark"></span>{{ label }}</ng-template>
    </p-togglebutton>
  `,
})
class Host {
  readonly on = signal(false);
  readonly label = 'Vehicles';
}

function render() {
  TestBed.configureTestingModule({ providers: [provideOptimus({ theme: { preset: Aura } })] });
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  document.body.append(fixture.nativeElement);
  const dense = fixture.nativeElement.querySelector('.dense') as HTMLElement;
  const plain = fixture.nativeElement.querySelector('.plain') as HTMLElement;
  return { fixture, dense, plain };
}

describe('p-togglebutton[oxDense]', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('keeps the toggle button and adds its class', () => {
    const { dense } = render();
    expect(dense.classList.contains('p-togglebutton')).toBe(true);
    expect(dense.classList.contains('ox-dense-togglebutton')).toBe(true);
    expect(dense.getAttribute('role')).toBe('button');
    expect(dense.getAttribute('aria-pressed')).toBe('false');
  });

  it('is denser than size small', () => {
    const { dense, plain } = render();
    expect(dense.getBoundingClientRect().height).toBeLessThan(plain.getBoundingClientRect().height);
    expect(Math.round(dense.getBoundingClientRect().height)).toBe(28);
    expect(parseFloat(getComputedStyle(dense).fontSize)).toBe(13);
  });

  it('still toggles by click and by key, and shows its content template', () => {
    const { fixture, dense } = render();
    expect(dense.querySelector('.mark')).not.toBeNull();
    dense.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.on()).toBe(true);
    expect(dense.getAttribute('aria-pressed')).toBe('true');
    dense.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true }));
    fixture.detectChanges();
    expect(fixture.componentInstance.on()).toBe(false);
  });
});
