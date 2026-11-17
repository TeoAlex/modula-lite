/**
 * Seam: the file name a `/wp/v2/media` row is sorted by.
 *
 * @jest-environment node
 */
import { attachmentSortFileName } from './attachmentSortFileName';

describe('attachmentSortFileName', () => {
	it('uses the original upload of a scaled image', () => {
		expect(
			attachmentSortFileName({
				source_url:
					'https://example.test/wp-content/uploads/2024/05/IMG_0042-scaled.jpg',
				media_details: {
					file: '2024/05/IMG_0042-scaled.jpg',
					original_image: 'IMG_0042.jpg',
				},
			})
		).toBe('IMG_0042');
	});

	it('keeps an upload that was itself named "-scaled"', () => {
		expect(
			attachmentSortFileName({
				media_details: {
					file: '2024/05/poster-scaled-scaled.jpg',
					original_image: 'poster-scaled.jpg',
				},
			})
		).toBe('poster-scaled');
	});

	it('drops the folder and the extension of the stored file', () => {
		expect(
			attachmentSortFileName({
				media_details: { file: '2024/05/Beach.Day.final.JPEG' },
			})
		).toBe('Beach.Day.final');
	});

	it('drops "-scaled" when the original upload is not recorded', () => {
		expect(
			attachmentSortFileName({
				media_details: { file: '2024/05/IMG_0042-scaled.jpg' },
			})
		).toBe('IMG_0042');
	});

	it('keeps a duplicate suffix', () => {
		expect(
			attachmentSortFileName({
				media_details: { file: '2025/01/IMG_0042-1.jpg' },
			})
		).toBe('IMG_0042-1');
	});

	it('falls back to the URL when the row has no stored file', () => {
		expect(
			attachmentSortFileName({
				source_url:
					'https://example.test/wp-content/uploads/2024/05/clip-07.mp4?ver=2#t=1',
				media_details: {},
			})
		).toBe('clip-07');
	});

	it('keeps a file name without an extension', () => {
		expect(
			attachmentSortFileName({
				media_details: { file: '2024/05/README' },
			})
		).toBe('README');
	});

	it.each([
		['no row', undefined],
		['no file fields', { id: 7 }],
		['empty fields', { source_url: '  ', media_details: { file: '' } }],
		['fields of the wrong type', { source_url: 5, media_details: [] }],
	])('returns an empty name for %s', (_label, row) => {
		expect(attachmentSortFileName(row)).toBe('');
	});
});
