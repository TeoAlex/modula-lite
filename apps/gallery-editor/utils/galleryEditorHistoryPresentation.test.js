/**
 * Seam: gallery editor history popover presentation — diffs, relative time, groups.
 *
 * @jest-environment node
 */

import * as formSchema from '../data/formSchema';
import {
	buildSettingsHistoryChange,
	formatHistoryRelativeTime,
	groupHistoryTimelineEntries,
} from './galleryEditorHistoryPresentation';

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

describe('formatHistoryRelativeTime', () => {
	const now = Date.UTC(2026, 8, 22, 12, 0, 0);

	it('freezes relative wording against the supplied now', () => {
		expect(formatHistoryRelativeTime(now - 30_000, now)).toMatch(
			/second|just now/i
		);
		expect(formatHistoryRelativeTime(now - 5 * 60_000, now)).toMatch(
			/5 minute/i
		);
	});
});

describe('groupHistoryTimelineEntries', () => {
	const now = Date.UTC(2026, 8, 22, 12, 0, 0);

	it('groups Just now (< 2 minutes) and Earlier · HH:mm buckets in past → current → future order', () => {
		const earlier = now - 10 * 60_000;
		const groups = groupHistoryTimelineEntries(
			[
				{
					index: 0,
					committedAt: earlier,
					label: 'Older',
					position: 'past',
				},
				{
					index: 1,
					committedAt: now - 30_000,
					label: 'Recent',
					position: 'current',
				},
			],
			now
		);

		expect(groups).toHaveLength(2);
		expect(groups[0].key).toMatch(/^earlier-/);
		expect(groups[0].entries.map((e) => e.index)).toEqual([0]);
		expect(groups[1].key).toBe('just-now');
		expect(groups[1].entries.map((e) => e.index)).toEqual([1]);
		expect(groups[0].heading).toMatch(/earlier/i);
		expect(groups[1].heading).toMatch(/just now/i);
	});

	it('keeps stack order (past → current → future) within a group', () => {
		const groups = groupHistoryTimelineEntries(
			[
				{
					index: 0,
					committedAt: now - 20_000,
					label: 'A',
					position: 'past',
				},
				{
					index: 1,
					committedAt: now - 10_000,
					label: 'B',
					position: 'current',
				},
				{
					index: 2,
					committedAt: now - 5_000,
					label: 'C',
					position: 'future',
				},
			],
			now
		);

		expect(groups).toHaveLength(1);
		expect(groups[0].entries.map((e) => e.index)).toEqual([0, 1, 2]);
	});
});
