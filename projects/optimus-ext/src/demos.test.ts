import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import { DEMOS } from '../demos';
import { provideTestMap } from '../testing/map';

/** The docs' examples (`npm run ext:docs`) run as they are printed: each renders something, without an error. */
describe('demos', () => {
  for (const [name, load] of Object.entries(DEMOS)) {
    it(`${name} renders every demo`, async () => {
      TestBed.configureTestingModule({ providers: [provideOptimus({}), provideTestMap()] });
      const demos = Object.entries(await load()).filter(([key]) => key.endsWith('Demo'));
      expect(demos.length).toBeGreaterThan(0);
      for (const [key, demo] of demos) {
        const fixture = TestBed.createComponent(demo);
        await fixture.whenStable();
        expect((fixture.nativeElement as HTMLElement).childElementCount, key).toBeGreaterThan(0);
        fixture.destroy();
      }
    });
  }
});
