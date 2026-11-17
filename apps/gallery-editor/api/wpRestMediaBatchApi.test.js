/**
 * Seam: the media read behind Sort — the fields each sort mode compares.
 *
 * @jest-environment node
 */
import apiFetch from '@wordpress/api-fetch';
import { fetchAttachmentSortFields } from './wpRestMediaBatchApi';

jest.mock('@wordpress/api-fetch', () => jest.fn());

beforeEach(() => {
	apiFetch.mockReset();
});

describe('fetchAttachmentSortFields', () => {
	it('returns the date, modified date, title and file name of each attachment', async () => {
		apiFetch.mockResolvedValue([
			{
				id: 11,
				date: '2024-05-01T10:00:00',
				modified: '2024-06-01T10:00:00',
				title: { rendered: '<em>Sunset</em>' },
				source_url:
					'https://example.test/wp-content/uploads/2024/05/IMG_0042-scaled.jpg',
				media_details: {
					file: '2024/05/IMG_0042-scaled.jpg',
					original_image: 'IMG_0042.jpg',
				},
			},
			{ id: 12, date: '2024-05-02T10:00:00', title: { rendered: '' } },
		]);

		await expect(fetchAttachmentSortFields([11, 12])).resolves.toEqual({
			11: {
				date: '2024-05-01T10:00:00',
				modified: '2024-06-01T10:00:00',
				title: 'Sunset',
				fileName: 'IMG_0042',
			},
			12: {
				date: '2024-05-02T10:00:00',
				modified: '',
				title: '',
				fileName: '',
			},
		});
	});

	it('reads nothing for an empty selection', async () => {
		await expect(fetchAttachmentSortFields([0, -3])).resolves.toEqual({});
		expect(apiFetch).not.toHaveBeenCalled();
	});
});
