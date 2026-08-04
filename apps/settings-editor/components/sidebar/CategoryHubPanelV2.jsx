/**
 * Hub panel for sidebar layout V2 — grouped rows with helper text and featured embedded fields.
 */
import { __ } from '@wordpress/i18n';
import { useModulaSettingsEditorConfig } from '../../hooks/useModulaSettingsEditorConfig';
import { useGallerySettingsFormBundle } from '../../form/GallerySettingsFormContext';
import SettingsGroupCard from '../schema/SettingsGroupCard';
import CategoryHubDrillRowV2 from './CategoryHubDrillRowV2';
import CategoryHubSettingRowV2 from './CategoryHubSettingRowV2';
import CategoryHubToggleNestedRowV2 from './CategoryHubToggleNestedRowV2';
import HubV2FieldControl from './HubV2FieldControl';
import HubV2ToggleControl from './HubV2ToggleControl';
import { GROUP_LABELS } from '../../constants/editorStructure';
import { hubSectionsNeedFormValues } from '../../logic/editorCategoryHub';
import { getEnrichedFieldByGroupedPath } from '../../data/formSchema';
import { evaluateWhen, isFieldVisible } from '../../logic/fieldVisibility';
import { getGroupedPathsForHubDrillSection } from '../../utils/getGroupedPathsForHubDrillSection';
import {
	getSidebarV2HubRowHelp,
	getSidebarV2HubRowFootnote,
	resolveHubV2FieldLabel,
} from '../../constants/sidebarV2Meta';
import { getSimpleLinkLightboxSidebarFootnote } from '../lightbox-preview/SimpleLinkLightboxPreviewNotice';

/** @param {Object} section @param {Record<string, Record<string, unknown>>} values @returns {boolean} */
function isHubSectionVisible(section, values) {
	if (!section?.visibleWhen || typeof section.visibleWhen !== 'object') {
		return true;
	}
	return evaluateWhen(section.visibleWhen, values);
}

/**
 * @param {string[]} paths
 * @param {Record<string, Record<string, unknown>>} values
 * @return {boolean}
 */
function hubDrillHasVisiblePaths(paths, values) {
	if (!Array.isArray(paths) || paths.length === 0) {
		return false;
	}
	for (const p of paths) {
		if (typeof p !== 'string') {
			continue;
		}
		const hit = getEnrichedFieldByGroupedPath(p.trim());
		if (hit && isFieldVisible(hit.field, values)) {
			return true;
		}
	}
	return false;
}

/**
 * @param {object} section
 * @return {boolean}
 */
function hubDrillHasUpsellFallback(section) {
	const path =
		typeof section?.nestedUpsellGroupedPath === 'string'
			? section.nestedUpsellGroupedPath.trim()
			: '';
	if (!path) {
		return false;
	}
	return Boolean(getEnrichedFieldByGroupedPath(path));
}

/**
 * @param {object} section
 * @param {function(string): string} groupLabel
 * @param {Record<string, Record<string, unknown>>} values
 * @param {string} reactKey
 * @return {import('react').ReactNode}
 */
function renderHubSectionWithValues(section, groupLabel, values, reactKey) {
	if (!section || typeof section !== 'object') {
		return null;
	}
	if (!isHubSectionVisible(section, values)) {
		return null;
	}
	if (section.type === 'group' && typeof section.group === 'string') {
		return <SettingsGroupCard key={reactKey} groupKey={section.group} />;
	}
	if (section.type === 'drill') {
		const paths = getGroupedPathsForHubDrillSection(section, values);
		if (
			paths.length === 0 ||
			(!hubDrillHasVisiblePaths(paths, values) &&
				!hubDrillHasUpsellFallback(section))
		) {
			return null;
		}
		let drillLabel = __('Options', 'modula-best-grid-gallery');
		if (typeof section.label === 'string' && section.label.trim() !== '') {
			drillLabel = section.label;
		} else if (typeof section.group === 'string') {
			drillLabel = groupLabel(section.group);
		}
		const aux =
			section.auxiliaryPanel &&
			typeof section.auxiliaryPanel === 'object' &&
			typeof section.auxiliaryPanel.kind === 'string' &&
			section.auxiliaryPanel.kind !== ''
				? section.auxiliaryPanel
				: null;
		const helper = getSidebarV2HubRowHelp(section, null, drillLabel);
		const nestedUpsellGroupedPath =
			typeof section.nestedUpsellGroupedPath === 'string'
				? section.nestedUpsellGroupedPath
				: '';
		return (
			<CategoryHubDrillRowV2
				key={reactKey}
				label={drillLabel}
				helper={helper}
				groupedPaths={paths}
				{...(aux ? { auxiliaryPanel: aux } : {})}
				{...(nestedUpsellGroupedPath.trim() !== ''
					? { nestedUpsellGroupedPath }
					: {})}
			/>
		);
	}
	if (section.type === 'field' && typeof section.groupedPath === 'string') {
		const hit = getEnrichedFieldByGroupedPath(section.groupedPath.trim());
		if (!hit || !isFieldVisible(hit.field, values)) {
			return null;
		}
		const safeId = section.groupedPath.replace(/[^a-z0-9.-]/gi, '-');
		const isEmbeddedField =
			section.fieldPresentation === 'embedded' ||
			section.hubFieldPresentation === 'embedded';
		const label = resolveHubV2FieldLabel(hit.field);
		const helper = getSidebarV2HubRowHelp(section, hit.field);
		const footnote = getSidebarV2HubRowFootnote(hit.field, helper);
		const isToggle = hit.field.control?.kind === 'toggle';
		const isToggleNested = hit.field.control?.kind === 'toggleWithNested';

		if (isEmbeddedField) {
			const simpleLinkFootnote =
				section.groupedPath.trim() === 'lightbox.lightbox'
					? getSimpleLinkLightboxSidebarFootnote(
							values?.lightbox?.lightbox
						)
					: '';
			return (
				<CategoryHubSettingRowV2
					key={reactKey}
					variant="featured"
					label={label}
					helper={helper}
					labelId={`modula-hub-v2-field-${safeId}`}
					footnote={simpleLinkFootnote || footnote}
					control={
						<HubV2FieldControl
							groupKey={hit.groupId}
							field={hit.field}
							disabled={false}
						/>
					}
				/>
			);
		}

		if (isToggleNested) {
			return (
				<CategoryHubToggleNestedRowV2
					key={reactKey}
					groupKey={hit.groupId}
					field={hit.field}
					label={label}
					helper={helper}
					labelId={`modula-hub-v2-field-${safeId}`}
					disabled={false}
				/>
			);
		}

		if (isToggle) {
			return (
				<CategoryHubSettingRowV2
					key={reactKey}
					label={label}
					helper={helper}
					labelId={`modula-hub-v2-field-${safeId}`}
					trailing={
						<HubV2ToggleControl
							groupKey={hit.groupId}
							field={hit.field}
							disabled={false}
						/>
					}
				/>
			);
		}

		return (
			<CategoryHubSettingRowV2
				key={reactKey}
				label={label}
				helper={helper || footnote}
				labelId={`modula-hub-v2-field-${safeId}`}
				trailing={
					<HubV2FieldControl
						groupKey={hit.groupId}
						field={hit.field}
						disabled={false}
						showUpsell={false}
					/>
				}
			/>
		);
	}
	if (section.type === 'submenu' && Array.isArray(section.items)) {
		const submenuLabel =
			typeof section.label === 'string' ? section.label.trim() : '';
		const aria =
			submenuLabel !== ''
				? submenuLabel
				: __('More options', 'modula-best-grid-gallery');
		return (
			<div
				key={reactKey}
				className="modula-settings-editor__hub-v2-submenu"
				aria-label={aria}
			>
				{section.items
					.map((item, j) =>
						renderHubSectionWithValues(
							item,
							groupLabel,
							values,
							`${reactKey}-sub-${j}-${item?.group || j}`
						)
					)
					.filter(Boolean)}
			</div>
		);
	}
	return null;
}

/**
 * @param {object[]} sections
 * @param {function(string): string} groupLabel
 * @param {Record<string, Record<string, unknown>>} values
 * @param {string} keyPrefix
 * @return {import('react').ReactNode[]}
 */
function renderHubSectionsList(sections, groupLabel, values, keyPrefix) {
	if (!Array.isArray(sections)) {
		return [];
	}
	return sections
		.map((s, i) =>
			renderHubSectionWithValues(
				s,
				groupLabel,
				values,
				`${keyPrefix}-${i}-${s?.type || 'x'}-${s?.group || i}`
			)
		)
		.filter(Boolean);
}

/**
 * @param {Object} props
 * @param {object} props.category Entry from `SETTINGS_EDITOR_CATEGORIES` with `hubSections`.
 */
export default function CategoryHubPanelV2({ category }) {
	const config = useModulaSettingsEditorConfig();
	const { form } = useGallerySettingsFormBundle();
	const formUi = config.formUi || {};
	const groupLabels = formUi.groupLabels || {};

	const groupLabel = (key) => groupLabels[key] || GROUP_LABELS[key] || key;

	const sections = Array.isArray(category.hubSections)
		? category.hubSections
		: [];

	const needsValues = hubSectionsNeedFormValues(sections);

	return (
		<div className="modula-settings-editor__category modula-settings-editor__category--hub modula-settings-editor__category--hub-v2">
			<div className="modula-settings-editor__hub-v2-rows">
				{needsValues ? (
					<form.Subscribe selector={(s) => s.values}>
						{(values) =>
							renderHubSectionsList(
								sections,
								groupLabel,
								values,
								'hub-v2'
							)
						}
					</form.Subscribe>
				) : (
					renderHubSectionsList(sections, groupLabel, {}, 'hub-v2')
				)}
			</div>
		</div>
	);
}
