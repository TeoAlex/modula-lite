/**
 * The entries of a hub submenu or of a section, in navigation order: runs of
 * fields, sections that expand in place (nested where the navigation nests
 * them), the Zoom on hover toggle and notes.
 */
import { __, sprintf } from '@wordpress/i18n';
import { Accordion, AccordionSection, PlanBadge } from 'admin-ui';
import { useGallerySettingsFormBundle } from '../../../form/GallerySettingsFormContext';
import { useSettingsPanelSections } from '../../../context/SettingsPanelSectionsContext';
import { useModulaSettingsEditorConfig } from '../../../hooks/useModulaSettingsEditorConfig';
import { useProofingGalleryCapabilities } from '../../../hooks/useProofingGalleryCapabilities';
import { GROUP_LABELS } from '../../../constants/editorStructure';
import {
	getEnrichedFieldByGroupedPath,
	getGroupKeyFromGroupedPath,
} from '../../../data/formSchema';
import { getByPath } from '../../../logic/getByPath';
import { shouldRenderHubSection } from '../../../logic/hubSectionVisibility';
import {
	isSettingsValueAtDefault,
	resetSettingsFieldValue,
} from '../../../logic/settingsFieldDefault';
import {
	collectSectionResetFields,
	isSectionLocked,
	isSectionOpen,
	sectionKey,
} from '../../../logic/settingsPanelSections';
import { getGroupedPathsForHubDrillSection } from '../../../utils/getGroupedPathsForHubDrillSection';
import { getNestedStackRows } from '../../../utils/getNestedStackRows';
import SchemaFieldRow from '../../schema/SchemaFieldRow';
import EditorUpsellBlurb from '../../upsell/EditorUpsellBlurb';
import ProofingLockButton, {
	isProofingNestedFrame,
} from '../../proofing/ProofingLockButton';
import ZoomOnHoverHubToggle from '../ZoomOnHoverHubToggle';
import SettingsPanelFieldRows from './SettingsPanelFieldRows';

/**
 * @typedef {Object} SettingsPanelItemsProps
 * @property {object[]}                                     items        Submenu or drill `items`.
 * @property {string}                                       parentKey    Key of the submenu or section holding them.
 * @property {Record<string, Record<string, unknown>>}      values       Grouped form values.
 * @property {2|3|4|5|6}                                    headingLevel Heading level of nested sections.
 * @property {(field: Object) => import('react').ReactNode} renderField  One field's row.
 * @property {string}                                       [upsellPath] The section's upsell field, shown above the rows instead of its own row.
 */

/**
 * Consecutive field entries become one run, so per-device fields can share a
 * row; field visibility is applied per run (headings included).
 *
 * @param {object[]}                                items
 * @param {Record<string, Record<string, unknown>>} values
 * @return {Array<{ kind: 'fields', paths: string[] } | { kind: 'entry', entry: Object }>} Blocks in order.
 */
function groupItemsIntoBlocks(items, values) {
	const blocks = [];
	for (const entry of items) {
		if (entry?.type === 'field') {
			const last = blocks[blocks.length - 1];
			if (last?.kind === 'fields') {
				last.paths.push(entry.groupedPath);
			} else {
				blocks.push({ kind: 'fields', paths: [entry.groupedPath] });
			}
			continue;
		}
		if (shouldRenderHubSection(entry, values)) {
			blocks.push({ kind: 'entry', entry });
		}
	}
	return blocks;
}

/**
 * @param {SettingsPanelItemsProps} props
 */
export default function SettingsPanelItems({
	items,
	parentKey,
	values,
	headingLevel,
	renderField,
	upsellPath = '',
}) {
	return groupItemsIntoBlocks(items, values).map((block, index) => {
		if (block.kind === 'fields') {
			const { rows } = getNestedStackRows(
				{
					groupedPaths: block.paths,
					nestedUpsellGroupedPath: upsellPath,
				},
				values
			);
			return (
				<SettingsPanelFieldRows
					key={`fields-${block.paths[0]}`}
					rows={rows}
					renderField={renderField}
				/>
			);
		}
		const { entry } = block;
		if (entry.type === 'drill') {
			return (
				<Accordion
					key={`section-${entry.id}-${index}`}
					className="modula-settings-panel__box"
				>
					<SettingsPanelAccordionSection
						section={entry}
						sectionKey={sectionKey(parentKey, entry)}
						values={values}
						headingLevel={headingLevel}
					/>
				</Accordion>
			);
		}
		if (entry.type === 'zoomOnHoverToggle') {
			return (
				<div
					key={`zoom-on-hover-${index}`}
					className="modula-settings-panel__hub-field"
				>
					<ZoomOnHoverHubToggle />
				</div>
			);
		}
		if (entry.type === 'note' && typeof entry.text === 'string') {
			return (
				<p
					key={`note-${index}`}
					className="modula-settings-panel__note-text"
				>
					{entry.text}
				</p>
			);
		}
		return null;
	});
}

/**
 * @param {Object} field
 * @return {import('react').ReactNode} The stacked schema row sections use.
 */
function renderSectionField(field) {
	return (
		<SchemaFieldRow
			groupKey={getGroupKeyFromGroupedPath(field)}
			field={field}
			disabled={false}
			variant="stacked"
		/>
	);
}

/**
 * @param {Object}                 section     Navigation `drill`.
 * @param {Record<string, string>} groupLabels Group labels from the editor config.
 * @return {string} The section header's title.
 */
function resolveSectionTitle(section, groupLabels) {
	if (typeof section.label === 'string' && section.label.trim() !== '') {
		return section.label;
	}
	if (typeof section.group === 'string') {
		return (
			groupLabels[section.group] ||
			GROUP_LABELS[section.group] ||
			section.group
		);
	}
	return __('Options', 'modula-best-grid-gallery');
}

/**
 * A section that expands in place. Its header resets every field of the
 * section (shown while one differs from its default) and shows the PRO pill
 * while the section is locked. Closed sections render no fields.
 *
 * @param {Object}                                  props
 * @param {Object}                                  props.section      Navigation `drill`.
 * @param {string}                                  props.sectionKey   Open state key.
 * @param {Record<string, Record<string, unknown>>} props.values       Grouped form values.
 * @param {2|3|4|5|6}                               props.headingLevel
 */
export function SettingsPanelAccordionSection({
	section,
	sectionKey: key,
	values,
	headingLevel,
}) {
	const { form } = useGallerySettingsFormBundle();
	const editor = useModulaSettingsEditorConfig();
	const { openSections, setSectionOpen } = useSettingsPanelSections();
	const open = isSectionOpen(openSections, key, section);
	const title = resolveSectionTitle(
		section,
		editor.formUi?.groupLabels || {}
	);
	const resetFields = collectSectionResetFields(section, values);
	const isDirty = resetFields.some(
		({ path, field }) =>
			!isSettingsValueAtDefault(getByPath(values, path), field.schema)
	);

	const resetSection = () => {
		resetFields.forEach(({ path, groupId, field }) => {
			resetSettingsFieldValue(
				form,
				`${groupId}.${field.groupedKey}`,
				field.schema,
				path
			);
		});
	};

	return (
		<AccordionSection
			title={title}
			open={open}
			onOpenChange={(next) => setSectionOpen(key, next)}
			badge={
				isSectionLocked(section, editor) ? (
					<PlanBadge tone="outline" lock plan="PRO" />
				) : null
			}
			{...(isDirty
				? {
						onReset: resetSection,
						resetLabel: sprintf(
							/* translators: %s: settings section title. */
							__(
								'Reset %s to defaults',
								'modula-best-grid-gallery'
							),
							title
						),
					}
				: {})}
			headingLevel={headingLevel}
		>
			{open ? (
				<SettingsPanelSectionContent
					section={section}
					sectionKey={key}
					values={values}
					headingLevel={Math.min(headingLevel + 1, 6)}
				/>
			) : null}
		</AccordionSection>
	);
}

/**
 * @param {Object}                                  props
 * @param {Object}                                  props.section
 * @param {string}                                  props.sectionKey
 * @param {Record<string, Record<string, unknown>>} props.values
 * @param {2|3|4|5|6}                               props.headingLevel Level of sections nested inside.
 */
function SettingsPanelSectionContent({
	section,
	sectionKey: key,
	values,
	headingLevel,
}) {
	const editor = useModulaSettingsEditorConfig();
	const { canUseImageProofing } = useProofingGalleryCapabilities();
	const paths = getGroupedPathsForHubDrillSection(section, values);

	// With Pro proofing available, the proofing options give way to the lock
	// button (as the drill did).
	if (
		editor.takeover &&
		canUseImageProofing &&
		isProofingNestedFrame({ groupedPaths: paths })
	) {
		return (
			<div className="modula-settings-panel__proofing-lock">
				<ProofingLockButton />
			</div>
		);
	}

	const upsellPath =
		typeof section.nestedUpsellGroupedPath === 'string'
			? section.nestedUpsellGroupedPath
			: '';
	const upsellHit = upsellPath
		? getEnrichedFieldByGroupedPath(upsellPath)
		: null;
	const items = Array.isArray(section.items)
		? section.items
		: paths.map((groupedPath) => ({ type: 'field', groupedPath }));

	return (
		<div className="modula-settings-panel__section-fields">
			{upsellHit ? (
				<EditorUpsellBlurb
					field={upsellHit.field}
					wrapperClassName="modula-settings-panel__section-upsell"
				/>
			) : null}
			<SettingsPanelItems
				items={items}
				parentKey={key}
				values={values}
				headingLevel={headingLevel}
				renderField={renderSectionField}
				upsellPath={upsellPath}
			/>
		</div>
	);
}
