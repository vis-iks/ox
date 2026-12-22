import { TestBed } from '@angular/core/testing';
import { appConfig } from './app.config';
import { loadDemos } from './data/demos';
import { RECIPES } from './recipes';

describe('the showcase', () => {
  it('finds every recipe and renders it', async () => {
    for (const recipe of RECIPES) {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ providers: appConfig.providers });
      const page = await recipe.load();
      expect(page, recipe.id).toBeDefined();
      const fixture = TestBed.createComponent(page!);
      await fixture.whenStable();
      expect((fixture.nativeElement as HTMLElement).childElementCount, recipe.id).toBeGreaterThan(0);
      fixture.destroy();
    }
  });

  it('names demos the way the docs do', async () => {
    expect([...(await loadDemos('kpi')).keys()]).toEqual(expect.arrayContaining(['basic', 'trend', 'states']));
  });
});
