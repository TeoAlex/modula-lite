import formRules from '../data/form-rules.json';
import { getByPath } from './getByPath';

/**
 * Normalize WP / REST booleans for comparisons.
 *
 * @param {*} v Arbitrary value from settings.
 * @return {boolean} True for PHP-style truthy flags.
 */
function isCoercibleTrue(v) {
	return v === true || v === 1 || v === '1';
}

/**
 * @param {{
 *   path?: string,
 *   eq?: string|boolean,
 *   in?: string[],
 *   truthy?: boolean,
 *   neq?: string|boolean,
 *   all?: Array<{ path?: string, eq?: string|boolean, in?: string[], truthy?: boolean, all?: unknown[], any?: unknown[] }>,
 *   any?: Array<{ path?: string, eq?: string|boolean, in?: string[], truthy?: boolean, all?: unknown[], any?: unknown[] }>,
 * }} when Rule condition (`all` = AND, `any` = OR of sub-conditions).
 * @param {Record<string, Record<string, unknown>>}                                                                                 grouped Current grouped settings.
 * @return {boolean} Whether the rule’s condition matches the current grouped state.
 */
export function evaluateWhen(when, grouped) {
	if (!when) {
		return true;
	}
	if (Array.isArray(when.all) && when.all.length > 0) {
		return when.all.every((w) => evaluateWhen(w, grouped));
	}
	if (Array.isArray(when.any) && when.any.length > 0) {
		return when.any.some((w) => evaluateWhen(w, grouped));
	}
	if (!when.path) {
		return true;
	}
	const value = getByPath(grouped, when.path);
	if (when.neq !== undefined) {
		return String(value) !== String(when.neq);
	}
	if (when.truthy === true) {
		return isCoercibleTrue(value);
	}
	if (when.in && Array.isArray(when.in)) {
		return when.in.includes(String(value));
	}
	if (when.eq !== undefined) {
		if (when.eq === true) {
			return isCoercibleTrue(value);
		}
		if (when.eq === false) {
			return !isCoercibleTrue(value);
		}
		return String(value) === String(when.eq);
	}
	return true;
}

/**
 * Whether a schema field should show, given optional pathPattern rules.
 *
 * @param {{ groupedPath: string }}                 field   Schema field descriptor.
 * @param {Record<string, Record<string, unknown>>} grouped Current editor state.
 * @return {boolean} True if no rule hides this field path, or `when` passes.
 */
export function isFieldVisible(field, grouped) {
	const rules = formRules.visibility;
	if (!Array.isArray(rules) || rules.length === 0) {
		return true;
	}
	const path = field.groupedPath || '';
	for (const rule of rules) {
		if (!rule.pathPattern) {
			continue;
		}
		try {
			const re = new RegExp(rule.pathPattern);
			if (!re.test(path)) {
				continue;
			}
			return evaluateWhen(rule.when, grouped);
		} catch {
			continue;
		}
	}
	return true;
}
