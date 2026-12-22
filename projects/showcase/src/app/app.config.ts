import { provideHttpClient } from '@angular/common/http';
import { type ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { ConfirmationService, MessageService } from '@openng/optimus-ui/api';
import { provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@openng/optimus-ui-themes/aura';
import { provideOxMap } from 'optimus-ext/maplibre-config';
import { routes } from './app.routes';
import { Theme } from './theme';

/** The site may live in a folder, as on GitHub Pages: `/ox/`. */
const here = (file: string) => new URL(file, document.baseURI).href;

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding(), withInMemoryScrolling({ scrollPositionRestoration: 'enabled' })),
    provideHttpClient(),
    provideOptimus({ theme: { preset: Aura, options: { darkModeSelector: '.app-dark' } }, overlayAppendTo: 'body' }),
    provideAppInitializer(() => inject(Theme).start()),
    // `angular.json` copies both files out of `maplibre-gl`.
    provideOxMap({ workerUrl: here('maplibre-gl-worker.mjs'), stylesheetUrl: here('maplibre-gl.css') }),
    MessageService,
    ConfirmationService,
  ],
};
