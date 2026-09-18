/**
 * Seam: takeover Add images primary click (library vs video library vs content block).
 *
 * @jest-environment node
 */

import { resolveTakeoverPrimaryAddNewAction } from './resolveTakeoverPrimaryAddNewAction';

const BOUND = {
	bound: true,
	entitled: true,
	targetType: 'media_folder',
	displayName: 'Weddings',
	missing: false,
	openInMediaLibraryUrl:
		'https://example.test/wp-admin/upload.php?wpchill_folder=1',
	hiddenItems: [],
};

describe('resolveTakeoverPrimaryAddNewAction', () => {
	it('opens the Media Library on an unbound image gallery', () => {
		expect(
			resolveTakeoverPrimaryAddNewAction({
				boundSummary: null,
				galleryType: 'creative-gallery',
			})
		).toBe('library');
	});

	it('opens the video Media Library on an unbound video gallery', () => {
		expect(
			resolveTakeoverPrimaryAddNewAction({
				boundSummary: null,
				galleryType: 'video',
			})
		).toBe('video-library');
	});

	it('inserts a content block when the gallery is bound', () => {
		expect(
			resolveTakeoverPrimaryAddNewAction({
				boundSummary: BOUND,
				galleryType: 'creative-gallery',
			})
		).toBe('content-block');
	});

	it('keeps content block when a bound gallery is also video', () => {
		expect(
			resolveTakeoverPrimaryAddNewAction({
				boundSummary: BOUND,
				galleryType: 'video',
			})
		).toBe('content-block');
	});
});
