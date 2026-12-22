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
      'Display': 'bullet-meter kbd name-color level-meter progress-ring qr-code sparkline',
      'Inputs': 'copy-field duration-input facets-switch inline-edit swatches vote waveform media-scrubber',
      'Navigation': 'pager-stepper new-items-pill row-list',
      'Additions to Optimus': 'breadcrumb-overflow collapsible-selectbutton dense-togglebutton textarea-max-rows story-paging floating-toolbar reorder-list context-menu dock-splitter splitter',
      'Map': 'map-controls map-hints',
    },
  },
  {
    id: 'molecules',
    name: 'Molecules',
    groups: {
      'Data display': 'kpi score-breakdown threshold-bars property-list json-tree stage-progress status-matrix milestone-rail stop-list stack-trace hex-view diff depth-ladder activity-calendar mini-month period-brush',
      'Forms and pickers': 'column-manager counter-popover datetime-picker recurrence-editor icon-picker histogram-slider time-range query-input saved-views key-value-editor checkbox-matrix signature-pad mention message-composer',
      'Bars and navigation': 'action-bar account-menu selection-bar page-bar doc-tabs tool-rail shortcuts',
      'Feedback and people': 'announcement empty-state countdown presence',
      'Media': 'audio-clip date-scrubber filmstrip pan-zoom pan-zoom-minimap',
      'Exercises': 'match-pairs word-bank',
      'Map': 'map-basemap-switch map-callout map-goto map-legend map-measure-panel map-place-card map-search map-tool-bar map-follow',
    },
  },
  {
    id: 'organisms',
    name: 'Organisms',
    groups: {
      'App frame': 'app-shell nav-rail app-bar page-layout settings-layout dock-layout inspector inspector-section side-sheet command-palette tour',
      'Data and lists': 'pivot filter-builder facets tree property-editor notification-list activity-feed checklist select-grid kanban card-stack',
      'Time': 'calendar scheduler scheduler-agenda scheduler-month scheduler-time-grid scheduler-timeline scheduler-year gantt event-timeline frame-player',
      'Observability': 'log-viewer log-console span-waterfall',
      'Conversation': 'comment-tree message-thread transcript',
      'Media': 'video-player lightbox justified-grid image-cropper panorama-viewer',
      'Canvas': 'node-editor force-graph',
      'Map': 'map map-shell map-directions map-draw map-favourites map-filter map-frames map-layer-list map-layers map-markers map-measure map-place-list map-reach map-route map-swipe',
    },
  },
];

export const namesOf = (names: string): readonly string[] => names.split(' ').filter(Boolean);

export const levelOf = (component: string): Level | undefined => LEVELS.find((level) => Object.values(level.groups).some((names) => namesOf(names).includes(component)));

/** "atom", for one component. */
export const nameOfOne = (level: Level): string => level.id.slice(0, -1);
