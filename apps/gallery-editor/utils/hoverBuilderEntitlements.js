/**
 * Hover effect builder entitlements from PHP bootstrap config.
 */
import { getModulaSettingsEditorConfig } from '../config/modulaSettingsEditorConfig';

/**
 * Without Compatible Pro only the first `freePresetCount` presets are open.
 * PHP applies the same rule to an image's own hover
 * (`Item_Fields::hover_builder_for_item`).
 *
 * @param {number}                  presetIndex  Index in `HOVER_BUILDER_PRESETS`.
 * @param {Record<string, unknown>} editorConfig
 * @return {boolean} The preset is locked on this site.
 */
export function isHoverPresetLocked(presetIndex, editorConfig) {
	const { freePresetCount } = getHoverBuilderEntitlements(editorConfig);
	return !editorConfig?.isPro && presetIndex >= freePresetCount;
}

/**
 * @param {Record<string, unknown>} [editorConfig]
 * @return {{ freePresetCount: number, customizeTabEnabled: boolean }}
 */
export function getHoverBuilderEntitlements(editorConfig) {
	const editor = editorConfig || getModulaSettingsEditorConfig();
	const entitlements =
		editor.hoverBuilderEntitlements &&
		typeof editor.hoverBuilderEntitlements === 'object'
			? editor.hoverBuilderEntitlements
			: {};
	const freePresetCount = Number(entitlements.freePresetCount);
	return {
		freePresetCount:
			Number.isFinite(freePresetCount) && freePresetCount >= 0
				? freePresetCount
				: 5,
		customizeTabEnabled: Boolean(entitlements.customizeTabEnabled),
	};
}
