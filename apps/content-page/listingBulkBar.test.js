/**
 * Seam: listing bulk bar action catalog (actions + confirm copy).
 *
 * @jest-environment node
 */

import {
	getListingBulkBarActions,
	getListingBulkDestructiveConfirmButtonLabel,
	getListingBulkDestructiveConfirmMessage,
	resolveListingSelectionRows,
} from './listingBulkBar';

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

describe('resolveListingSelectionRows', () => {
	it('returns selected rows that exist on the page, in selection order', () => {
		const page = [
			row({ id: 1, type: 'gallery' }),
			row({ id: 2, type: 'album' }),
			row({ id: 3, type: 'gallery' }),
		];
		expect(
			resolveListingSelectionRows(
				['gallery-3', 'gallery-1', 'missing'],
				page
			).map((item) => `${item.type}-${item.id}`)
		).toEqual(['gallery-3', 'gallery-1']);
	});
});

describe('getListingBulkDestructiveConfirmMessage', () => {
	it('asks a short type-aware trash question with the selection count', () => {
		expect(
			getListingBulkDestructiveConfirmMessage('trash', {
				count: 1,
				type: 'gallery',
			})
		).toBe('Move 1 gallery to the trash?');
		expect(
			getListingBulkDestructiveConfirmMessage('trash', {
				count: 3,
				type: 'gallery',
			})
		).toBe('Move 3 galleries to the trash?');
		expect(
			getListingBulkDestructiveConfirmMessage('trash', {
				count: 1,
				type: 'album',
			})
		).toBe('Move 1 album to the trash?');
		expect(
			getListingBulkDestructiveConfirmMessage('trash', {
				count: 2,
				type: 'album',
			})
		).toBe('Move 2 albums to the trash?');
	});

	it('names the count and warns for permanent delete', () => {
		expect(
			getListingBulkDestructiveConfirmMessage('delete-permanently', {
				count: 1,
				type: 'gallery',
			})
		).toBe('Delete 1 gallery permanently? This cannot be undone.');
		expect(
			getListingBulkDestructiveConfirmMessage('delete-permanently', {
				count: 4,
				type: 'gallery',
			})
		).toBe('Delete 4 galleries permanently? This cannot be undone.');
		expect(
			getListingBulkDestructiveConfirmMessage('delete-permanently', {
				count: 2,
				type: 'album',
			})
		).toBe('Delete 2 albums permanently? This cannot be undone.');
	});

	it('uses neutral item copy for mixed selections', () => {
		expect(
			getListingBulkDestructiveConfirmMessage('trash', {
				count: 3,
				type: 'mixed',
			})
		).toBe('Move 3 items to the trash?');
		expect(
			getListingBulkDestructiveConfirmMessage('delete-permanently', {
				count: 2,
				type: 'mixed',
			})
		).toBe('Delete 2 items permanently? This cannot be undone.');
	});
});

describe('getListingBulkDestructiveConfirmButtonLabel', () => {
	it('reuses the bulk bar action verbs', () => {
		expect(getListingBulkDestructiveConfirmButtonLabel('trash')).toBe(
			'Move to trash'
		);
		expect(
			getListingBulkDestructiveConfirmButtonLabel('delete-permanently')
		).toBe('Delete permanently');
	});
});

describe('getListingBulkBarActions', () => {
	it('returns no actions when selection is empty', () => {
		expect(
			getListingBulkBarActions({
				selection: [],
				pageRows: [row()],
			})
		).toEqual([]);
	});

	it('offers Move to trash for a live selection the admin can delete', () => {
		const page = [
			row({ id: 1, type: 'gallery' }),
			row({ id: 2, type: 'gallery' }),
		];
		const actions = getListingBulkBarActions({
			selection: ['gallery-1', 'gallery-2'],
			pageRows: page,
		});
		expect(actions.map((action) => action.id)).toEqual(['trash']);
		expect(actions[0]).toMatchObject({
			id: 'trash',
			label: 'Move to trash',
			isDestructive: true,
			requiresConfirm: true,
			confirmTitle: 'Move to trash?',
			confirmMessage: 'Move 2 galleries to the trash?',
			confirmButtonLabel: 'Move to trash',
		});
		expect(actions[0].items.map((item) => item.id)).toEqual([1, 2]);
	});

	it('omits Move to trash when no selected live row can be deleted', () => {
		expect(
			getListingBulkBarActions({
				selection: ['gallery-1'],
				pageRows: [row({ id: 1, canDelete: false })],
			})
		).toEqual([]);
	});

	it('offers Restore and Delete permanently for a trash selection', () => {
		const page = [
			row({ id: 1, type: 'gallery', status: 'trash' }),
			row({ id: 2, type: 'gallery', status: 'trash' }),
		];
		const actions = getListingBulkBarActions({
			selection: ['gallery-1', 'gallery-2'],
			pageRows: page,
		});
		expect(actions.map((action) => action.id)).toEqual([
			'restore',
			'delete-permanently',
		]);
		expect(actions[0]).toMatchObject({
			id: 'restore',
			label: 'Restore',
			requiresConfirm: false,
		});
		expect(actions[0].items.map((item) => item.id)).toEqual([1, 2]);
		expect(actions[1]).toMatchObject({
			id: 'delete-permanently',
			label: 'Delete permanently',
			isDestructive: true,
			requiresConfirm: true,
			confirmTitle: 'Delete permanently?',
			confirmMessage:
				'Delete 2 galleries permanently? This cannot be undone.',
			confirmButtonLabel: 'Delete permanently',
		});
	});

	it('omits Restore when no selected trash row can be edited', () => {
		const actions = getListingBulkBarActions({
			selection: ['gallery-1'],
			pageRows: [
				row({
					id: 1,
					status: 'trash',
					canEdit: false,
					canDelete: true,
				}),
			],
		});
		expect(actions.map((action) => action.id)).toEqual([
			'delete-permanently',
		]);
	});

	it('omits Delete permanently when no selected trash row can be deleted', () => {
		const actions = getListingBulkBarActions({
			selection: ['gallery-1'],
			pageRows: [
				row({
					id: 1,
					status: 'trash',
					canEdit: true,
					canDelete: false,
				}),
			],
		});
		expect(actions.map((action) => action.id)).toEqual(['restore']);
	});

	it('includes Apply preset for entitled live selections only', () => {
		const live = getListingBulkBarActions({
			selection: ['gallery-1'],
			pageRows: [row({ id: 1 })],
			canUseApplyPreset: true,
		});
		expect(live.map((action) => action.id)).toEqual([
			'apply-preset',
			'trash',
		]);
		expect(live[0]).toMatchObject({
			id: 'apply-preset',
			label: 'Apply preset',
			requiresConfirm: false,
			disabled: false,
		});

		const trash = getListingBulkBarActions({
			selection: ['gallery-1'],
			pageRows: [row({ id: 1, status: 'trash' })],
			canUseApplyPreset: true,
		});
		expect(trash.map((action) => action.id)).not.toContain('apply-preset');

		const notEntitled = getListingBulkBarActions({
			selection: ['gallery-1'],
			pageRows: [row({ id: 1 })],
			canUseApplyPreset: false,
		});
		expect(notEntitled.map((action) => action.id)).toEqual(['trash']);

		const notEditable = getListingBulkBarActions({
			selection: ['gallery-1', 'gallery-2'],
			pageRows: [
				row({ id: 1, canEdit: true }),
				row({ id: 2, canEdit: false }),
			],
			canUseApplyPreset: true,
		});
		expect(
			notEditable.find((action) => action.id === 'apply-preset')?.items
		).toEqual([expect.objectContaining({ id: 1 })]);
	});

	it('offers Convert to new editor alongside Apply preset when both apply', () => {
		const actions = getListingBulkBarActions({
			selection: ['gallery-1'],
			pageRows: [
				row({
					id: 1,
					editUrl: '/wp-admin/post.php?post=1&action=edit',
				}),
			],
			canUseApplyPreset: true,
		});
		expect(actions.map((action) => action.id)).toEqual([
			'apply-preset',
			'convert-new-editor',
			'trash',
		]);
	});

	it('shows Apply preset disabled for entitled live mixed selections', () => {
		const actions = getListingBulkBarActions({
			selection: ['gallery-1', 'album-2'],
			pageRows: [
				row({ id: 1, type: 'gallery' }),
				row({ id: 2, type: 'album' }),
			],
			canUseApplyPreset: true,
		});
		expect(actions.map((action) => action.id)).toEqual([
			'apply-preset',
			'trash',
		]);
		expect(actions[0]).toMatchObject({
			id: 'apply-preset',
			disabled: true,
			requiresConfirm: false,
			items: [],
		});
		expect(actions[0].disabledReason).toMatch(/galleries or albums/i);
		expect(actions[1].confirmMessage).toBe('Move 2 items to the trash?');
	});

	it('offers Restore and Delete permanently for mixed trash selections', () => {
		const actions = getListingBulkBarActions({
			selection: ['gallery-1', 'album-2'],
			pageRows: [
				row({ id: 1, type: 'gallery', status: 'trash' }),
				row({ id: 2, type: 'album', status: 'trash' }),
			],
			canUseApplyPreset: true,
		});
		expect(actions.map((action) => action.id)).toEqual([
			'restore',
			'delete-permanently',
		]);
		expect(
			actions.find((a) => a.id === 'delete-permanently')?.confirmMessage
		).toBe('Delete 2 items permanently? This cannot be undone.');
	});

	it('offers Convert to new editor for live gallery selections with a classic convertible row', () => {
		const page = [
			row({
				id: 1,
				editUrl: '/wp-admin/post.php?post=1&action=edit',
			}),
			row({
				id: 2,
				isBeta: true,
				editUrl: '/wp-admin/post.php?post=2&action=edit',
			}),
		];
		const actions = getListingBulkBarActions({
			selection: ['gallery-1', 'gallery-2'],
			pageRows: page,
		});
		expect(actions.map((action) => action.id)).toEqual([
			'convert-new-editor',
			'trash',
		]);
		expect(actions[0]).toMatchObject({
			id: 'convert-new-editor',
			label: 'Convert to new editor',
			requiresConfirm: true,
			confirmTitle: 'Convert to new editor?',
			confirmMessage:
				'Convert 1 gallery to the new editor? Classic settings are backed up. The shortcode stays the same.',
			confirmButtonLabel: 'Convert to new editor',
		});
		expect(actions[0].items.map((item) => item.id)).toEqual([1]);
	});

	it('omits Convert to new editor for trash, albums, mixed, and all-Beta selections', () => {
		expect(
			getListingBulkBarActions({
				selection: ['gallery-1'],
				pageRows: [
					row({
						id: 1,
						status: 'trash',
						editUrl: '/wp-admin/post.php?post=1&action=edit',
					}),
				],
			}).map((action) => action.id)
		).not.toContain('convert-new-editor');

		expect(
			getListingBulkBarActions({
				selection: ['album-1'],
				pageRows: [
					row({
						id: 1,
						type: 'album',
						editUrl: '/wp-admin/post.php?post=1&action=edit',
					}),
				],
			}).map((action) => action.id)
		).not.toContain('convert-new-editor');

		expect(
			getListingBulkBarActions({
				selection: ['gallery-1', 'album-2'],
				pageRows: [
					row({
						id: 1,
						type: 'gallery',
						editUrl: '/wp-admin/post.php?post=1&action=edit',
					}),
					row({
						id: 2,
						type: 'album',
						editUrl: '/wp-admin/post.php?post=2&action=edit',
					}),
				],
			}).map((action) => action.id)
		).not.toContain('convert-new-editor');

		expect(
			getListingBulkBarActions({
				selection: ['gallery-1', 'gallery-2'],
				pageRows: [
					row({
						id: 1,
						isBeta: true,
						editUrl: '/wp-admin/post.php?post=1&action=edit',
					}),
					row({
						id: 2,
						isBeta: true,
						editUrl: '/wp-admin/post.php?post=2&action=edit',
					}),
				],
			}).map((action) => action.id)
		).not.toContain('convert-new-editor');
	});

	it('scopes each action to the rows eligible for that action', () => {
		const actions = getListingBulkBarActions({
			selection: ['gallery-1', 'gallery-2'],
			pageRows: [
				row({
					id: 1,
					status: 'trash',
					canEdit: true,
					canDelete: false,
				}),
				row({
					id: 2,
					status: 'trash',
					canEdit: false,
					canDelete: true,
				}),
			],
		});
		expect(
			actions.find((a) => a.id === 'restore')?.items.map((r) => r.id)
		).toEqual([1]);
		expect(
			actions
				.find((a) => a.id === 'delete-permanently')
				?.items.map((r) => r.id)
		).toEqual([2]);
	});
});
