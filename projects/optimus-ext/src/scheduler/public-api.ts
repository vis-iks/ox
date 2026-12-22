/** `optimus-ext/scheduler`: what the scheduler's views share, with no component: the model (events, resources, calendars), dates, time zones, layout, move, zoom and formatting as pure functions, and the template slots (`oxSchedulerEvent`, `oxSchedulerIcon`, `oxSchedulerResource`). The views are `scheduler-month`, `-time-grid`, `-timeline`, `-year` and `-agenda`. */
export * from './scheduler-dates';
export * from './scheduler-format';
export * from './scheduler-layout';
export * from './scheduler-model';
export * from './scheduler-move';
export * from './scheduler-slots';
export * from './scheduler-style';
export * from './scheduler-texts';
export * from './scheduler-view';
export * from './scheduler-zone';
export * from './scheduler-zoom';
export { schedulerTokens } from './scheduler-tokens';
