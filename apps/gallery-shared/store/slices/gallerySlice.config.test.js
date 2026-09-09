/**
 * Seam: setGallery derives gallery config from grouped settings.
 *
 * @package
 */

import { createGalleryStore } from '..';
import { setGallery } from './gallerySlice';

describe('setGallery grouped settings', () => {
	it('ignores a sibling config payload when grouped settings exist', () => {
		const store = createGalleryStore();
		store.dispatch(
			setGallery({
				settings: { general: { type: 'uniform-grid' } },
				config: { type: 'story' },
			})
		);
		expect(store.getState().gallery.config.type).toBe('uniform-grid');
	});
});
