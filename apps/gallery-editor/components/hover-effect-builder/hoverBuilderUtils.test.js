/**
 * Hover builder chip copy: title stays plain; caption keeps visitor HTML.
 */

import {
	chipCaptionPreviewHtml,
	chipPlainPreviewText,
} from './hoverBuilderUtils';

describe('hover builder chip copy', () => {
	it('keeps allowed caption markup for Preview (same as visitor description HTML)', () => {
		expect(chipCaptionPreviewHtml('<strong>html</strong><br />next')).toBe(
			'<strong>html</strong><br />next'
		);
	});

	it('normalizes object caption payloads without stripping tags', () => {
		expect(
			chipCaptionPreviewHtml({
				rendered: '<strong>html</strong>',
			})
		).toBe('<strong>html</strong>');
	});

	it('strips tags from title chip plain text', () => {
		expect(chipPlainPreviewText('<strong>html</strong>')).toBe('html');
	});
});
