/* eslint-env jest */
const { expiredRuns, retentionPolicy } = require('./run-retention.cjs');

const DAY_MS = 24 * 60 * 60 * 1000;
const now = Date.UTC(2026, 9, 19, 12);

/** A run folder name from a counter, e.g. modula-e2e-0000000000000007. */
function runName(index) {
	return `modula-e2e-${index.toString(16).padStart(16, '0')}`;
}

/** One run folder per age in days, newest first. */
function runsAged(...days) {
	return days.map((age, index) => ({
		name: runName(index),
		mtimeMs: now - age * DAY_MS,
	}));
}

const policy = { keepRuns: 2, keepDays: 3, now, protectedRuns: [] };

describe('expiredRuns', () => {
	it('keeps the newest runs even when they are old', () => {
		expect(expiredRuns(runsAged(10, 11, 12), policy)).toEqual([runName(2)]);
	});

	it('keeps every recent run beyond the newest count', () => {
		expect(expiredRuns(runsAged(0, 1, 2, 2.9, 5), policy)).toEqual([
			runName(4),
		]);
	});

	it('orders by modification time, not by listing order', () => {
		const folders = runsAged(10, 11, 12).reverse();
		expect(expiredRuns(folders, policy)).toEqual([runName(2)]);
	});

	it('never returns a protected run', () => {
		expect(
			expiredRuns(runsAged(10, 11, 12, 13), {
				...policy,
				protectedRuns: [runName(3)],
			})
		).toEqual([runName(2)]);
	});

	it('ignores folders that are not run folders', () => {
		const folders = [
			{ name: 'modula-e2e-0123', mtimeMs: 0 },
			{ name: 'modula-e2e-0123456789ABCDEF', mtimeMs: 0 },
			{ name: 'cleanup-2026-10-08.json', mtimeMs: 0 },
			{ name: 'parked', mtimeMs: 0 },
		];
		expect(expiredRuns(folders, { ...policy, keepRuns: 0 })).toEqual([]);
	});

	it('deletes every unprotected run when both limits are zero', () => {
		expect(
			expiredRuns(runsAged(0, 1), {
				...policy,
				keepRuns: 0,
				keepDays: 0,
				protectedRuns: [runName(0)],
			})
		).toEqual([runName(1)]);
	});
});

describe('retentionPolicy', () => {
	it('defaults to the newest 20 runs or 3 days', () => {
		expect(retentionPolicy({})).toEqual({ keepRuns: 20, keepDays: 3 });
		expect(
			retentionPolicy({
				MODULA_E2E_KEEP_RUNS: '',
				MODULA_E2E_KEEP_DAYS: '',
			})
		).toEqual({ keepRuns: 20, keepDays: 3 });
	});

	it('reads whole-number overrides', () => {
		expect(
			retentionPolicy({
				MODULA_E2E_KEEP_RUNS: '5',
				MODULA_E2E_KEEP_DAYS: '0',
			})
		).toEqual({ keepRuns: 5, keepDays: 0 });
	});

	it.each(['-1', '1.5', 'all', ' 3'])('rejects %p', (value) => {
		expect(() => retentionPolicy({ MODULA_E2E_KEEP_RUNS: value })).toThrow(
			'MODULA_E2E_KEEP_RUNS must be a non-negative whole number.'
		);
	});
});
