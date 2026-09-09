/**
 * Seam: bulk-edit thumbs use hydrated src, not a stored gallery item file URL (ADR 0022).
 *
 * @jest-environment node
 */

jest.mock('gallery-shared/preview', () => ({
	asGalleryItemList: (items) => (Array.isArray(items) ? items.slice() : []),
	commitPreviewCatalog: jest.fn(),
	isEmbeddedGalleryItemRow: () => false,
	isTemplateOwnedEmbeddedId: () => false,
	storeIndexToCoreIndex: (_items, index) => index,
	applyVideoPosterFieldsToPreviewItem: (item) => item,
	resolveVideoPosterDisplayUrl: () => '',
}));

import { bulkEditThumbUrl } from '../components/bulk-edit/bulkEditUtils';
import { mergeModulaRowIntoPreviewItem } from './previewItemsCommit';

describe('gallery item file URL is not a catalog field', () => {
	it('prefers hydrated src over a stale stored url', () => {
		expect(
			bulkEditThumbUrl({
				url: 'https://example.test/wp-content/uploads/stale.jpg',
				src: 'https://cdn.example.test/live.jpg',
			})
		).toBe('https://cdn.example.test/live.jpg');
	});

	it('falls back to thumbnail when src is missing', () => {
		expect(
			bulkEditThumbUrl({
				thumbnail: 'https://cdn.example.test/thumb.jpg',
				url: 'https://example.test/wp-content/uploads/stale.jpg',
			})
		).toBe('https://cdn.example.test/thumb.jpg');
	});

	it('does not let a catalog url snapshot overwrite hydrated src on merge', () => {
		const merged = mergeModulaRowIntoPreviewItem(
			{
				id: 12,
				src: 'https://cdn.example.test/live.jpg',
				thumbnail: 'https://cdn.example.test/live.jpg',
				url: 'https://cdn.example.test/live.jpg',
				title: 'Keep',
			},
			{
				id: 12,
				title: 'Keep',
				url: 'https://example.test/wp-content/uploads/stale.jpg',
			}
		);
		expect(merged.src).toBe('https://cdn.example.test/live.jpg');
		expect(merged.url).toBe('https://cdn.example.test/live.jpg');
	});
});
