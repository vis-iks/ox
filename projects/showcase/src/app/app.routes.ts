import type { Routes } from '@angular/router';

export const routes: Routes = [
  // One example alone, for the frames of the stage.
  { path: 'frame/:name', loadComponent: () => import('./frame-page').then((m) => m.FramePage) },
  // Where this site and the one before it used to be.
  { path: 'next', pathMatch: 'full', redirectTo: '' },
  { path: 'next/component/:name', redirectTo: 'component/:name' },
  { path: 'next/:purpose', redirectTo: ':purpose' },
  { path: 'atoms/:name', redirectTo: 'component/:name' },
  { path: 'molecules/:name', redirectTo: 'component/:name' },
  { path: 'organisms/:name', redirectTo: 'component/:name' },
  {
    path: '',
    loadComponent: () => import('./shell').then((m) => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'show-data' },
      { path: 'component/:name', loadComponent: () => import('./component-page').then((m) => m.ComponentPage) },
      { path: 'recipes', loadComponent: () => import('./recipes-page').then((m) => m.RecipesPage) },
      { path: 'recipes/:id', loadComponent: () => import('./recipe-page').then((m) => m.RecipePage) },
      { path: 'foundations', loadComponent: () => import('./foundations-page').then((m) => m.FoundationsPage) },
      { path: ':purpose', loadComponent: () => import('./purpose-page').then((m) => m.PurposePage) },
    ],
  },
  { path: '**', redirectTo: '' },
];
