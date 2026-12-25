// Which level of atomic design each component of the kit sits at, grouped by what it is for.
// `taxonomy.spec.ts` fails when a component is missing here or listed twice.

export type LevelId = 'atoms' | 'molecules' | 'organisms';

export interface Level {
  readonly id: LevelId;
  readonly name: string;
  /** Group name → component names, separated by spaces. */
  readonly groups: Readonly<Record<string, string>>;
}

export const LEVELS: readonly Level[] = [
  {
    id: 'atoms',
    name: 'Atoms',
    groups: {
      'Display': 'bullet-meter kbd name-color person-avatar time-ago progress-ring qr-code sparkline crowding transit-line reference-chip',
      'Inputs': 'copy-field duration-input facets-switch inline-edit swatches vote reactions waveform media-scrubber',
      'Navigation': 'pager-stepper new-items-pill row-list',
      'Additions to Optimus': 'breadcrumb-overflow collapsible-selectbutton dense-togglebutton textarea-max-rows story-paging floating-toolbar hover-card focus-back reorder-list context-menu dock-splitter splitter',
      'Map': 'map-controls map-hints',
    },
  },
  {
    id: 'molecules',
    name: 'Molecules',
    groups: {
      'Data display': 'kpi threshold-bars property-list opening-hours json-tree stage-progress status-checks status-matrix stop-list stack-trace diff activity-calendar mini-month period-brush',
      'Forms and pickers': 'column-manager counter-popover datetime-picker recurrence-editor icon-picker histogram-slider time-range query-input saved-views item-picker key-value-editor signature-pad file-drop mention amount-split rich-text message-composer',
      'Bars and navigation': 'action-bar account-menu selection-bar page-bar doc-tabs tool-rail shortcuts',
      'Feedback and people': 'announcement empty-state countdown presence avatar-stack snackbar message-bubble link-preview live-status',
      'Media': 'media-card audio-clip filmstrip pan-zoom pan-zoom-minimap',
      'Travel': 'disruption-banner journey-card booking-card',
      'Map': 'map-basemap-switch map-callout map-goto map-legend map-place-card map-search map-tool-bar map-follow',
    },
  },
  {
    id: 'organisms',
    name: 'Organisms',
    groups: {
      'App frame': 'app-shell nav-rail app-bar page-layout settings-layout dock-layout inspector-section side-sheet command-palette tour channel-list',
      'Data and lists': 'pivot filter-builder facets tree property-editor notification-list activity-feed checklist select-grid kanban',
      'Time': 'calendar scheduler scheduler-agenda scheduler-month scheduler-time-grid scheduler-timeline event-timeline',
      'Observability': 'log-viewer span-waterfall',
      'Conversation': 'comment-tree message-thread transcript',
      'Media': 'video-player lightbox justified-grid image-cropper',
      'Travel': 'departures-board journey-timeline itinerary',
      'Map': 'map map-shell map-directions map-draw map-favourites map-filter map-layer-list map-layers map-markers map-measure map-place-list map-route map-vehicles',
    },
  },
];

export const namesOf = (names: string): readonly string[] => names.split(' ').filter(Boolean);

export const levelOf = (component: string): Level | undefined => LEVELS.find((level) => Object.values(level.groups).some((names) => namesOf(names).includes(component)));

/** "atom", for one component. */
export const nameOfOne = (level: Level): string => level.id.slice(0, -1);
