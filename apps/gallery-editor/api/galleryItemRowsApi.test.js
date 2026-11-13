/**
 * Seam: the item-rows route client — reads only, at most 50 ids per request,
 * the editor's working layout passed along.
 *
 * @jest-environment node
 */
import apiFetch from '@wordpress/api-fetch';
import { fetchGalleryItemRows } from './galleryItemRowsApi';

jest.mock('@wordpress/api-fetch', () => jest.fn());

/** @param {string} path */
function idsOf(path) {
	const query = new URLSearchParams(path.split('?')[1]);
	return [...query.entries()]
		.filter(([key]) => /^ids\[\d*\]$/.test(key))
		.map(([, value]) => Number(value));
}

beforeEach(() => {
	apiFetch.mockReset();
	apiFetch.mockImplementation(({ path }) =>
		Promise.resolve({
			images: idsOf(path).map((id) => ({
				row: { id: String(id) },
				item: { id },
			})),
		})
	);
});

describe('fetchGalleryItemRows', () => {
	it('reads the rows with GET, passing the working layout', async () => {
		const images = await fetchGalleryItemRows(7, [83, 84], {
			type: 'custom-grid',
			columns: 6,
		});

		expect(images.map((image) => image.item.id)).toEqual([83, 84]);
		expect(apiFetch).toHaveBeenCalledTimes(1);
		const { path, method } = apiFetch.mock.calls[0][0];
		expect(method).toBe('GET');
		expect(path.startsWith('modula/v2/gallery/7/item-rows?')).toBe(true);
		const query = new URLSearchParams(path.split('?')[1]);
		expect(query.get('type')).toBe('custom-grid');
		expect(query.get('columns')).toBe('6');
	});

	it('leaves out a layout value the route would refuse', async () => {
		await fetchGalleryItemRows(7, [83], { type: '', columns: 40 });

		const query = new URLSearchParams(
			apiFetch.mock.calls[0][0].path.split('?')[1]
		);
		expect(query.has('type')).toBe(false);
		expect(query.has('columns')).toBe(false);
	});

	it('sends a large pick in batches of 50, keeping the order', async () => {
		const ids = Array.from({ length: 120 }, (_, i) => i + 1);

		const images = await fetchGalleryItemRows(7, ids, {});

		expect(
			apiFetch.mock.calls.map(([args]) => idsOf(args.path).length)
		).toEqual([50, 50, 20]);
		expect(images.map((image) => image.item.id)).toEqual(ids);
	});

	it('fails on an answer without rows, instead of adding nothing', async () => {
		apiFetch.mockResolvedValueOnce({ unexpected: true });

		await expect(fetchGalleryItemRows(7, [83], {})).rejects.toThrow();
	});

	it('fails when a batch fails', async () => {
		apiFetch.mockRejectedValueOnce(new Error('forbidden'));

		await expect(fetchGalleryItemRows(7, [83], {})).rejects.toThrow(
			'forbidden'
		);
	});
});
