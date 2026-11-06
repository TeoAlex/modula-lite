/**
 * Seam: Bulk edit's watermark action targets the ticked rows only, like the
 * footer's other actions.
 *
 * @jest-environment node
 */

jest.mock('gallery-shared/preview', () => ({
	...jest.requireActual('gallery-shared/utils/galleryItemIdentity'),
	...jest.requireActual('gallery-shared/utils/embeddedGalleryItemKinds'),
}));

import { bulkEditWatermarkTargetIds } from './bulkEditUtils';

const rows = [{ id: 11 }, { id: 12 }, { id: 13 }];

describe('bulk edit watermark targets', () => {
	it('targets the ticked rows', () => {
		expect(bulkEditWatermarkTargetIds(rows, ['13', '11'])).toEqual([
			11, 13,
		]);
	});

	it('targets nothing when none is ticked', () => {
		expect(bulkEditWatermarkTargetIds(rows, [])).toEqual([]);
	});

	it('skips rows without an attachment and repeats', () => {
		expect(
			bulkEditWatermarkTargetIds(
				[{ id: 11 }, { id: 'video-1' }, { id: 11 }],
				['11', 'video-1']
			)
		).toEqual([11]);
	});
});
