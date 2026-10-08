/**
 * @jest-environment node
 */

import {
	starFavoriteRequest,
	toggleFavoriteRequest,
	unstarFavoriteRequest,
} from './favorites';

describe('favorites', () => {
	it('builds star and unstar requests on wpchill-folders/v1', () => {
		expect(starFavoriteRequest({ objectId: 7 })).toEqual({
			path: '/wpchill-folders/v1/favorites',
			method: 'POST',
			data: { object_id: 7, object_type: 'attachment' },
		});
		expect(unstarFavoriteRequest({ objectId: 7 })).toEqual({
			path: '/wpchill-folders/v1/favorites',
			method: 'DELETE',
			data: { object_id: 7, object_type: 'attachment' },
		});
	});

	it('toggles star based on current favorite state', () => {
		expect(toggleFavoriteRequest(false, { objectId: 3 }).method).toBe(
			'POST'
		);
		expect(toggleFavoriteRequest(true, { objectId: 3 }).method).toBe(
			'DELETE'
		);
	});
});
