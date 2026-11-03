/**
 * Seam: listing row hover actions eligibility and order.
 *
 * @jest-environment node
 */

import { getListingRowHoverActions } from './listingHoverActions';

/**
 * @param {Record<string, unknown>} [overrides]
 */
function row(overrides = {}) {
	return {
		id: 10,
		type: 'gallery',
		status: 'publish',
		editUrl: '/wp-admin/post.php?post=10&action=edit',
		canEdit: true,
		canDelete: true,
		...overrides,
	};
}

describe('getListingRowHoverActions', () => {
	it('returns Edit | Quick Edit | Duplicate | Bulk Editor | Trash for entitled live gallery rows', () => {
		expect(
			getListingRowHoverActions(row(), { canUseBulkEditor: true }).map(
				(action) => action.id
			)
		).toEqual(['edit', 'quick-edit', 'duplicate', 'bulk-editor', 'trash']);
	});

	it('returns Edit | Quick Edit | Duplicate | Trash for live album rows (never Bulk Editor)', () => {
		expect(
			getListingRowHoverActions(row({ type: 'album' }), {
				canUseBulkEditor: true,
			}).map((action) => action.id)
		).toEqual(['edit', 'quick-edit', 'duplicate', 'trash']);
	});

	it('hides Bulk Editor when not entitled', () => {
		expect(
			getListingRowHoverActions(row(), { canUseBulkEditor: false }).map(
				(action) => action.id
			)
		).toEqual(['edit', 'quick-edit', 'duplicate', 'trash']);
		expect(
			getListingRowHoverActions(row()).map((action) => action.id)
		).toEqual(['edit', 'quick-edit', 'duplicate', 'trash']);
	});

	it('never includes Apply preset on hover (⋮ / bulk only)', () => {
		const live = getListingRowHoverActions(row(), {
			canUseBulkEditor: true,
		}).map((action) => action.id);
		const album = getListingRowHoverActions(row({ type: 'album' }), {
			canUseBulkEditor: true,
		}).map((action) => action.id);
		const trash = getListingRowHoverActions(row({ status: 'trash' })).map(
			(action) => action.id
		);
		expect(live).not.toContain('apply-preset');
		expect(album).not.toContain('apply-preset');
		expect(trash).not.toContain('apply-preset');
	});

	it('never includes Restore classic editor on hover (⋮ only)', () => {
		const live = getListingRowHoverActions(
			row({ isBeta: true, hasClassicSettingsBackup: true }),
			{ canUseBulkEditor: true }
		).map((action) => action.id);
		expect(live).not.toContain('restore-classic-editor');
	});

	it('uses short classic hover labels including Duplicate', () => {
		const actions = getListingRowHoverActions(row(), {
			canUseBulkEditor: true,
		});
		expect(actions.map((action) => action.label)).toEqual([
			'Edit',
			'Quick Edit',
			'Duplicate',
			'Bulk Editor',
			'Trash',
		]);
	});

	it('uses the short Duplicate label for albums (not Duplicate album)', () => {
		const duplicate = getListingRowHoverActions(
			row({ type: 'album' })
		).find((action) => action.id === 'duplicate');
		expect(duplicate?.label).toBe('Duplicate');
	});

	it('marks Trash as destructive', () => {
		const trash = getListingRowHoverActions(row()).find(
			(action) => action.id === 'trash'
		);
		expect(trash?.isDestructive).toBe(true);
	});

	it('returns Restore | Delete permanently for trash rows', () => {
		expect(
			getListingRowHoverActions(row({ status: 'trash' })).map(
				(action) => action.id
			)
		).toEqual(['restore', 'delete-permanently']);
	});

	it('uses Restore and Delete permanently labels on trash rows', () => {
		const actions = getListingRowHoverActions(row({ status: 'trash' }));
		expect(actions.map((action) => action.label)).toEqual([
			'Restore',
			'Delete permanently',
		]);
		expect(
			actions.find((action) => action.id === 'delete-permanently')
				?.isDestructive
		).toBe(true);
	});

	it('omits Restore when the admin cannot edit a trash row', () => {
		expect(
			getListingRowHoverActions(
				row({ status: 'trash', canEdit: false })
			).map((action) => action.id)
		).toEqual(['delete-permanently']);
	});

	it('omits Delete permanently when the admin cannot delete a trash row', () => {
		expect(
			getListingRowHoverActions(
				row({ status: 'trash', canDelete: false })
			).map((action) => action.id)
		).toEqual(['restore']);
	});

	it('returns no hover actions for trash rows the admin cannot restore or delete', () => {
		expect(
			getListingRowHoverActions(
				row({ status: 'trash', canEdit: false, canDelete: false })
			)
		).toEqual([]);
	});

	it('omits Edit and Duplicate when there is no edit URL', () => {
		expect(
			getListingRowHoverActions(row({ editUrl: '' })).map(
				(action) => action.id
			)
		).toEqual(['quick-edit', 'trash']);
	});

	it('omits Quick Edit and Bulk Editor when the admin cannot edit', () => {
		expect(
			getListingRowHoverActions(row({ canEdit: false }), {
				canUseBulkEditor: true,
			}).map((action) => action.id)
		).toEqual(['edit', 'duplicate', 'trash']);
	});

	it('omits Trash when the admin cannot delete', () => {
		expect(
			getListingRowHoverActions(row({ canDelete: false }), {
				canUseBulkEditor: true,
			}).map((action) => action.id)
		).toEqual(['edit', 'quick-edit', 'duplicate', 'bulk-editor']);
	});

	it('never includes Duplicate on trash rows', () => {
		expect(
			getListingRowHoverActions(row({ status: 'trash' })).map(
				(action) => action.id
			)
		).not.toContain('duplicate');
	});

	it('adds Save as preset before Trash as the Lite upsell on live rows', () => {
		const actions = getListingRowHoverActions(row({ type: 'album' }), {
			showSaveAsPresetUpsell: true,
		});
		expect(actions.map((action) => action.id)).toEqual([
			'edit',
			'quick-edit',
			'duplicate',
			'save-as-preset',
			'trash',
		]);
		expect(
			actions.find((action) => action.id === 'save-as-preset')
		).toEqual({
			id: 'save-as-preset',
			label: 'Save as preset',
			isUpsell: true,
		});
	});

	it('keeps Save as preset off Pro, trash rows and rows the admin cannot edit', () => {
		const ids = (item, options) =>
			getListingRowHoverActions(item, options).map((action) => action.id);
		expect(ids(row())).not.toContain('save-as-preset');
		expect(
			ids(row({ status: 'trash' }), { showSaveAsPresetUpsell: true })
		).not.toContain('save-as-preset');
		expect(
			ids(row({ canEdit: false }), { showSaveAsPresetUpsell: true })
		).not.toContain('save-as-preset');
	});

	it('returns an empty list for unknown or empty items', () => {
		expect(getListingRowHoverActions(row({ type: 'preset' }))).toEqual([]);
		expect(getListingRowHoverActions(null)).toEqual([]);
		expect(getListingRowHoverActions(undefined)).toEqual([]);
	});
});
