import { Injectable } from '@angular/core';
import { OxStyle } from 'optimus-ext/theme';
import { kanbanTokens } from './kanban-tokens';

/** The CSS of `ox-kanban`, in Optimus's form: classes named per element, values as `dt()` tokens. */
const style = `
  .ox-kanban {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    height: 100%;
  }
  .ox-kanban-board {
    display: flex;
    flex: 1 1 auto;
    gap: dt('oxkanban.board.gap');
    min-height: 0;
    padding: dt('oxkanban.board.padding');
    overflow: auto;
    background: dt('oxkanban.board.background');
  }
  .ox-kanban-column {
    display: flex;
    flex: 0 0 dt('oxkanban.column.width');
    flex-direction: column;
    min-height: 0;
    border: 1px solid dt('oxkanban.column.borderColor');
    border-radius: dt('oxkanban.column.borderRadius');
    background: dt('oxkanban.column.background');
  }
  .ox-kanban-header {
    display: flex;
    align-items: center;
    gap: dt('oxkanban.header.gap');
    padding: dt('oxkanban.header.padding');
  }
  .ox-kanban-toggle .p-button.p-button-icon-only {
    width: dt('oxkanban.toggle.size');
    height: dt('oxkanban.toggle.size');
    min-height: dt('oxkanban.toggle.size');
  }
  .ox-kanban-heading { min-width: 0; margin: 0; overflow: hidden; font: inherit; }
  .ox-kanban-title {
    display: block;
    overflow: hidden;
    font-size: dt('oxkanban.title.fontSize');
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ox-kanban-count {
    color: dt('oxkanban.count.color');
    font-size: dt('oxkanban.count.fontSize');
    font-variant-numeric: tabular-nums;
  }
  .ox-kanban-limit {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    margin-inline-start: auto;
    color: dt('oxkanban.limit.color');
    font-size: dt('oxkanban.limit.fontSize');
    white-space: nowrap;
  }
  .ox-kanban-limit-over { color: dt('oxkanban.limit.overColor'); font-weight: 600; }
  .ox-kanban-column-collapsed { flex-basis: dt('oxkanban.column.collapsedWidth'); }
  .ox-kanban-column-collapsed .ox-kanban-header { flex-direction: column; align-items: center; }
  .ox-kanban-column-collapsed .ox-kanban-title { writing-mode: vertical-rl; }
  /* The icon font sets 1rem on the icon itself. */
  .ox-kanban-limit > .pi { font-size: inherit; }
  .ox-kanban-column-collapsed .ox-kanban-limit { font-size: 0; }
  .ox-kanban-column-collapsed .ox-kanban-limit .pi { font-size: 0.75rem; }
  .ox-kanban-list {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: dt('oxkanban.list.gap');
    min-height: dt('oxkanban.list.minHeight');
    padding: dt('oxkanban.list.padding');
    overflow-y: auto;
  }
  .ox-kanban-card {
    display: flex;
    flex-direction: column;
    gap: dt('oxkanban.card.gap');
    padding: dt('oxkanban.card.paddingY') dt('oxkanban.card.paddingX');
    border: 1px solid dt('oxkanban.card.borderColor');
    border-radius: dt('oxkanban.card.borderRadius');
    background: dt('oxkanban.card.background');
    color: dt('oxkanban.card.color');
    cursor: grab;
  }
  .ox-kanban-card:hover { background: dt('oxkanban.card.hoverBackground'); }
  .ox-kanban-card:focus-visible { outline: 2px solid dt('oxkanban.card.focusRingColor'); outline-offset: 1px; }
  .ox-kanban-card[aria-selected='true'] { border-color: dt('oxkanban.card.selectedBorderColor'); background: dt('oxkanban.card.background'); }
  /* The card the pointer carries: the CDK puts it on the body. */
  .ox-kanban-card.cdk-drag-preview { box-shadow: none; border-color: dt('oxkanban.card.selectedBorderColor'); cursor: grabbing; }
  .ox-kanban-card-top, .ox-kanban-card-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 0.375rem; }
  .ox-kanban-key {
    color: dt('oxkanban.key.color');
    font-family: var(--p-font-family-mono, ui-monospace, monospace);
    font-size: dt('oxkanban.key.fontSize');
  }
  .ox-kanban-card-title { font-size: dt('oxkanban.cardTitle.fontSize'); line-height: 1.3; }
  .ox-kanban-tag {
    padding: 0.0625rem 0.375rem;
    border-radius: 999px;
    background: dt('oxkanban.tag.background');
    color: dt('oxkanban.tag.color');
    font-size: dt('oxkanban.tag.fontSize');
  }
  .ox-kanban-avatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    width: dt('oxkanban.avatar.size');
    height: dt('oxkanban.avatar.size');
    margin-inline-start: auto;
    border-radius: 50%;
    background: dt('oxkanban.avatar.background');
    color: dt('oxkanban.avatar.color');
    font-size: dt('oxkanban.avatar.fontSize');
    font-weight: 600;
  }
  .ox-kanban-empty {
    margin: 0;
    padding: 0.75rem 0.25rem;
    border: 1px dashed dt('oxkanban.empty.borderColor');
    border-radius: dt('oxkanban.card.borderRadius');
    color: dt('oxkanban.empty.color');
    font-size: dt('oxkanban.empty.fontSize');
    text-align: center;
  }
  .ox-kanban-placeholder {
    min-height: dt('oxkanban.placeholder.minHeight');
    border: 1px dashed dt('oxkanban.placeholder.borderColor');
    border-radius: dt('oxkanban.card.borderRadius');
    background: dt('oxkanban.placeholder.background');
  }
  @media (prefers-reduced-motion: no-preference) {
    .ox-kanban .cdk-drag-animating,
    .ox-kanban-list.cdk-drop-list-dragging .ox-kanban-card:not(.cdk-drag-placeholder) {
      transition: transform 180ms cubic-bezier(0, 0, 0.2, 1);
    }
  }
`;

const classes = {
  root: 'ox-kanban p-component',
  board: 'ox-kanban-board',
  column: ({ collapsed }: { collapsed?: boolean }) => ['ox-kanban-column', { 'ox-kanban-column-collapsed': collapsed }],
  header: 'ox-kanban-header',
  toggle: 'ox-kanban-toggle',
  heading: 'ox-kanban-heading',
  title: 'ox-kanban-title',
  count: 'ox-kanban-count',
  limit: ({ over }: { over?: boolean }) => ['ox-kanban-limit', { 'ox-kanban-limit-over': over }],
  list: 'ox-kanban-list',
  card: 'ox-kanban-card',
  cardTop: 'ox-kanban-card-top',
  cardFoot: 'ox-kanban-card-foot',
  key: 'ox-kanban-key',
  cardTitle: 'ox-kanban-card-title',
  tag: 'ox-kanban-tag',
  avatar: 'ox-kanban-avatar',
  empty: 'ox-kanban-empty',
  placeholder: 'ox-kanban-placeholder',
  help: 'p-hidden-accessible',
  live: 'p-hidden-accessible',
};

@Injectable()
export class KanbanStyle extends OxStyle {
  override name = 'oxkanban';
  override tokens = kanbanTokens;
  override style = style;
  override classes = classes;
}

/** The class of each element, for `pt` and for styling unstyled mode. */
export enum KanbanClasses {
  root = 'ox-kanban',
  board = 'ox-kanban-board',
  column = 'ox-kanban-column',
  header = 'ox-kanban-header',
  toggle = 'ox-kanban-toggle',
  heading = 'ox-kanban-heading',
  title = 'ox-kanban-title',
  count = 'ox-kanban-count',
  limit = 'ox-kanban-limit',
  list = 'ox-kanban-list',
  card = 'ox-kanban-card',
  cardTop = 'ox-kanban-card-top',
  cardFoot = 'ox-kanban-card-foot',
  key = 'ox-kanban-key',
  cardTitle = 'ox-kanban-card-title',
  tag = 'ox-kanban-tag',
  avatar = 'ox-kanban-avatar',
  empty = 'ox-kanban-empty',
  placeholder = 'ox-kanban-placeholder',
}
