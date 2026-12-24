import { type LngLat, haversineDistance } from 'optimus-ext/geo';
import type { About } from './data';
import { snapToStreet } from './router';

export type Sort = 'best' | 'distance' | 'rating' | 'reviews';
export type PlaceTab = 'overview' | 'reviews' | 'photos' | 'about';
export interface Filters {
  readonly open: boolean;
  readonly rating: number;
  readonly prices: readonly number[];
}
export interface SavedList {
  readonly id: string;
  readonly name: string;
  readonly icon: string;
  readonly color: string;
  readonly shared: boolean;
  /** Newest first, with a note of your own. */
  readonly places: readonly { readonly id: string; readonly note: string }[];
}
export interface Label {
  readonly name: string;
  readonly address: string;
  readonly position: LngLat;
}
/** What is being shared: a place, a list or a way. */
export interface Sharing {
  readonly title: string;
  readonly text: string;
  readonly path: string;
}
/** The form to suggest a change to a place, or to add one that is missing. */
export interface PlaceDraft {
  readonly id: string | null;
  readonly title: string;
  readonly category: string;
  readonly address: string;
  readonly phone: string;
  readonly website: string;
  readonly closed: boolean;
  readonly note: string;
  readonly position: LngLat;
}

export const NO_FILTERS: Filters = { open: false, rating: 0, prices: [] };
/** The mean of a place's stars, with the reviews on the page in it. */
export function scoreOf(about: Pick<About, 'votes' | 'reviews'>): { readonly mean: number; readonly count: number; readonly parts: readonly number[] } {
  const votes = about.votes.map((count, index) => count + about.reviews.filter((review) => review.stars === 5 - index).length);
  const count = votes.reduce((sum, own) => sum + own, 0);
  return { count, mean: votes.reduce((sum, own, index) => sum + own * (5 - index), 0) / (count || 1), parts: votes.map((own) => own / (count || 1)) };
}
/** An address for a bare point: the street it is nearest to. */
export function addressAt(at: LngLat): string {
  const { street, point } = snapToStreet(at);
  return haversineDistance(at, point) < 250 ? `${street.name} ${1 + (Math.round(Math.abs(at[0] * 1e5 + at[1] * 1e5)) % 180)}` : 'No address near here';
}
