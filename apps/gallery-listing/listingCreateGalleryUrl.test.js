import { buildCreateGalleryUrl } from './listingCreateGalleryUrl';

describe('buildCreateGalleryUrl', () => {
	it('adds beta choice and nonce to post-new URL', () => {
		const href = buildCreateGalleryUrl({
			postNewUrl:
				'https://example.com/wp-admin/post-new.php?post_type=modula-gallery',
			queryArg: 'modula_editor',
			createNonce: 'abc123',
			choice: 'beta',
		});

		expect(href).toContain('modula_editor=beta');
		expect(href).toContain('_wpnonce=abc123');
	});

	it('adds classic choice without nonce when omitted', () => {
		const href = buildCreateGalleryUrl({
			postNewUrl:
				'https://example.com/wp-admin/post-new.php?post_type=modula-gallery',
			choice: 'classic',
		});

		expect(href).toContain('modula_editor=classic');
		expect(href).not.toContain('_wpnonce=');
	});
});
