/**
 * @jest-environment node
 */

jest.mock('@wordpress/api-fetch', () => jest.fn());

import apiFetch from '@wordpress/api-fetch';
import { postClassicEditorPreference } from './query/useClassicEditorPreferenceMutation';
import { postTryBetaGallery } from './query/useTryBetaGalleryMutation';
import { postConvertBetaGallery } from './query/useConvertBetaGalleryMutation';

describe('listing editor choice REST requests', () => {
	beforeEach(() => {
		apiFetch.mockReset();
	});

	it('posts classic editor preference for the gallery id', async () => {
		apiFetch.mockResolvedValue({ ok: true });

		await postClassicEditorPreference({ id: 42, type: 'gallery' });

		expect(apiFetch).toHaveBeenCalledWith({
			path: '/modula/v2/listing/42/classic-editor-preference',
			method: 'POST',
		});
	});

	it('posts try-beta for the gallery id and receives a draft copy contract (ADR 0023)', async () => {
		apiFetch.mockResolvedValue({
			id: 99,
			editUrl: 'https://example.com/edit/99',
			status: 'draft',
		});

		const response = await postTryBetaGallery({ id: 7, type: 'gallery' });

		expect(apiFetch).toHaveBeenCalledWith({
			path: '/modula/v2/listing/7/try-beta',
			method: 'POST',
		});
		expect(response).toEqual({
			id: 99,
			editUrl: 'https://example.com/edit/99',
			status: 'draft',
		});
	});

	it('posts convert-beta for the gallery id', async () => {
		apiFetch.mockResolvedValue({
			id: 7,
			editUrl: 'https://example.com/edit/7',
		});

		const response = await postConvertBetaGallery({
			id: 7,
			type: 'gallery',
		});

		expect(apiFetch).toHaveBeenCalledWith({
			path: '/modula/v2/listing/7/convert-beta',
			method: 'POST',
		});
		expect(response).toEqual({
			id: 7,
			editUrl: 'https://example.com/edit/7',
		});
	});
});
