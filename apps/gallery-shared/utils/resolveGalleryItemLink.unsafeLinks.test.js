/**
 * Seam: an item link with an unsafe scheme never becomes the tile href.
 *
 * @package
 */

import { resolveGalleryItemLink } from './resolveGalleryItemLink';

const UNSAFE_LINKS = [
	'javascript:alert(document.domain)',
	'JavaScript:alert(1)',
	' \tjavascript:alert(1)',
	'java\tscript:alert(1)',
	'data:text/html,<script>alert(1)</script>',
	'vbscript:msgbox(1)',
];

describe('resolveGalleryItemLink with unsafe item links', () => {
	it.each(UNSAFE_LINKS)(
		'external-url treats %j as no custom link',
		(link) => {
			const withLink = resolveGalleryItemLink(
				{
					link,
					linkAttributes: {
						href: 'https://site.test/?attachment_id=7',
					},
				},
				{ lightbox: 'external-url' }
			);
			const withoutLink = resolveGalleryItemLink(
				{
					linkAttributes: {
						href: 'https://site.test/?attachment_id=7',
					},
				},
				{ lightbox: 'external-url' }
			);

			expect(withLink).toEqual(withoutLink);
		}
	);

	it.each(UNSAFE_LINKS)(
		'external-url drops %j coming from the PHP link attributes',
		(href) => {
			const result = resolveGalleryItemLink(
				{ linkAttributes: { href } },
				{ lightbox: 'external-url' }
			);

			expect(result).toEqual({
				showLink: false,
				href: '',
				isSimpleLink: false,
			});
		}
	);

	it.each(UNSAFE_LINKS)(
		'lightbox-prefer-url opens the lightbox for %j',
		(link) => {
			const result = resolveGalleryItemLink(
				{ link, url: 'https://cdn.site.test/full.jpg' },
				{ lightbox: 'lightbox-prefer-url' }
			);

			expect(result.isSimpleLink).toBe(false);
			expect(result.href).toBe('https://cdn.site.test/full.jpg');
		}
	);

	it.each([
		'https://example.com/a?b=1&c=2',
		'mailto:a@b.c',
		'tel:+123',
		'/relative/path',
	])('external-url keeps the safe link %j', (link) => {
		const result = resolveGalleryItemLink(
			{ link },
			{ lightbox: 'external-url' }
		);

		expect(result.href).toBe(link);
		expect(result.isSimpleLink).toBe(true);
	});
});
