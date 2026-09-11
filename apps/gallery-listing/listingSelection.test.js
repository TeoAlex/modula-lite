/**
 * Seam: listing selection policy (eligibility / lock / select-all).
 *
 * @jest-environment node
 */

import {
	applyListingSelectionChange,
	getListingSelectAllChooserOptions,
	getListingSelectionIncompatibleNotice,
	getListingSelectionLockedType,
	getListingSelectionMode,
	isListingRowSelectable,
	isListingSelectionCheckboxTarget,
	listingSelectionItemId,
	resolveListingSelectionChange,
	selectListingRowsByChoice,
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

describe('isListingSelectionCheckboxTarget', () => {
	it('accepts targets inside the DataViews checkbox column', () => {
		const column = {
			closest: (selector) =>
				selector === '.dataviews-view-table__checkbox-column'
					? column
					: null,
		};
		expect(isListingSelectionCheckboxTarget(column)).toBe(true);
	});

	it('accepts targets inside the selection checkbox control', () => {
		const control = {
			closest: (selector) =>
				selector === '.dataviews-selection-checkbox' ? control : null,
		};
		expect(isListingSelectionCheckboxTarget(control)).toBe(true);
	});

	it('rejects row body / hover action targets', () => {
		const cell = {
			closest: () => null,
		};
		expect(isListingSelectionCheckboxTarget(cell)).toBe(false);
		expect(isListingSelectionCheckboxTarget(null)).toBe(false);
	});
});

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

describe('getListingSelectionMode', () => {
	it('is null when empty, gallery/album when homogeneous, mixed when both', () => {
		const page = [
			row({ id: 1, type: 'gallery' }),
			row({ id: 2, type: 'album' }),
		];
		expect(getListingSelectionMode([], page)).toBe(null);
		expect(getListingSelectionMode(['gallery-1'], page)).toBe('gallery');
		expect(getListingSelectionMode(['album-2'], page)).toBe('album');
		expect(getListingSelectionMode(['gallery-1', 'album-2'], page)).toBe(
			'mixed'
		);
	});
});

describe('getListingSelectAllChooserOptions', () => {
	it('is empty on a homogeneous page (no chooser)', () => {
		expect(
			getListingSelectAllChooserOptions([
				row({ id: 1, type: 'gallery' }),
				row({ id: 2, type: 'gallery' }),
			])
		).toEqual([]);
	});

	it('offers present types plus All on a mixed page', () => {
		expect(
			getListingSelectAllChooserOptions([
				row({ id: 1, type: 'gallery' }),
				row({ id: 2, type: 'album' }),
			])
		).toEqual(['gallery', 'album', 'all']);
	});

	it('omits types with no selectable rows', () => {
		expect(
			getListingSelectAllChooserOptions([
				row({ id: 1, type: 'gallery' }),
				row({
					id: 2,
					type: 'album',
					canEdit: false,
					canDelete: false,
				}),
			])
		).toEqual([]);
	});
});

describe('selectListingRowsByChoice', () => {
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

	it('selects all selectable galleries, albums, or both', () => {
		expect(selectListingRowsByChoice('gallery', page)).toEqual([
			'gallery-1',
			'gallery-3',
		]);
		expect(selectListingRowsByChoice('album', page)).toEqual(['album-2']);
		expect(selectListingRowsByChoice('all', page)).toEqual([
			'gallery-1',
			'album-2',
			'gallery-3',
		]);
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

	it('lets a mixed selection shrink without re-locking to one type', () => {
		expect(
			applyListingSelectionChange({
				currentSelection: ['gallery-1', 'album-2', 'gallery-3'],
				nextSelection: ['gallery-1', 'album-2'],
				pageRows: page,
			})
		).toEqual({
			selection: ['gallery-1', 'album-2'],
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

describe('resolveListingSelectionChange', () => {
	const mixedPage = [
		row({ id: 1, type: 'gallery' }),
		row({ id: 2, type: 'album' }),
		row({ id: 3, type: 'gallery' }),
	];
	const galleryPage = [
		row({ id: 1, type: 'gallery' }),
		row({ id: 3, type: 'gallery' }),
	];

	it('clears when next is empty', () => {
		expect(
			resolveListingSelectionChange({
				currentSelection: ['gallery-1'],
				nextSelection: [],
				pageRows: mixedPage,
			})
		).toEqual({
			selection: [],
			notice: null,
			chooserOptions: null,
		});
	});

	it('clears when a non-empty selection receives a select-all proposal', () => {
		expect(
			resolveListingSelectionChange({
				currentSelection: ['gallery-1'],
				nextSelection: ['gallery-1', 'album-2', 'gallery-3'],
				pageRows: mixedPage,
			})
		).toEqual({
			selection: [],
			notice: null,
			chooserOptions: null,
		});
	});

	it('opens the chooser on empty mixed select-all without changing selection', () => {
		expect(
			resolveListingSelectionChange({
				currentSelection: [],
				nextSelection: ['gallery-1', 'album-2', 'gallery-3'],
				pageRows: mixedPage,
			})
		).toEqual({
			selection: [],
			notice: null,
			chooserOptions: ['gallery', 'album', 'all'],
		});
	});

	it('selects the only type on empty homogeneous select-all', () => {
		expect(
			resolveListingSelectionChange({
				currentSelection: [],
				nextSelection: ['gallery-1', 'gallery-3'],
				pageRows: galleryPage,
			})
		).toEqual({
			selection: ['gallery-1', 'gallery-3'],
			notice: null,
			chooserOptions: null,
		});
	});

	it('delegates single-row checks to the type-lock policy', () => {
		expect(
			resolveListingSelectionChange({
				currentSelection: ['gallery-1'],
				nextSelection: ['gallery-1', 'album-2'],
				pageRows: mixedPage,
			})
		).toEqual({
			selection: ['gallery-1'],
			notice: getListingSelectionIncompatibleNotice(),
			chooserOptions: null,
		});
	});
});

describe('getListingSelectionIncompatibleNotice', () => {
	it('explains that galleries and albums cannot mix via row checks', () => {
		expect(getListingSelectionIncompatibleNotice()).toBe(
			'Select galleries or albums, not both.'
		);
	});
});
