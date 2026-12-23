import type { Type } from '@angular/core';
import { loadDemos } from '../data/demos';

export interface Recipe {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  load(): Promise<Type<unknown> | undefined>;
  /** Where the source comes from: a file served from `templates/`, or a demo's example in the manifest. */
  readonly source: { readonly template: string } | { readonly component: string; readonly section: string } | null;
}

const template = (id: string, title: string, description: string, load: () => Promise<Type<unknown>>): Recipe => ({ id, title, description, load, source: { template: id } });

const demo = (component: string, section: string, id: string, title: string, description: string): Recipe => ({
  id,
  title,
  description,
  load: async () => (await loadDemos(component)).get(section),
  source: { component, section },
});

export const RECIPES: readonly Recipe[] = [
  demo('app-shell', 'app', 'app', 'A whole app', 'Drawer, top bar, account menu and a list with its open item: the place to start an app.'),
  demo('map-shell', 'app', 'map-app', 'A map app', 'A whole map page from the map parts.'),
  { id: 'operations-dashboard', title: 'Operations dashboard', description: 'Numbers, limits, deployments, activity and logs for one service.', load: async () => (await import('./operations-dashboard')).OperationsDashboard, source: null },
  template('agenda', 'Agenda', 'The whole calendar, with a dialog to add, change and delete events.', async () => (await import('optimus-ext-templates/agenda')).AgendaPage),
  template('build-log', 'Build log', 'The steps of a build with their status, each with its own output and one search over all.', async () => (await import('optimus-ext-templates/build-log')).BuildLogPage),
  template('code-review', 'Code review', 'Changed files at the side and the open file with comments under its lines.', async () => (await import('optimus-ext-templates/code-review')).CodeReviewPage),
  template('conversation', 'Conversations', 'The list with what is unread, the open conversation and a field to answer.', async () => (await import('optimus-ext-templates/conversation')).ConversationPage),
  template('ledger', 'Ledger', 'Invoice or journal lines typed in a table, with VAT and totals.', async () => (await import('optimus-ext-templates/ledger')).LedgerPage),
  template('logs', 'Logs', 'A log that keeps coming in, with a search field and filters by level and service.', async () => (await import('optimus-ext-templates/logs')).LogsPage),
  template('media-library', 'Media library', 'Filters, pictures in filled rows by day, a selection bar and a viewer.', async () => (await import('optimus-ext-templates/media-library')).MediaLibraryPage),
  template('orders', 'Orders with details', 'A table with the picked order beside it: a panel on a wide screen, a bottom sheet on a phone.', async () => (await import('optimus-ext-templates/orders')).OrdersPage),
  template('permissions', 'Roles and permissions', 'What each role may do, in a table with a checkbox per permission and one for a whole area.', async () => (await import('optimus-ext-templates/permissions')).PermissionsPage),
  template('story-player', 'Story player', 'People in a row and their slides, moving on by themselves.', async () => (await import('optimus-ext-templates/story-player')).StoryPlayerPage),
  template('transit', 'Trip planner', 'From and to, the journeys with their delays and disruptions, and the chosen one from stop to stop.', async () => (await import('optimus-ext-templates/transit')).TransitPage),
];
