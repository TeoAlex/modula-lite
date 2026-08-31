import { DEFAULT_LISTING_VIEW } from './viewToListingQuery';

/** @typedef {import('./viewToListingQuery').ListingView} ListingView */

/**
 * Keys stored in user meta for the gallery listing view.
 *
 * @type {(keyof ListingView)[]}
 */
export const PERSISTED_VIEW_KEYS = [
	'type',
	'fields',
	'sort',
	'perPage',
	'layout',
	'titleField',
	'mediaField',
];

/**
 * @param {ListingView} view
 * @return {Partial<ListingView>}
 */
export function pickPersistedView(view) {
	if (!view || typeof view !== 'object') {
		return {};
	}

	/** @type {Partial<ListingView>} */
	const persisted = {};
	for (const key of PERSISTED_VIEW_KEYS) {
		if (view[key] !== undefined) {
			persisted[key] = view[key];
		}
	}
	return persisted;
}

/**
 * Merge stored preferences into a fresh session view (no search/filters).
 *
 * @param {Partial<ListingView>|null|undefined} persisted
 * @param {ListingView} [base]
 * @return {ListingView}
 */
export function mergePersistedListingView(
	persisted,
	base = DEFAULT_LISTING_VIEW
) {
	const picked =
		persisted && typeof persisted === 'object' ? persisted : {};

	return {
		...base,
		...pickPersistedView({ ...base, ...picked }),
		search: '',
		filters: [],
		page: 1,
	};
}
