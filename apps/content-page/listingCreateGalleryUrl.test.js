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

	describe('start (New from preset)', () => {
		const postNewUrl =
			'https://example.com/wp-admin/post-new.php?post_type=modula-gallery';

		it('leaves the new editor main click without a preset arg', () => {
			const href = buildCreateGalleryUrl({ postNewUrl, choice: 'beta' });

			expect(href).not.toContain('modula_preset=');
			expect(href).not.toContain('modula_default=');
		});

		it('adds modula_preset=<id> for a new editor preset pick', () => {
			const href = buildCreateGalleryUrl({
				postNewUrl,
				choice: 'beta',
				start: 42,
			});

			expect(new URL(href).searchParams.get('modula_preset')).toBe('42');
			expect(href).not.toContain('modula_default=');
		});

		it('adds modula_preset=blank for a new editor Blank pick', () => {
			const href = buildCreateGalleryUrl({
				postNewUrl,
				choice: 'beta',
				start: 'blank',
			});

			expect(new URL(href).searchParams.get('modula_preset')).toBe(
				'blank'
			);
		});

		it('uses the given preset query arg name', () => {
			const href = buildCreateGalleryUrl({
				postNewUrl,
				choice: 'beta',
				presetQueryArg: 'custom_preset',
				start: 7,
			});

			expect(new URL(href).searchParams.get('custom_preset')).toBe('7');
		});

		it('adds the legacy modula_default=<id> for a classic preset pick', () => {
			const href = buildCreateGalleryUrl({
				postNewUrl,
				choice: 'classic',
				start: 42,
			});

			expect(new URL(href).searchParams.get('modula_default')).toBe('42');
			expect(href).not.toContain('modula_preset=');
		});

		it('keeps classic Blank identical to the classic main click', () => {
			const blank = buildCreateGalleryUrl({
				postNewUrl,
				choice: 'classic',
				start: 'blank',
			});
			const main = buildCreateGalleryUrl({
				postNewUrl,
				choice: 'classic',
			});

			expect(blank).toBe(main);
		});

		it('ignores a start that is not a positive integer or blank', () => {
			const main = buildCreateGalleryUrl({ postNewUrl, choice: 'beta' });

			[0, -3, 1.5, '42', null, {}].forEach((start) => {
				expect(
					buildCreateGalleryUrl({ postNewUrl, choice: 'beta', start })
				).toBe(main);
			});
		});
	});
});
