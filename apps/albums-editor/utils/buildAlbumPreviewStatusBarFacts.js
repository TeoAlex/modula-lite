/**
 * Left-side facts for the album takeover canvas status bar.
 */
import { __, sprintf } from '@wordpress/i18n';

/**
 * @param {{
 *   values?: Record<string, Record<string, unknown>>,
 *   previewViewport?: 'desktop'|'tablet'|'mobile',
 * }} params
 * @return {string[]}
 */
export function buildAlbumPreviewStatusBarFacts({
	values = {},
	previewViewport = 'desktop',
}) {
	const facts = [];
	const albumType = values?.general?.albumType;
	if (typeof albumType === 'string' && albumType) {
		facts.push(
			sprintf(
				/* translators: %s: album grid type slug */
				__('Type: %s', 'modula-pro'),
				albumType.replace(/-/g, ' ')
			)
		);
	}

	const columns = values?.general?.columns;
	if (typeof columns === 'number' && columns > 0) {
		facts.push(
			sprintf(
				/* translators: %d: column count */
				__('%d columns', 'modula-pro'),
				columns
			)
		);
	}

	const viewportLabel =
		previewViewport === 'tablet'
			? __('Tablet viewport', 'modula-pro')
			: previewViewport === 'mobile'
				? __('Mobile viewport', 'modula-pro')
				: __('Desktop viewport', 'modula-pro');
	facts.push(viewportLabel);

	return facts;
}
