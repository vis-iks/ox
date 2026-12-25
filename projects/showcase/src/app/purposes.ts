import type { ComponentDoc } from'./data/docs';
import { BASICS } from'./basics';

// What each component of the kit is for, the way someone looking for one would say it.
// `purposes.spec.ts` fails when a component is missing here or listed twice.

export interface Purpose {
  readonly id: string;
  readonly name: string;
  readonly icon: string;
  /** Component names, separated by spaces, in the order they are shown. */
  readonly components: string;
}

export const PURPOSES: readonly Purpose[] = [
  {
    id: 'show-data',
    name: 'Show data',
    icon: 'pi pi-chart-line',
    components:
      'sparkline progress-ring bullet-meter name-color qr-code time-ago kpi threshold-bars stop-list stage-progress status-checks live-status status-matrix activity-calendar property-list opening-hours json-tree pivot tree diff',
  },
  {
    id: 'pick-and-enter',
    name: 'Pick and enter',
    icon: 'pi pi-pencil',
    components:
      'inline-edit copy-field duration-input swatches vote facets-switch collapsible-selectbutton dense-togglebutton textarea-max-rows counter-popover icon-picker histogram-slider query-input saved-views item-picker facets filter-builder column-manager select-grid key-value-editor property-editor checklist reorder-list amount-split signature-pad file-drop',
  },
  {
    id: 'plan-time',
    name: 'Plan time',
    icon: 'pi pi-calendar',
    components:
      'calendar scheduler scheduler-time-grid scheduler-month scheduler-agenda scheduler-timeline event-timeline kanban mini-month datetime-picker time-range period-brush recurrence-editor countdown',
  },
  {
    id: 'maps',
    name: 'Maps',
    icon: 'pi pi-map',
    components:
      'map map-shell map-markers map-layers map-route map-directions map-draw map-measure map-search map-goto map-place-card map-place-list map-favourites map-filter map-layer-list map-legend map-controls map-tool-bar map-basemap-switch map-callout map-hints map-follow map-vehicles',
  },
  {
    id: 'travel',
    name: 'Travel',
    icon: 'pi pi-ticket',
    components: 'itinerary booking-card journey-card journey-timeline departures-board disruption-banner transit-line crowding',
  },
  {
    id: 'media',
    name: 'Media',
    icon: 'pi pi-image',
    components:
      'video-player media-card audio-clip waveform media-scrubber filmstrip lightbox justified-grid image-cropper story-paging pan-zoom pan-zoom-minimap',
  },
  {
    id: 'conversation',
    name: 'Conversation',
    icon: 'pi pi-comments',
    components:
      'message-thread message-bubble reactions link-preview reference-chip hover-card channel-list message-composer rich-text mention comment-tree transcript activity-feed notification-list announcement new-items-pill snackbar presence person-avatar avatar-stack',
  },
  {
    id: 'navigate',
    name: 'Navigate',
    icon: 'pi pi-compass',
    components:
      'app-shell app-bar nav-rail account-menu page-layout page-bar settings-layout dock-layout dock-splitter splitter side-sheet inspector-section command-palette shortcuts kbd tour doc-tabs tool-rail action-bar selection-bar floating-toolbar context-menu focus-back breadcrumb-overflow pager-stepper row-list empty-state',
  },
  {
    id: 'monitor',
    name: 'Monitor',
    icon: 'pi pi-server',
    components: 'log-viewer span-waterfall stack-trace',
  },
];

/** Optimus UI's own components, in the groups of its Sparked template. */
export const OPTIMUS: readonly Purpose[] = [
  { id: 'optimus-form-layout', name: 'Form layout', icon: 'pi pi-id-card', components: 'p-fluid p-form-grid p-form-inline' },
  {
    id: 'optimus-input',
    name: 'Input',
    icon: 'pi pi-check-square',
    components:
      'p-inputtext p-textarea p-iconfield p-inputgroup p-floatlabel p-iftalabel p-inputnumber p-inputmask p-inputotp p-password p-keyfilter p-autocomplete p-select p-multiselect p-cascadeselect p-treeselect p-listbox p-datepicker p-colorpicker p-checkbox p-radiobutton p-toggleswitch p-togglebutton p-selectbutton p-slider p-knob p-rating p-editor',
  },
  { id: 'optimus-button', name: 'Button', icon: 'pi pi-stop', components: 'p-button p-buttongroup p-splitbutton p-speeddial' },
  { id: 'optimus-table', name: 'Table', icon: 'pi pi-table', components: 'p-table p-table-filter p-table-expand p-table-group p-paginator' },
  { id: 'optimus-list', name: 'List', icon: 'pi pi-list', components: 'p-dataview p-picklist p-orderlist p-scroller' },
  { id: 'optimus-tree', name: 'Tree', icon: 'pi pi-sitemap', components: 'p-tree p-treetable p-organizationchart' },
  { id: 'optimus-panel', name: 'Panel', icon: 'pi pi-objects-column', components: 'p-accordion p-tabs p-stepper p-panel p-fieldset p-card p-divider p-toolbar p-splitter p-scrollpanel' },
  { id: 'optimus-overlay', name: 'Overlay', icon: 'pi pi-clone', components: 'p-dialog p-drawer p-popover p-tooltip p-confirmdialog p-confirmpopup p-dynamicdialog p-blockui' },
  { id: 'optimus-media', name: 'Media', icon: 'pi pi-images', components: 'p-carousel p-galleria p-image p-imagecompare' },
  { id: 'optimus-menu', name: 'Menu', icon: 'pi pi-bars', components: 'p-menubar p-breadcrumb p-menu p-tieredmenu p-panelmenu p-megamenu p-contextmenu p-dock p-steps' },
  { id: 'optimus-message', name: 'Message', icon: 'pi pi-comment', components: 'p-message p-toast' },
  { id: 'optimus-file', name: 'File', icon: 'pi pi-file', components: 'p-fileupload p-fileupload-basic' },
  { id: 'optimus-chart', name: 'Chart', icon: 'pi pi-chart-bar', components: 'p-chart-bar p-chart-line p-chart-pie p-chart-doughnut p-chart-polar p-chart-radar' },
  { id: 'optimus-timeline', name: 'Timeline', icon: 'pi pi-clock', components: 'p-timeline p-timeline-horizontal' },
  {
    id: 'optimus-misc',
    name: 'Misc',
    icon: 'pi pi-circle',
    components:
      'p-avatar p-avatargroup p-badge p-overlaybadge p-chip p-tag p-progressbar p-progressspinner p-metergroup p-skeleton p-inplace p-scrolltop p-terminal p-dragdrop p-ripple p-animateonscroll p-styleclass p-focustrap',
  },
];

export const GROUPS: readonly Purpose[] = [...PURPOSES, ...OPTIMUS];

/** The basics as far as our own docs know them; the rest is on Optimus's site. */
export const BASIC_DOCS: readonly ComponentDoc[] = Object.entries(BASICS).map(([name, { title }]) => ({ name, title }));

export const componentsOf = (purpose: Purpose): readonly string[] => purpose.components.split(' ');

export const purposeOf = (component: string): Purpose | undefined =>
  GROUPS.find((purpose) => componentsOf(purpose).includes(component));

const TITLES: Readonly<Record<string, string>> = {
  kpi: 'KPI',
  'qr-code': 'QR code',
  'json-tree': 'JSON tree',
  kbd: 'Keyboard keys',
};

export const titleOf = (component: { readonly name: string; readonly title: string }): string =>
  TITLES[component.name] ?? component.title;
