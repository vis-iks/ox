import { TestBed } from '@angular/core/testing';
import { appConfig } from './app.config';
import { loadDemos } from './data/demos';
import { RECIPES } from './recipes';

describe('the showcase', () => {
  it.each(RECIPES.map((recipe) => [recipe.id, recipe] as const))('finds and renders the recipe %s', async (_, recipe) => {
    TestBed.configureTestingModule({ providers: appConfig.providers });
    const page = await recipe.load();
    expect(page).toBeDefined();
    const fixture = TestBed.createComponent(page!);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).childElementCount).toBeGreaterThan(0);
  });

  it('names demos the way the docs do', async () => {
    expect([...(await loadDemos('kpi')).keys()]).toEqual(expect.arrayContaining(['basic', 'trend', 'states']));
  });
});
