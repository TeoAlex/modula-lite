/**
 * Seam: image metadata autosave pause + do not clobber focused title/caption.
 *
 * @jest-environment node
 */

import {
	IMAGE_METADATA_AUTOSAVE_MS,
	focusedImageMetadataProtectedFieldName,
	mergeImageMetadataSnapshotPreservingLocalProtected,
	shouldApplyImageMetadataExternalReset,
} from './imageMetadataAutosavePolicy';

describe('image metadata autosave policy', () => {
	it('waits at least a second after the last keystroke before persisting', () => {
		expect(IMAGE_METADATA_AUTOSAVE_MS).toBeGreaterThanOrEqual(1000);
	});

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

	it('does not apply a save or media snapshot while title or caption is focused', () => {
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

	it('does not apply an older snapshot over newer local title or caption', () => {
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

	it('keeps local title and caption when merging a stale save snapshot', () => {
		expect(
			mergeImageMetadataSnapshotPreservingLocalProtected({
				currentValues: {
					title: 'Hello world',
					description: 'A nice caption',
					alt: 'old alt',
				},
				incomingValues: {
					title: 'Hello',
					description: 'A nice',
					alt: 'new alt',
				},
			})
		).toEqual({
			title: 'Hello world',
			description: 'A nice caption',
			alt: 'new alt',
		});
	});
});
