/**
 * Deterministic JSON stringify for dirty checks and baseline comparison.
 *
 * @param {*} obj Value.
 * @return {string} JSON string with sorted object keys for stable comparison.
 */
export function stableStringify(obj) {
	if (obj === null || typeof obj !== 'object') {
		return JSON.stringify(obj);
	}
	if (Array.isArray(obj)) {
		return `[${obj.map((item) => stableStringify(item)).join(',')}]`;
	}
	const keys = Object.keys(obj).sort();
	return `{${keys
		.map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`)
		.join(',')}}`;
}
