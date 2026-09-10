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
	it('returns Edit | Quick Edit | Bulk Editor | Trash for entitled live gallery rows', () => {
		expect(
			getListingRowHoverActions(row(), { canUseBulkEditor: true }).map(
				(action) => action.id
			)
		).toEqual(['edit', 'quick-edit', 'bulk-editor', 'trash']);
	});

	it('returns Edit | Quick Edit | Trash for live album rows (never Bulk Editor)', () => {
		expect(
			getListingRowHoverActions(row({ type: 'album' }), {
				canUseBulkEditor: true,
			}).map((action) => action.id)
		).toEqual(['edit', 'quick-edit', 'trash']);
	});

	it('hides Bulk Editor when not entitled', () => {
		expect(
			getListingRowHoverActions(row(), { canUseBulkEditor: false }).map(
				(action) => action.id
			)
		).toEqual(['edit', 'quick-edit', 'trash']);
		expect(
			getListingRowHoverActions(row()).map((action) => action.id)
		).toEqual(['edit', 'quick-edit', 'trash']);
	});

	it('uses short classic hover labels', () => {
		const actions = getListingRowHoverActions(row(), {
			canUseBulkEditor: true,
		});
		expect(actions.map((action) => action.label)).toEqual([
			'Edit',
			'Quick Edit',
			'Bulk Editor',
			'Trash',
		]);
	});

	it('marks Trash as destructive', () => {
		const trash = getListingRowHoverActions(row()).find(
			(action) => action.id === 'trash'
		);
		expect(trash?.isDestructive).toBe(true);
	});

	it('returns no hover actions for trash rows', () => {
		expect(getListingRowHoverActions(row({ status: 'trash' }))).toEqual([]);
	});

	it('omits Edit when there is no edit URL', () => {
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
		).toEqual(['edit', 'trash']);
	});

	it('omits Trash when the admin cannot delete', () => {
		expect(
			getListingRowHoverActions(row({ canDelete: false }), {
				canUseBulkEditor: true,
			}).map((action) => action.id)
		).toEqual(['edit', 'quick-edit', 'bulk-editor']);
	});

	it('returns an empty list for unknown or empty items', () => {
		expect(getListingRowHoverActions(row({ type: 'preset' }))).toEqual([]);
		expect(getListingRowHoverActions(null)).toEqual([]);
		expect(getListingRowHoverActions(undefined)).toEqual([]);
	});
});
