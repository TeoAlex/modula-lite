/**
 * Seam: listing bulk Convert to new editor — eligibility, confirm, outcomes.
 *
 * @jest-environment node
 */

import {
	formatListingBulkConvertToast,
	getListingBulkConvertConfirmButtonLabel,
	getListingBulkConvertConfirmMessage,
	isListingBulkConvertEligible,
	runListingBulkConvert,
} from './listingBulkConvert';

/**
 * @param {Record<string, unknown>} [overrides]
 */
function row(overrides = {}) {
	return {
		id: 10,
		type: 'gallery',
		status: 'publish',
		isBeta: false,
		canEdit: true,
		editUrl: '/wp-admin/post.php?post=10&action=edit',
		...overrides,
	};
}

describe('isListingBulkConvertEligible', () => {
	it('allows live classic galleries the admin can edit', () => {
		expect(isListingBulkConvertEligible(row())).toBe(true);
		expect(isListingBulkConvertEligible(row({ status: 'draft' }))).toBe(
			true
		);
	});

	it('omits already-Beta, trash, albums, and non-editable rows', () => {
		expect(isListingBulkConvertEligible(row({ isBeta: true }))).toBe(false);
		expect(isListingBulkConvertEligible(row({ status: 'trash' }))).toBe(
			false
		);
		expect(isListingBulkConvertEligible(row({ type: 'album' }))).toBe(
			false
		);
		expect(isListingBulkConvertEligible(row({ canEdit: false }))).toBe(
			false
		);
		expect(isListingBulkConvertEligible(row({ editUrl: '' }))).toBe(false);
		expect(isListingBulkConvertEligible(null)).toBe(false);
	});
});

describe('getListingBulkConvertConfirmMessage', () => {
	it('states backup and new editor with the eligible gallery count', () => {
		expect(getListingBulkConvertConfirmMessage(1)).toBe(
			'Convert 1 gallery to the new editor? Classic settings are backed up. The shortcode stays the same.'
		);
		expect(getListingBulkConvertConfirmMessage(3)).toBe(
			'Convert 3 galleries to the new editor? Classic settings are backed up. Shortcodes stay the same.'
		);
	});
});

describe('getListingBulkConvertConfirmButtonLabel', () => {
	it('reuses Convert to new editor as the confirm verb', () => {
		expect(getListingBulkConvertConfirmButtonLabel()).toBe(
			'Convert to new editor'
		);
	});
});

describe('runListingBulkConvert', () => {
	it('converts eligible galleries sequentially and counts skipped and failed', async () => {
		const order = [];
		const convertGallery = (item) => {
			order.push(`start-${item.id}`);
			return new Promise((resolve, reject) => {
				queueMicrotask(() => {
					order.push(`end-${item.id}`);
					if (item.id === 2) {
						reject(new Error('boom'));
						return;
					}
					resolve({ id: item.id });
				});
			});
		};

		const result = await runListingBulkConvert(
			[
				row({ id: 1 }),
				row({ id: 9, isBeta: true }),
				row({ id: 2 }),
				row({ id: 8, canEdit: false }),
				row({ id: 3 }),
			],
			convertGallery
		);

		expect(result).toEqual({ converted: 2, skipped: 2, failed: 1 });
		expect(order).toEqual([
			'start-1',
			'end-1',
			'start-2',
			'end-2',
			'start-3',
			'end-3',
		]);
	});

	it('counts already-Beta convert errors as skipped, not failed', async () => {
		const convertGallery = async (item) => {
			if (item.id === 2) {
				const error = new Error('already');
				error.code = 'modula_convert_beta_already_beta';
				throw error;
			}
			return { id: item.id };
		};

		await expect(
			runListingBulkConvert(
				[row({ id: 1 }), row({ id: 2 }), row({ id: 3 })],
				convertGallery
			)
		).resolves.toEqual({ converted: 2, skipped: 1, failed: 0 });
	});

	it('does not call convert when nothing is eligible', async () => {
		let called = 0;
		await expect(
			runListingBulkConvert(
				[row({ id: 1, isBeta: true }), row({ id: 2, type: 'album' })],
				async () => {
					called += 1;
				}
			)
		).resolves.toEqual({ converted: 0, skipped: 2, failed: 0 });
		expect(called).toBe(0);
	});
});

describe('formatListingBulkConvertToast', () => {
	it('reports converted, skipped, and failed counts', () => {
		expect(
			formatListingBulkConvertToast({
				converted: 3,
				skipped: 0,
				failed: 0,
			})
		).toBe('Converted: 3. Skipped: 0. Failed: 0.');
		expect(
			formatListingBulkConvertToast({
				converted: 1,
				skipped: 0,
				failed: 0,
			})
		).toBe('Converted: 1. Skipped: 0. Failed: 0.');
		expect(
			formatListingBulkConvertToast({
				converted: 2,
				skipped: 1,
				failed: 1,
			})
		).toBe('Converted: 2. Skipped: 1. Failed: 1.');
		expect(
			formatListingBulkConvertToast({
				converted: 0,
				skipped: 2,
				failed: 0,
			})
		).toBe('Converted: 0. Skipped: 2. Failed: 0.');
		expect(
			formatListingBulkConvertToast({
				converted: 0,
				skipped: 0,
				failed: 2,
			})
		).toBe('Converted: 0. Skipped: 0. Failed: 2.');
	});
});
