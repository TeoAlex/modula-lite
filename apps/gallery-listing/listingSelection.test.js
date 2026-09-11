/**
 * Seam: listing selection policy (eligibility / lock / select-all).
 *
 * @jest-environment node
 */

import {
	applyListingSelectionChange,
	canUseListingSelectAll,
	getListingSelectionIncompatibleNotice,
	getListingSelectionLockedType,
	isListingRowSelectable,
	listingSelectionItemId,
} from './listingSelection';

/**
 * @param {Record<string, unknown>} [overrides]
 */
function row(overrides = {}) {
	return {
		id: 10,
		type: 'gallery',
		status: 'publish',
		canEdit: true,
		canDelete: true,
		...overrides,
	};
}

describe('listingSelectionItemId', () => {
	it('matches DataViews getItemId for gallery and album rows', () => {
		expect(listingSelectionItemId(row({ id: 3, type: 'gallery' }))).toBe(
			'gallery-3'
		);
		expect(listingSelectionItemId(row({ id: 9, type: 'album' }))).toBe(
			'album-9'
		);
	});
});

describe('isListingRowSelectable', () => {
	it('allows live rows the admin can edit or delete', () => {
		expect(isListingRowSelectable(row())).toBe(true);
		expect(isListingRowSelectable(row({ canDelete: false }))).toBe(true);
		expect(isListingRowSelectable(row({ canEdit: false }))).toBe(true);
	});

	it('rejects live rows the admin cannot edit or delete', () => {
		expect(
			isListingRowSelectable(row({ canEdit: false, canDelete: false }))
		).toBe(false);
	});

	it('allows trash rows the admin can restore or permanently delete', () => {
		expect(
			isListingRowSelectable(row({ status: 'trash', canDelete: false }))
		).toBe(true);
		expect(
			isListingRowSelectable(row({ status: 'trash', canEdit: false }))
		).toBe(true);
	});

	it('rejects trash rows the admin cannot restore or delete', () => {
		expect(
			isListingRowSelectable(
				row({ status: 'trash', canEdit: false, canDelete: false })
			)
		).toBe(false);
	});

	it('rejects unknown or empty items', () => {
		expect(isListingRowSelectable(row({ type: 'preset' }))).toBe(false);
		expect(isListingRowSelectable(null)).toBe(false);
		expect(isListingRowSelectable(undefined)).toBe(false);
	});
});

describe('getListingSelectionLockedType', () => {
	it('is null when selection is empty', () => {
		expect(getListingSelectionLockedType([], [row()])).toBe(null);
	});

	it('locks to the type of the first selected row', () => {
		const gallery = row({ id: 1, type: 'gallery' });
		const album = row({ id: 2, type: 'album' });
		expect(
			getListingSelectionLockedType(['gallery-1'], [gallery, album])
		).toBe('gallery');
		expect(
			getListingSelectionLockedType(['album-2'], [gallery, album])
		).toBe('album');
	});
});

describe('canUseListingSelectAll', () => {
	it('is false on a mixed unlocked page', () => {
		expect(
			canUseListingSelectAll(
				[
					row({ id: 1, type: 'gallery' }),
					row({ id: 2, type: 'album' }),
				],
				null
			)
		).toBe(false);
	});

	it('is true once a type is locked on a mixed page', () => {
		expect(
			canUseListingSelectAll(
				[
					row({ id: 1, type: 'gallery' }),
					row({ id: 2, type: 'album' }),
				],
				'gallery'
			)
		).toBe(true);
	});

	it('is true on a homogeneous page even when unlocked', () => {
		expect(
			canUseListingSelectAll(
				[
					row({ id: 1, type: 'gallery' }),
					row({ id: 2, type: 'gallery' }),
				],
				null
			)
		).toBe(true);
	});

	it('ignores non-selectable rows when judging mixed pages', () => {
		expect(
			canUseListingSelectAll(
				[
					row({ id: 1, type: 'gallery' }),
					row({
						id: 2,
						type: 'album',
						canEdit: false,
						canDelete: false,
					}),
				],
				null
			)
		).toBe(true);
	});
});

describe('applyListingSelectionChange', () => {
	const page = [
		row({ id: 1, type: 'gallery' }),
		row({ id: 2, type: 'album' }),
		row({ id: 3, type: 'gallery' }),
		row({
			id: 4,
			type: 'gallery',
			canEdit: false,
			canDelete: false,
		}),
	];

	it('accepts the first check and locks that type', () => {
		expect(
			applyListingSelectionChange({
				currentSelection: [],
				nextSelection: ['gallery-1'],
				pageRows: page,
			})
		).toEqual({
			selection: ['gallery-1'],
			notice: null,
		});
	});

	it('keeps adding rows of the locked type', () => {
		expect(
			applyListingSelectionChange({
				currentSelection: ['gallery-1'],
				nextSelection: ['gallery-1', 'gallery-3'],
				pageRows: page,
			})
		).toEqual({
			selection: ['gallery-1', 'gallery-3'],
			notice: null,
		});
	});

	it('refuses an incompatible check and keeps the current selection', () => {
		expect(
			applyListingSelectionChange({
				currentSelection: ['gallery-1'],
				nextSelection: ['gallery-1', 'album-2'],
				pageRows: page,
			})
		).toEqual({
			selection: ['gallery-1'],
			notice: getListingSelectionIncompatibleNotice(),
		});
	});

	it('drops non-selectable ids from the next selection', () => {
		expect(
			applyListingSelectionChange({
				currentSelection: [],
				nextSelection: ['gallery-1', 'gallery-4'],
				pageRows: page,
			})
		).toEqual({
			selection: ['gallery-1'],
			notice: null,
		});
	});

	it('select-all with a locked type keeps only that type on the page', () => {
		expect(
			applyListingSelectionChange({
				currentSelection: ['gallery-1'],
				nextSelection: [
					'gallery-1',
					'album-2',
					'gallery-3',
					'gallery-4',
				],
				pageRows: page,
			})
		).toEqual({
			selection: ['gallery-1', 'gallery-3'],
			notice: null,
		});
	});

	it('clears the selection when next is empty', () => {
		expect(
			applyListingSelectionChange({
				currentSelection: ['gallery-1', 'gallery-3'],
				nextSelection: [],
				pageRows: page,
			})
		).toEqual({
			selection: [],
			notice: null,
		});
	});
});

describe('getListingSelectionIncompatibleNotice', () => {
	it('explains that galleries and albums cannot mix', () => {
		expect(getListingSelectionIncompatibleNotice()).toBe(
			'Select galleries or albums, not both.'
		);
	});
});
