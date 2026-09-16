/**
 * Seam: Gutenberg gallery picker REST query for modula-gallery.
 *
 * @package
 */

import { getModulaGalleryPickerQuery } from './modulaGalleryPickerQuery';

describe('getModulaGalleryPickerQuery', () => {
	it('asks for more than five published galleries', () => {
		const query = getModulaGalleryPickerQuery();

		expect(query.post_status).toBe('publish');
		expect(query.per_page).toBeGreaterThan(5);
		expect(query.per_page).toBeLessThanOrEqual(100);
	});
});
