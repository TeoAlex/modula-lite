import { getModulaSettingsEditorConfig } from '../config/modulaSettingsEditorConfig';
import { isNil } from '../logic/isNil';

/**
 * Options for hover-effect controls (sidebar + auxiliary panel).
 *
 * @param {*} currentValue Current effect slug (may be absent or unknown).
 * @return {{ options: { value: string, label: string }[], catalog: Record<string, unknown>|null, normalizedValue: string }} Catalog-backed options, map ref, and current slug string.
 */
export function buildHoverEffectOptions(currentValue) {
	const catalog = getModulaSettingsEditorConfig().hoverEffects ?? null;
	/** @type {{ value: string, label: string }[]} */
	const options = [];
	if (catalog && typeof catalog === 'object') {
		for (const [slug, meta] of Object.entries(catalog)) {
			let label = slug;
			if (
				meta &&
				typeof meta === 'object' &&
				typeof meta.label === 'string'
			) {
				label = meta.label;
			}
			options.push({ value: slug, label });
		}
	}
	const normalizedValue =
		isNil(currentValue) || currentValue === '' ? '' : String(currentValue);
	if (normalizedValue && !options.some((o) => o.value === normalizedValue)) {
		options.unshift({
			value: normalizedValue,
			label: normalizedValue,
		});
	}
	return {
		options,
		catalog,
		normalizedValue,
	};
}
