/**
 * Hub drill / nested section visibility for the gallery editor schema.
 *
 * The rules are shared with the Albums editor through the editor shell; this
 * module binds them to the gallery field schema.
 *
 * @package
 */

import { createHubSectionVisibility } from 'editor-shell/logic';
import { evaluateWhen, isFieldVisible } from './fieldVisibility';
import { getEnrichedFieldByGroupedPath } from '../data/formSchema';
import { getGroupedPathsForHubDrillSection } from '../utils/getGroupedPathsForHubDrillSection';
import { getModulaSettingsEditorConfig } from '../config/modulaSettingsEditorConfig';
import { resolveProGateLock } from './proGateLock';

/**
 * A section with `requiresExtension` (e.g. the Video section) shows only when
 * that extension is available and enabled.
 *
 * @param {{ requiresExtension?: string }} section
 * @return {boolean} False when the section's extension is not allowed.
 */
function isSectionExtensionAllowed(section) {
	const slug =
		typeof section.requiresExtension === 'string'
			? section.requiresExtension.trim()
			: '';
	if (slug === '') {
		return true;
	}
	return resolveProGateLock(
		{ kind: 'requiresExtension', extensionSlug: slug },
		getModulaSettingsEditorConfig()
	).allowed;
}

export const {
	isHubHeadingField,
	isVisibleHubChildField,
	hubChildFieldsHaveVisibleContent,
	hubPathsHaveVisibleChildren,
	hubDrillHasUpsellFallback,
	shouldRenderHubDrill,
	shouldRenderHubSection,
	hubCategoryHasVisibleContent,
} = createHubSectionVisibility({
	evaluateWhen,
	isFieldVisible,
	getFieldByGroupedPath: (groupedPath) =>
		getEnrichedFieldByGroupedPath(groupedPath)?.field,
	getDrillPaths: getGroupedPathsForHubDrillSection,
	isSectionAllowed: isSectionExtensionAllowed,
});
