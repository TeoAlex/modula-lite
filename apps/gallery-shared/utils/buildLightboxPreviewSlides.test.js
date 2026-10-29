/*
 * Seam: the lightbox caption's description is caption HTML, as on grid tiles
 * and the classic lightbox (`data-caption`); the title stays escaped.
 *
 * @jest-environment jsdom
 */
import { buildLightboxPreviewCaption } from './buildLightboxPreviewSlides';

const SHOW_BOTH = { showTitle: '1', showCaption: '1' };

describe('buildLightboxPreviewCaption', () => {
	it('keeps the links of a linked description', () => {
		const caption = buildLightboxPreviewCaption(
			{
				title: 'Sea',
				description:
					'Photo by <a href="https://unsplash.com/@x" target="_blank">Name</a>',
			},
			SHOW_BOTH
		);
		expect(caption).toBe(
			'<span class="modula-caption-title">Sea</span><br>' +
				'<span class="modula-caption-description">Photo by <a href="https://unsplash.com/@x" target="_blank">Name</a></span>'
		);
	});

	it('drops script and event handlers from the description', () => {
		const caption = buildLightboxPreviewCaption(
			{
				description:
					'Hi<script>window.pwned = 1</script><img src="x" onerror="window.pwned = 1">',
			},
			SHOW_BOTH
		);
		expect(caption).not.toMatch(/<script/i);
		expect(caption).not.toMatch(/onerror/i);
		expect(caption).toContain('Hi');
	});

	it('escapes the title', () => {
		const caption = buildLightboxPreviewCaption(
			{ title: '<b>Sea</b> & "sky"' },
			SHOW_BOTH
		);
		expect(caption).toBe(
			'<span class="modula-caption-title">&lt;b&gt;Sea&lt;/b&gt; &amp; &quot;sky&quot;</span>'
		);
	});
});
