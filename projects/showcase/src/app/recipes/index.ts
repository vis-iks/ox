import type { Type } from '@angular/core';
import { loadDemos } from '../data/demos';

export interface Recipe {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  load(): Promise<Type<unknown> | undefined>;
  /** Where the source comes from: a file served from `templates/`, or a demo's example in the manifest. */
  readonly source: { readonly template: string; /** More files, in the folder of its name. */ readonly files?: readonly string[] } | { readonly component: string; readonly section: string } | null;
}

const template = (id: string, title: string, description: string, load: () => Promise<Type<unknown>>, files?: readonly string[]): Recipe => ({ id, title, description, load, source: { template: id, files } });

const demo = (component: string, section: string, id: string, title: string, description: string): Recipe => ({
  id,
  title,
  description,
  load: async () => (await loadDemos(component)).get(section),
  source: { component, section },
});

export interface RecipeGroup {
  readonly name: string;
  readonly recipes: readonly Recipe[];
}

export const RECIPE_GROUPS: readonly RecipeGroup[] = [
  {
    name: 'To start from',
    recipes: [
      demo('app-shell', 'app', 'app', 'A whole app', 'Drawer, top bar, account menu and a list with its open item: the place to start an app.'),
      demo('map-shell', 'app', 'map-app', 'A map app', 'A whole map page from the map parts.'),
      { id: 'operations-dashboard', title: 'Operations dashboard', description: 'Numbers, limits, deployments, activity and logs for one service.', load: async () => (await import('./operations-dashboard')).OperationsDashboard, source: null },
    ],
  },
  {
    name: 'Messages and mail',
    recipes: [
      template('inbox', 'Inbox', 'Mail, mentions and tasks in one list. Write with formatting and files, answer, put off, label, search and take back, all by keyboard.', async () => (await import('optimus-ext-templates/inbox')).InboxPage, ['data', 'later-menu', 'letter', 'list', 'mailbox', 'note', 'search', 'settings', 'sidebar', 'task', 'thread', 'types', 'writer']),
      template('team-chat', 'Team chat', 'Spaces with text and voice channels, friends and direct messages: threads, polls, pins, search, roles and calls.', async () => (await import('optimus-ext-templates/team-chat')).TeamChatPage, ['call-view', 'channel-forms', 'channel-side', 'commands', 'composer', 'conversation', 'data', 'dialogs', 'emoji-picker', 'form-styles', 'found-list', 'friends-page', 'gallery', 'home-side', 'member-list', 'menus', 'message-extras', 'message-forms', 'message-row', 'messages', 'model', 'parts', 'places', 'prefs', 'profile-card', 'rail', 'room-header', 'search-panel', 'settings', 'side-panel', 'space-forms', 'space-settings', 'status-form', 'switcher', 'thread-panel', 'timers', 'typing', 'user-bar', 'view', 'voice']),
      template('conversation', 'Conversations', 'The list with what is unread, the open conversation and a field to answer.', async () => (await import('optimus-ext-templates/conversation')).ConversationPage),
    ],
  },
  {
    name: 'Community and media',
    recipes: [
      template('community-feed', 'Community feed', 'Communities with posts and votes: feeds to sort, posts of every kind, comments in a tree, search, drafts, and the queue of a moderator.', async () => (await import('optimus-ext-templates/community-feed')).CommunityFeedPage, ['art', 'comments', 'community-about', 'community-page', 'community-settings', 'data', 'dialogs', 'drafts', 'feed-page', 'mod-queue', 'model', 'parts', 'people', 'poll', 'post-card', 'post-list', 'post-media', 'post-page', 'posts', 'search-page', 'store', 'text-field', 'user-page', 'write-page']),
      template('forum', 'Forum', 'Topics by category and tag, a long topic with a timeline, quotes, polls and an answer, a composer that keeps drafts, messages and badges.', async () => (await import('optimus-ext-templates/forum')).ForumPage, ['categories-page', 'composer', 'data', 'drafts', 'emoji', 'list-page', 'model', 'notices', 'own-pages', 'parts', 'people', 'poll', 'post-dialog', 'post', 'search-page', 'store', 'timeline', 'topic-page', 'topic-table', 'user-page']),
      template('photo-feed', 'Photo feed', 'Stories, a feed, reels, a search, messages and profiles. Post a photo of your own: cut it, give it a look, name who is in it.', async () => (await import('optimus-ext-templates/photo-feed')).PhotoFeedPage, ['create', 'data', 'detail', 'explore', 'frame', 'messages', 'news', 'person', 'post', 'profile', 'reels', 'share', 'store', 'stories', 'talk', 'types']),
      template('live-stream', 'Live stream', 'Browse who is on and watch with the chat beside it: follow, subscribe, vote, predict, clip, moderate, and go live yourself.', async () => (await import('optimus-ext-templates/live-stream')).LiveStreamPage, ['broadcast', 'browse-page', 'cards', 'category-page', 'channel-head', 'channel-page', 'channel-tabs', 'channels', 'chat', 'chat-field', 'chat-line', 'chat-panel', 'chat-settings', 'chat-text', 'dashboard', 'data', 'dialogs', 'emote-picker', 'following-page', 'form-styles', 'home-page', 'host-forms', 'menus', 'model', 'page-styles', 'parts', 'pictures', 'playback', 'player', 'points', 'points-button', 'poll-card', 'prediction-card', 'prefs', 'recording-page', 'search-box', 'search-page', 'settings', 'share-forms', 'side', 'support-forms', 'timers', 'top-bar', 'user-card', 'view', 'whisper-box', 'whispers']),
      template('story-player', 'Story player', 'People in a row and their slides, moving on by themselves.', async () => (await import('optimus-ext-templates/story-player')).StoryPlayerPage),
      template('media-library', 'Media library', 'Filters, pictures in filled rows by day, a selection bar and a viewer.', async () => (await import('optimus-ext-templates/media-library')).MediaLibraryPage),
    ],
  },
  {
    name: 'Maps and travel',
    recipes: [
      template('explore', 'Explore places', 'Search and filter places, read and write reviews, lists of your own, directions past several stops, and where you were on a day.', async () => (await import('optimus-ext-templates/explore')).ExplorePage, ['data', 'directions-panel', 'hours', 'layers', 'lists-panel', 'look', 'map-view', 'model', 'navigation', 'notice', 'pictures', 'pin-panel', 'place-form', 'place-overview', 'place-panel', 'place-reviews', 'places', 'popular-times', 'results', 'review-form', 'router', 'share', 'spot-list', 'stop-field', 'streets', 'timeline', 'timeline-panel', 'timeline-totals', 'trip', 'visit-form']),
      template('ride', 'Order a ride', 'Where to, which car and for how much, a driver to follow and write with, then the receipt and a tip. Also reserving, packages and by the hour.', async () => (await import('optimus-ext-templates/ride')).RidePage, ['account', 'account-panel', 'activity', 'booking', 'call', 'cancel', 'car-picture', 'change', 'chat', 'data', 'done', 'history', 'home', 'live', 'look', 'map-view', 'money', 'notice', 'options', 'package-form', 'payment', 'rate', 'receipt', 'ride-detail', 'rides', 'route-picture', 'router', 'safety', 'stops-editor', 'streets', 'where']),
      template('fleet', 'Fleet', 'Vehicles live on a map, areas you draw, alarms with their rules, any day played back, reports, service and drivers.', async () => (await import('optimus-ext-templates/fleet')).FleetPage, ['alarm-detail', 'alarms', 'alarms-panel', 'area-form', 'areas', 'areas-panel', 'care', 'care-form', 'care-panel', 'data', 'driver-form', 'drivers-panel', 'export', 'fleet-store', 'history', 'history-panel', 'live-panel', 'look', 'map-view', 'notice', 'playback', 'playback-bar', 'report', 'report-options', 'report-view', 'router', 'rules-panel', 'share', 'streets', 'vehicle-form', 'vehicle-panel']),
      template('transit', 'Trip planner', 'From and to, the journeys with their delays and disruptions, and the chosen one from stop to stop.', async () => (await import('optimus-ext-templates/transit')).TransitPage),
    ],
  },
  {
    name: 'Building software',
    recipes: [
      template('code-host', 'Code hosting', 'Files, issues, pull requests and runs that all work: edit a file, review and merge a change, follow its checks, and plan what comes next.', async () => (await import('optimus-ext-templates/code-host')).CodeHostPage, ['about', 'branches-page', 'changed-files', 'code', 'code-bar', 'code-page', 'comment', 'commit-dialog', 'commit-list', 'commit-page', 'commits-page', 'conflicts', 'data-code', 'data-people', 'data-runs', 'data-topics', 'editor', 'file', 'file-editor', 'file-tree', 'filters', 'folder', 'git', 'head', 'highlight', 'insights-page', 'job-log', 'jump', 'jump-state', 'labels-page', 'line-comment', 'lines', 'look', 'markdown', 'milestones-page', 'model', 'new-issue', 'new-pull', 'parts', 'pickers', 'pull-checks', 'pull-merge', 'pulls', 'releases-page', 'repo', 'review-button', 'run-view', 'runs', 'runs-page', 'settings-page', 'talk', 'text', 'text-tools', 'thread', 'topic-list', 'topic-page', 'topic-row', 'topic-side', 'topics']),
      template('code-review', 'Code review', 'Changed files at the side and the open file with comments under its lines.', async () => (await import('optimus-ext-templates/code-review')).CodeReviewPage),
      template('build-log', 'Build log', 'The steps of a build with their status, each with its own output and one search over all.', async () => (await import('optimus-ext-templates/build-log')).BuildLogPage),
      template('logs', 'Logs', 'A log that keeps coming in, with a search field and filters by level and service.', async () => (await import('optimus-ext-templates/logs')).LogsPage),
    ],
  },
  {
    name: 'Office',
    recipes: [
      template('agenda', 'Agenda', 'The whole calendar, with a dialog to add, change and delete events.', async () => (await import('optimus-ext-templates/agenda')).AgendaPage),
      template('orders', 'Orders with details', 'A table with the picked order beside it: a panel on a wide screen, a bottom sheet on a phone.', async () => (await import('optimus-ext-templates/orders')).OrdersPage),
      template('ledger', 'Ledger', 'Invoice or journal lines typed in a table, with VAT and totals.', async () => (await import('optimus-ext-templates/ledger')).LedgerPage),
      template('permissions', 'Roles and permissions', 'What each role may do, in a table with a checkbox per permission and one for a whole area.', async () => (await import('optimus-ext-templates/permissions')).PermissionsPage),
    ],
  },
];

export const RECIPES: readonly Recipe[] = RECIPE_GROUPS.flatMap((group) => group.recipes);
