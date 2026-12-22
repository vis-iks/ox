import { readMapTexts } from 'optimus-ext/geo';

/**
 * The texts of `ox-map-favourites` and `ox-map-favourite-button`, as keys of Optimus's `translation`.
 * Top-level (visible): the tabs, `allPlaces`, the empty states, `newList`, `listName`, `viewName`,
 * `saveView`, `save`, `cancel`, `removed` (`{name}`), `undo` and `count` (`{n}`). Spoken, so under
 * `translation.aria`: `label`, `rename`, `remove`, `edit`, `reorder`, `colour`, `icon` (all with
 * `{name}` where it fits), `star` (`{name}`), `unstar` (`{name}`) and `chooseLists` (`{name}`).
 */
export const MAP_FAVOURITES_TRANSLATION_KEYS = {
  tabPlaces: 'oxMapFavouritesTabPlaces',
  tabLists: 'oxMapFavouritesTabLists',
  tabViews: 'oxMapFavouritesTabViews',
  allPlaces: 'oxMapFavouritesAllPlaces',
  emptyPlaces: 'oxMapFavouritesEmptyPlaces',
  emptyLists: 'oxMapFavouritesEmptyLists',
  emptyViews: 'oxMapFavouritesEmptyViews',
  newList: 'oxMapFavouritesNewList',
  listName: 'oxMapFavouritesListName',
  viewName: 'oxMapFavouritesViewName',
  saveView: 'oxMapFavouritesSaveView',
  save: 'oxMapFavouritesSave',
  cancel: 'oxMapFavouritesCancel',
  removed: 'oxMapFavouritesRemoved',
  undo: 'oxMapFavouritesUndo',
  count: 'oxMapFavouritesCount',
  label: 'oxMapFavouritesLabel',
  rename: 'oxMapFavouritesRename',
  remove: 'oxMapFavouritesRemove',
  edit: 'oxMapFavouritesEdit',
  reorder: 'oxMapFavouritesReorder',
  colour: 'oxMapFavouritesColour',
  icon: 'oxMapFavouritesIcon',
  star: 'oxMapFavouritesStar',
  unstar: 'oxMapFavouritesUnstar',
  chooseLists: 'oxMapFavouritesChooseLists',
} as const;

export type FavouriteTextKey = keyof typeof MAP_FAVOURITES_TRANSLATION_KEYS;
const SPOKEN: readonly FavouriteTextKey[] = ['label', 'rename', 'remove', 'edit', 'reorder', 'colour', 'icon', 'star', 'unstar', 'chooseLists'];
const DEFAULT_TEXTS: Readonly<Record<FavouriteTextKey, string>> = {
  tabPlaces: 'Places',
  tabLists: 'Lists',
  tabViews: 'Views',
  allPlaces: 'All',
  emptyPlaces: 'No saved places yet',
  emptyLists: 'No lists yet',
  emptyViews: 'No saved views yet',
  newList: 'New list',
  listName: 'List name',
  viewName: 'Name this view',
  saveView: 'Save this view',
  save: 'Save',
  cancel: 'Cancel',
  removed: '{name} removed',
  undo: 'Undo',
  count: '{n} places',
  label: 'Favourites',
  rename: 'Rename {name}',
  remove: 'Remove {name}',
  edit: 'Edit {name}',
  reorder: 'Reorder {name}',
  colour: 'Colour',
  icon: 'Icon',
  star: 'Save {name}',
  unstar: 'Remove {name} from favourites',
  chooseLists: 'Save {name} to',
};

/** The texts from Optimus's translation (`config.translation`), English where a key is missing. */
export function readFavouriteTexts(translation: unknown): Readonly<Record<FavouriteTextKey, string>> {
  return readMapTexts(translation, MAP_FAVOURITES_TRANSLATION_KEYS, DEFAULT_TEXTS, SPOKEN);
}
