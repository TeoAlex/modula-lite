/**
 * Modern visitor bootstrap must leave Loading / bootstrap-pending.
 *
 * @jest-environment node
 */

import {
	BOOTSTRAP_FORCE_GRACE_MS,
	BOOTSTRAP_STALL_MS,
	resolveBootstrapStallAction,
} from './bootstrapStall';

describe('resolveBootstrapStallAction', () => {
	const base = {
		now: 10_000,
		loadRequestedAt: 10_000,
		initialized: false,
		pending: true,
		forceMountAttempted: false,
	};

	it('leaves galleries waiting for visibility dormant beyond the stall window', () => {
		expect(
			resolveBootstrapStallAction({
				...base,
				loadRequestedAt: null,
				now: 30_000,
			})
		).toBe('none');
	});

	it('waits while pending before the stall window', () => {
		expect(
			resolveBootstrapStallAction({
				...base,
				now: base.loadRequestedAt + BOOTSTRAP_STALL_MS - 1,
			})
		).toBe('wait');
	});

	it('force-mounts after a stall when the gallery never left Loading', () => {
		expect(
			resolveBootstrapStallAction({
				...base,
				now: base.loadRequestedAt + BOOTSTRAP_STALL_MS,
			})
		).toBe('force-mount');
	});

	it('shows a recoverable error if force-mount still leaves it pending', () => {
		expect(
			resolveBootstrapStallAction({
				...base,
				forceMountAttempted: true,
				now:
					base.loadRequestedAt +
					BOOTSTRAP_STALL_MS +
					BOOTSTRAP_FORCE_GRACE_MS,
			})
		).toBe('show-error');
	});

	it('stops watching once the gallery initialized (pending cleared by mount)', () => {
		expect(
			resolveBootstrapStallAction({
				...base,
				initialized: true,
				pending: false,
				now: base.loadRequestedAt + BOOTSTRAP_STALL_MS * 2,
			})
		).toBe('none');
	});
});
