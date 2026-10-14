/**
 * Listing row actions menu definitions and eligibility.
 *
 * @jest-environment node
 */

import {
	getListingRowActionLabel,
	getListingRowMenuGroups,
	isListingRowActionEligible,
} from './listingRowActions';

function row(overrides = {}) {
	return {
		id: 10,
		type: 'gallery',
		status: 'publish',
		editUrl: '/wp-admin/post.php?post=10&action=edit',
		viewUrl: 'https://example.com/?p=10',
		shortcode: '[modula id="10"]',
		canEdit: true,
		canDelete: true,
		...overrides,
	};
}

describe('listingRowActions', () => {
	it('builds live-row menu groups in mockup order', () => {
		const groups = getListingRowMenuGroups(row());
		expect(groups.map((group) => group.map((action) => action.id))).toEqual(
			[
				['edit', 'try-new-editor', 'convert-new-editor', 'view'],
				['copy-shortcode', 'duplicate'],
				['trash'],
			]
		);
	});

	it('inserts Apply preset before trash when Defaults-entitled', () => {
		const groups = getListingRowMenuGroups(row(), {
			canUseApplyPreset: true,
		});
		expect(groups.map((group) => group.map((action) => action.id))).toEqual(
			[
				['edit', 'try-new-editor', 'convert-new-editor', 'view'],
				['copy-shortcode', 'duplicate'],
				['apply-preset'],
				['trash'],
			]
		);
	});

	it('omits Apply preset on trash rows even when entitled', () => {
		const groups = getListingRowMenuGroups(row({ status: 'trash' }), {
			canUseApplyPreset: true,
		});
		expect(groups.flat().map((action) => action.id)).not.toContain(
			'apply-preset'
		);
	});

	it('omits Apply preset for non-editable live rows when entitled', () => {
		const groups = getListingRowMenuGroups(row({ canEdit: false }), {
			canUseApplyPreset: true,
		});
		expect(groups.flat().map((action) => action.id)).not.toContain(
			'apply-preset'
		);
	});

	it('uses type-aware labels for gallery rows', () => {
		expect(getListingRowActionLabel('edit', row())).toBe('Edit gallery');
		expect(getListingRowActionLabel('duplicate', row())).toBe(
			'Duplicate gallery'
		);
	});

	it('uses type-aware labels for album rows', () => {
		const album = row({ type: 'album' });
		expect(getListingRowActionLabel('edit', album)).toBe('Edit album');
		expect(getListingRowActionLabel('duplicate', album)).toBe(
			'Duplicate album'
		);
	});

	it('omits Quick edit and Export from live and trash menus', () => {
		const live = getListingRowMenuGroups(row())
			.flat()
			.map((action) => action.id);
		const trashed = getListingRowMenuGroups(row({ status: 'trash' }))
			.flat()
			.map((action) => action.id);
		expect(live).not.toContain('quick-edit');
		expect(live).not.toContain('export');
		expect(trashed).not.toContain('quick-edit');
		expect(trashed).not.toContain('export');
	});

	it('allows view only for published rows with a view URL', () => {
		expect(isListingRowActionEligible('view', row())).toBe(true);
		expect(
			isListingRowActionEligible('view', row({ status: 'draft' }))
		).toBe(false);
		expect(
			isListingRowActionEligible('view', row({ status: 'private' }))
		).toBe(false);
		expect(
			isListingRowActionEligible('view', row({ status: 'trash' }))
		).toBe(false);
		expect(isListingRowActionEligible('view', row({ viewUrl: '' }))).toBe(
			false
		);
	});

	it('marks View on site with a Pro badge when Standalone is not entitled', () => {
		const groups = getListingRowMenuGroups(row(), {
			canUseStandalone: false,
		});
		const view = groups.flat().find((action) => action.id === 'view');
		expect(view).toBeDefined();
		expect(view.showProBadge).toBe(true);
	});

	it('omits the Pro badge on View on site when Standalone is entitled', () => {
		const groups = getListingRowMenuGroups(row(), {
			canUseStandalone: true,
		});
		const view = groups.flat().find((action) => action.id === 'view');
		expect(view).toBeDefined();
		expect(view.showProBadge).toBe(false);
	});

	it('builds trash-row menu with restore and delete permanently only', () => {
		const groups = getListingRowMenuGroups(row({ status: 'trash' }));
		expect(groups.map((group) => group.map((action) => action.id))).toEqual(
			[['restore', 'delete-permanently']]
		);
	});

	it('shows try the new editor for classic galleries; albums need takeover', () => {
		expect(isListingRowActionEligible('try-new-editor', row())).toBe(true);
		expect(
			isListingRowActionEligible('try-new-editor', row({ isBeta: true }))
		).toBe(false);
		expect(
			isListingRowActionEligible('try-new-editor', row({ type: 'album' }))
		).toBe(false);
		expect(
			isListingRowActionEligible(
				'try-new-editor',
				row({ type: 'album' }),
				{ albumTakeoverAvailable: true }
			)
		).toBe(true);
		expect(
			isListingRowActionEligible(
				'try-new-editor',
				row({ type: 'album', isBeta: true }),
				{ albumTakeoverAvailable: true }
			)
		).toBe(false);
		expect(
			isListingRowActionEligible(
				'try-new-editor',
				row({ status: 'trash' })
			)
		).toBe(false);
	});

	it('shows convert to new editor for classic galleries; albums need takeover', () => {
		expect(isListingRowActionEligible('convert-new-editor', row())).toBe(
			true
		);
		expect(
			isListingRowActionEligible(
				'convert-new-editor',
				row({ isBeta: true })
			)
		).toBe(false);
		expect(
			isListingRowActionEligible(
				'convert-new-editor',
				row({ type: 'album' })
			)
		).toBe(false);
		expect(
			isListingRowActionEligible(
				'convert-new-editor',
				row({ type: 'album' }),
				{ albumTakeoverAvailable: true }
			)
		).toBe(true);
	});

	it('shows Restore classic editor only for live Beta galleries with a backup', () => {
		expect(
			isListingRowActionEligible('restore-classic-editor', row())
		).toBe(false);
		expect(
			isListingRowActionEligible(
				'restore-classic-editor',
				row({ isBeta: true })
			)
		).toBe(false);
		expect(
			isListingRowActionEligible(
				'restore-classic-editor',
				row({
					isBeta: true,
					hasClassicSettingsBackup: true,
				})
			)
		).toBe(true);
		expect(
			isListingRowActionEligible(
				'restore-classic-editor',
				row({
					type: 'album',
					isBeta: true,
					hasClassicSettingsBackup: true,
				})
			)
		).toBe(false);
		expect(
			isListingRowActionEligible(
				'restore-classic-editor',
				row({
					isBeta: true,
					hasClassicSettingsBackup: true,
					status: 'trash',
				})
			)
		).toBe(false);
		expect(
			getListingRowMenuGroups(
				row({
					isBeta: true,
					hasClassicSettingsBackup: true,
				})
			)
				.flat()
				.map((action) => action.id)
		).toContain('restore-classic-editor');
		expect(getListingRowActionLabel('restore-classic-editor', row())).toBe(
			'Restore classic editor'
		);
	});

	it('omits ineligible actions from groups', () => {
		const groups = getListingRowMenuGroups(
			row({ status: 'draft', viewUrl: 'https://example.com/?p=10' })
		);
		expect(groups.flat().map((action) => action.id)).not.toContain('view');
		expect(groups.flat().map((action) => action.id)).toContain('edit');
	});

	it('marks trash and delete permanently as destructive', () => {
		const live = getListingRowMenuGroups(row()).flat();
		const trashed = getListingRowMenuGroups(
			row({ status: 'trash' })
		).flat();
		expect(
			live.find((action) => action.id === 'trash')?.isDestructive
		).toBe(true);
		expect(
			trashed.find((action) => action.id === 'delete-permanently')
				?.isDestructive
		).toBe(true);
	});
});
