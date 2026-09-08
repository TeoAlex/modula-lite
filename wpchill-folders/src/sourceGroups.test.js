/**
 * @jest-environment node
 */

import {
	isSourceGroupView,
	visibleSourceGroups,
} from './sourceGroups';
import {
	ROW_ACTION_SLOT_MEDIA_FOLDER,
	ROW_ACTION_SLOT_REMOTE_PREFIX,
	rowActionEventDetail,
	rowActionsForSlot,
} from './rowActions';

describe('visibleSourceGroups', () => {
	const dummy = [{ id: 'dummy', label: 'Dummy Drive' }];

	it('hides source groups when storage entitlement is off', () => {
		expect(visibleSourceGroups({ storage: false, sourceGroups: dummy })).toEqual(
			[]
		);
		expect(
			visibleSourceGroups({ storage: undefined, sourceGroups: dummy })
		).toEqual([]);
	});

	it('lists registered source groups when storage entitlement is on', () => {
		expect(
			visibleSourceGroups({ storage: true, sourceGroups: dummy })
		).toEqual(dummy);
	});
});

describe('isSourceGroupView', () => {
	const groups = [{ id: 'dummy', label: 'Dummy Drive' }];

	it('recognizes a registered source group id', () => {
		expect(isSourceGroupView('dummy', groups)).toBe(true);
	});

	it('rejects All, Uncategorized, and media folder ids', () => {
		expect(isSourceGroupView('all', groups)).toBe(false);
		expect(isSourceGroupView('uncategorized', groups)).toBe(false);
		expect(isSourceGroupView(12, groups)).toBe(false);
	});
});

describe('rowActionsForSlot', () => {
	const rowActions = {
		media_folder: [{ id: 'dummy-bind', label: 'Dummy bind' }],
		remote_prefix: [{ id: 'dummy-prefix', label: 'Dummy prefix bind' }],
	};

	it('returns host actions for the media folder slot', () => {
		expect(
			rowActionsForSlot(rowActions, ROW_ACTION_SLOT_MEDIA_FOLDER)
		).toEqual([{ id: 'dummy-bind', label: 'Dummy bind' }]);
	});

	it('returns host actions for the remote prefix slot', () => {
		expect(
			rowActionsForSlot(rowActions, ROW_ACTION_SLOT_REMOTE_PREFIX)
		).toEqual([{ id: 'dummy-prefix', label: 'Dummy prefix bind' }]);
	});

	it('returns an empty list when the slot is missing', () => {
		expect(rowActionsForSlot({}, ROW_ACTION_SLOT_MEDIA_FOLDER)).toEqual([]);
		expect(rowActionsForSlot(null, ROW_ACTION_SLOT_MEDIA_FOLDER)).toEqual(
			[]
		);
	});
});

describe('rowActionEventDetail', () => {
	it('describes a host row action without naming a gallery post type', () => {
		expect(
			rowActionEventDetail({
				actionId: 'dummy-bind',
				slot: ROW_ACTION_SLOT_MEDIA_FOLDER,
				targetId: 12,
			})
		).toEqual({
			actionId: 'dummy-bind',
			slot: 'media_folder',
			targetId: 12,
		});
	});
});
