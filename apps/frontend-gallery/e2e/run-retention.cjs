/* Decide which run artifact folders retention removes; run.cjs does the deletion. */
const RUN_FOLDER = /^modula-e2e-[a-f0-9]{16}$/;
const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_KEEP_RUNS = 20;
const DEFAULT_KEEP_DAYS = 3;

/** A non-negative whole number from the environment; unset or empty keeps the default. */
function limit(env, name, fallback) {
	const value = env[name];
	if (value === undefined || value === '') {
		return fallback;
	}
	if (!/^\d+$/.test(value)) {
		throw new Error(`${name} must be a non-negative whole number.`);
	}
	return Number(value);
}

/**
 * The retention limits, overridable with MODULA_E2E_KEEP_RUNS and MODULA_E2E_KEEP_DAYS.
 *
 * @param {Object} env Process environment.
 * @return {{keepRuns: number, keepDays: number}} Limits; throws on an invalid override.
 */
function retentionPolicy(env) {
	return {
		keepRuns: limit(env, 'MODULA_E2E_KEEP_RUNS', DEFAULT_KEEP_RUNS),
		keepDays: limit(env, 'MODULA_E2E_KEEP_DAYS', DEFAULT_KEEP_DAYS),
	};
}

/**
 * Run folders outside both limits: not among the newest `keepRuns` and last modified more than
 * `keepDays` ago. Entries that are not run folders, and `protectedRuns`, are never returned.
 *
 * @param {Array<{name: string, mtimeMs: number}>} folders Directories in the artifacts folder.
 * @param {Object}   options
 * @param {number}   options.keepRuns      How many of the newest runs to keep.
 * @param {number}   options.keepDays      Keep every run modified within this many days.
 * @param {number}   options.now           Current time in milliseconds.
 * @param {string[]} options.protectedRuns Runs to keep regardless of age (the current run).
 * @return {string[]} Folder names to delete, newest first.
 */
function expiredRuns(folders, { keepRuns, keepDays, now, protectedRuns }) {
	const cutoff = now - keepDays * DAY_MS;
	return folders
		.filter((folder) => RUN_FOLDER.test(folder.name))
		.sort((a, b) => b.mtimeMs - a.mtimeMs)
		.slice(keepRuns)
		.filter(
			(folder) =>
				folder.mtimeMs < cutoff && !protectedRuns.includes(folder.name)
		)
		.map((folder) => folder.name);
}

module.exports = { expiredRuns, retentionPolicy };
