/**
 * Seam: Bulk edit's watermark action targets the ticked rows, or every row
 * in the dialog (the canvas selection it opened with) when none is ticked.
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

	it('targets every row when none is ticked', () => {
		expect(bulkEditWatermarkTargetIds(rows, [])).toEqual([11, 12, 13]);
	});

	it('skips rows without an attachment and repeats', () => {
		expect(
			bulkEditWatermarkTargetIds(
				[{ id: 11 }, { id: 'video-1' }, { id: 11 }],
				[]
			)
		).toEqual([11]);
	});
});
