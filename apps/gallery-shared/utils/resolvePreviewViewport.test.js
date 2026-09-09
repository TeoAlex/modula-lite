/**
 * Seam: Custom grid column-flow vs editable pack.
 *
 * @package
 */

import { SETTINGS_EDITOR_PREVIEW } from './displayContext';
import { shouldCustomGridUseColumnFlow } from './resolvePreviewViewport';

const editorMeta = { displayContext: SETTINGS_EDITOR_PREVIEW };
const visitorMeta = {};

/**
 * @param {string|undefined} previewViewport
 * @param {boolean}          responsive
 * @return {Object} Custom-grid config for a column-flow case.
 */
function customGridConfig(previewViewport, responsive = true) {
	const config = {
		type: 'custom-grid',
		enableResponsive: responsive ? 1 : 0,
	};
	if (previewViewport) {
		config.previewViewport = previewViewport;
	}
	return config;
}

describe('shouldCustomGridUseColumnFlow', () => {
	it.each([
		[
			'settings-editor desktop + responsive + 389px pane is not column-flow',
			customGridConfig('desktop'),
			editorMeta,
			389,
			false,
		],
		[
			'settings-editor missing viewport + 389px pane is not column-flow',
			customGridConfig(undefined),
			editorMeta,
			389,
			false,
		],
		[
			'settings-editor tablet is column-flow',
			customGridConfig('tablet'),
			editorMeta,
			1200,
			true,
		],
		[
			'settings-editor mobile is column-flow',
			customGridConfig('mobile'),
			editorMeta,
			1200,
			true,
		],
		[
			'visitor responsive + narrow width is column-flow',
			customGridConfig(undefined),
			visitorMeta,
			389,
			true,
		],
		[
			'visitor responsive off is not column-flow',
			customGridConfig(undefined, false),
			visitorMeta,
			389,
			false,
		],
		[
			'visitor responsive + desktop width is not column-flow',
			customGridConfig(undefined),
			visitorMeta,
			1200,
			false,
		],
	])('%s', (_name, config, metadata, width, expected) => {
		expect(shouldCustomGridUseColumnFlow(config, metadata, width)).toBe(
			expected
		);
	});
});
