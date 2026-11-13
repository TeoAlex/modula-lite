/**
 * Seam: a WP media response must not clobber a focused or edited title or
 * caption in the Image panel. The first-hydration merge is covered through
 * the hook in `form/useImageMetadataForm.test.js`.
 *
 * @jest-environment node
 */

import {
	focusedImageMetadataProtectedFieldName,
	shouldApplyImageMetadataExternalReset,
} from './imageMetadataMediaHydration';

describe('image metadata media hydration guard', () => {
	it('treats title and caption inputs as protected fields', () => {
		expect(
			focusedImageMetadataProtectedFieldName({
				id: 'modula-item-edit-title',
				getAttribute: () => null,
			})
		).toBe('title');
		expect(
			focusedImageMetadataProtectedFieldName({
				id: 'modula-item-edit-caption',
				getAttribute: () => null,
			})
		).toBe('description');
	});

	it('treats classic caption editor ids (textarea and TinyMCE iframe) as protected', () => {
		expect(
			focusedImageMetadataProtectedFieldName({
				id: 'modula-img-meta-caption-0-42',
				getAttribute: () => null,
			})
		).toBe('description');
		expect(
			focusedImageMetadataProtectedFieldName({
				id: 'modula-img-meta-caption-0-42_ifr',
				getAttribute: () => null,
			})
		).toBe('description');
	});

	it('does not apply a media snapshot while title or caption is focused', () => {
		expect(
			shouldApplyImageMetadataExternalReset({
				focusedProtectedKey: 'title',
				currentValues: { title: 'Hel', description: '' },
				incomingValues: { title: 'Hel', description: '' },
			})
		).toBe(false);
		expect(
			shouldApplyImageMetadataExternalReset({
				focusedProtectedKey: 'description',
				currentValues: { title: '', description: 'A nic' },
				incomingValues: { title: '', description: 'A nic' },
			})
		).toBe(false);
	});

	it('does not apply a media snapshot over different local title or caption', () => {
		expect(
			shouldApplyImageMetadataExternalReset({
				focusedProtectedKey: null,
				currentValues: {
					title: 'Hello world',
					description: 'A nice caption',
				},
				incomingValues: {
					title: 'Hello',
					description: 'A nice',
				},
			})
		).toBe(false);
	});

	it('allows a matching snapshot when the fields are not focused', () => {
		expect(
			shouldApplyImageMetadataExternalReset({
				focusedProtectedKey: null,
				currentValues: {
					title: 'Hello world',
					description: 'A nice caption',
				},
				incomingValues: {
					title: 'Hello world',
					description: 'A nice caption',
				},
			})
		).toBe(true);
	});
});
