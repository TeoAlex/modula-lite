/**
 * WP REST helpers — keep `apiFetch` here; components use TanStack Query hooks.
 */
import apiFetch from '@wordpress/api-fetch';
import { addQueryArgs } from '@wordpress/url';

/**
 * @param {string}               search Search string for `/wp/v2/search`.
 * @param {{ perPage?: number }} [opts]
 * @return {Promise<Array<Record<string, unknown>>>} Matching posts from WP REST search.
 */
export function fetchWpPostSearch(search, { perPage = 10 } = {}) {
	return apiFetch({
		path: addQueryArgs('/wp/v2/search', {
			search,
			per_page: perPage,
			type: 'post',
		}),
	});
}
