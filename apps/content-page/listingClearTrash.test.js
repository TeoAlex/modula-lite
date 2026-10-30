/**
 * Seam: Clear trash (listing) visibility and confirm copy.
 *
 * @jest-environment node
 */

import {
	fetchAllTrashListingRows,
	filterDeletableTrashRows,
	getClearTrashConfirmButtonLabel,
	getClearTrashConfirmMessage,
	getClearTrashConfirmTitle,
	shouldShowClearTrash,
	shouldShowClearTrashForView,
} from './listingClearTrash';

describe('listingClearTrash', () => {
	it('shows Clear trash only on the Trash segment with a positive trash count', () => {
		expect(
			shouldShowClearTrash({
				segment: 'trash',
				trashCount: 3,
			})
		).toBe(true);
		expect(
			shouldShowClearTrash({
				segment: 'all',
				trashCount: 3,
			})
		).toBe(false);
		expect(
			shouldShowClearTrash({
				segment: 'trash',
				trashCount: 0,
			})
		).toBe(false);
	});

	it('reads the segment from the view', () => {
		expect(
			shouldShowClearTrashForView({ segment: 'trash' }, { trash: 2 })
		).toBe(true);
		expect(shouldShowClearTrashForView({}, { trash: 2 })).toBe(false);
		expect(shouldShowClearTrashForView({ segment: 'trash' }, null)).toBe(
			false
		);
	});

	it('filters trash rows the admin can permanently delete', () => {
		expect(
			filterDeletableTrashRows([
				{ id: 1, status: 'trash', canDelete: true },
				{ id: 2, status: 'trash', canDelete: false },
				{ id: 3, status: 'publish', canDelete: true },
				{ id: 4, status: 'trash', canDelete: true },
			]).map((row) => row.id)
		).toEqual([1, 4]);
	});

	it('builds a neutral count confirm message', () => {
		expect(getClearTrashConfirmMessage(1)).toBe(
			'Permanently delete 1 item from the trash? This cannot be undone.'
		);
		expect(getClearTrashConfirmMessage(12)).toBe(
			'Permanently delete 12 items from the trash? This cannot be undone.'
		);
	});

	it('uses Clear trash as the confirm verb', () => {
		expect(getClearTrashConfirmButtonLabel()).toBe('Clear trash');
		expect(getClearTrashConfirmTitle()).toBe('Clear trash?');
	});

	it('pages through the trash listing without search or column filters', async () => {
		const calls = [];
		const fetchJson = async ({ path }) => {
			calls.push(path);
			if (path.includes('page=2')) {
				return {
					rows: [{ id: 2, status: 'trash', canDelete: true }],
					pagination: { pages: 2 },
				};
			}
			return {
				rows: [{ id: 1, status: 'trash', canDelete: true }],
				pagination: { pages: 2 },
			};
		};

		const rows = await fetchAllTrashListingRows(fetchJson);
		expect(rows.map((row) => row.id)).toEqual([1, 2]);
		expect(calls).toHaveLength(2);
		expect(calls[0]).toContain('status=trash');
		expect(calls[0]).not.toContain('search=');
		expect(calls[0]).not.toContain('type=');
		expect(calls[0]).not.toContain('productType');
		expect(calls[0]).not.toContain('hasProofing');
	});
});
