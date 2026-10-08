/**
 * Seam: gallery editor history popover presentation — settings diffs.
 *
 * @jest-environment node
 */

import * as formSchema from '../data/formSchema';
import { buildSettingsHistoryChange } from './galleryEditorHistoryPresentation';

describe('buildSettingsHistoryChange', () => {
	it('exposes single-field from → to for one settings diff', () => {
		expect(
			buildSettingsHistoryChange(
				{ general: { columns: 3 } },
				{ general: { columns: 5 } }
			)
		).toEqual({
			mode: 'single',
			fieldLabel: 'columns',
			from: { kind: 'text', text: '3' },
			to: { kind: 'text', text: '5' },
		});
	});

	it('aggregates multi-field commits into one change', () => {
		expect(
			buildSettingsHistoryChange(
				{ general: { columns: 3, width: '100%' } },
				{ general: { columns: 5, width: '80%' } }
			)
		).toEqual({
			mode: 'multi',
			count: 2,
		});
	});

	it('returns null when nothing changed', () => {
		expect(
			buildSettingsHistoryChange(
				{ general: { columns: 3 } },
				{ general: { columns: 3 } }
			)
		).toBe(null);
	});

	it('uses color swatches when the field control kind is color', () => {
		const spy = jest
			.spyOn(formSchema, 'getEnrichedFieldByGroupedPath')
			.mockReturnValue({
				groupId: 'style',
				field: {
					control: { kind: 'color' },
					label: 'Overlay',
				},
			});
		expect(
			buildSettingsHistoryChange(
				{ style: { overlayColor: '#111111' } },
				{ style: { overlayColor: '#abcdef' } }
			)
		).toEqual({
			mode: 'single',
			fieldLabel: 'Overlay',
			from: { kind: 'color', color: '#111111' },
			to: { kind: 'color', color: '#abcdef' },
		});
		spy.mockRestore();
	});
});
