/* eslint-env jest */
/**
 * Seam: history values read like the control the user changed.
 *
 * wp-scripts test-unit-js apps/gallery-editor/utils/defaultsFieldDisplay.test.js --watchAll=false
 *
 * @jest-environment node
 */

import { formatDefaultsFieldValue } from './defaultsFieldDisplay';
import { describeSettingsChange } from './describeSettingsChange';
import { buildSettingsHistoryChange } from './galleryEditorHistoryPresentation';

describe('inverted "Show" toggles over stored hide flags', () => {
	it('formats a stored hide flag as the toggle state', () => {
		expect(formatDefaultsFieldValue('captions', 'hideTitle', true)).toBe(
			'Off'
		);
		expect(
			formatDefaultsFieldValue('captions', 'hideDescription', false)
		).toBe('On');
		expect(
			formatDefaultsFieldValue('captions', 'hideGalleryTitle', true)
		).toBe('Off');
	});

	it('keeps plain toggles as stored', () => {
		expect(formatDefaultsFieldValue('general', 'shuffle', true)).toBe('On');
		expect(formatDefaultsFieldValue('general', 'shuffle', false)).toBe(
			'Off'
		);
	});

	it('reads "Show image title: On → Off" in the history timeline', () => {
		expect(
			buildSettingsHistoryChange(
				{ captions: { hideTitle: false } },
				{ captions: { hideTitle: true } }
			)
		).toEqual({
			mode: 'single',
			fieldLabel: 'Show image title',
			from: { kind: 'text', text: 'On' },
			to: { kind: 'text', text: 'Off' },
		});
	});

	it('reads "Show image title → off" in the undo step label', () => {
		expect(
			describeSettingsChange(
				{ captions: { hideTitle: false } },
				{ captions: { hideTitle: true } }
			)
		).toBe('Show image title → off');
		expect(
			describeSettingsChange(
				{ general: { shuffle: false } },
				{ general: { shuffle: true } }
			)
		).toBe('Different order on every visit → on');
	});
});
