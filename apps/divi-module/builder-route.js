import { select } from '@wordpress/data';

/**
 * Query data for Modula's builder routes: the page open in the Visual Builder, whose edit permission
 * the routes check, and `_locale=user` so their messages and labels follow the author's language, as
 * Divi's own interface does, rather than the site's.
 *
 * @param {Object} params Route parameters.
 * @return {Object} Request data.
 */
export function builderRouteData(params) {
	return {
		...params,
		post: select('divi/settings').getSetting(['currentPage', 'id']),
		_locale: 'user',
	};
}
