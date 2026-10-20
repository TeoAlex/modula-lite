/**
 * The entries of a hub submenu or of a section, in navigation order: runs of
 * fields, sections that expand in place (nested where the navigation nests
 * them), the Zoom on hover toggle and notes. A headless section is a plain
 * box under its host field, whose row carries the box's reset.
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
import {
	buildSectionKey,
	collectSectionResetFields,
	findHeadlessDependents,
	groupSectionItems,
	isSectionLocked,
	isSectionOpen,
	sectionReset,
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
 * @property {object[]}                                items        Submenu or drill `items`.
 * @property {string}                                  parentKey    Key of the submenu or section holding them.
 * @property {Record<string, Record<string, unknown>>} values       Grouped form values.
 * @property {2|3|4|5|6}                               headingLevel Heading level of nested sections.
 * @property {RenderField}                             renderField  One field's row.
 * @property {string}                                  [upsellPath] The section's upsell field, shown above the rows instead of its own row.
 */

/**
 * @callback RenderField
 * @param {Object}     field             Enriched schema field.
 * @param {ResetState} [dependentsReset] Reset of the headless box under the field, which its row carries.
 * @return {import('react').ReactNode} The field's row.
 */

/**
 * @typedef {import('../../../logic/settingsPanelSections').ResetState} ResetState
 */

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
	const { form } = useGallerySettingsFormBundle();
	const headlessByHost = findHeadlessDependents(items);

	/**
	 * @param {Object} field
	 * @return {import('react').ReactNode} The field's row, carrying the reset of its headless box.
	 */
	const renderRunField = (field) => {
		const box = headlessByHost.get(field.groupedPath);
		return renderField(
			field,
			box
				? sectionReset(
						collectSectionResetFields(box, values),
						values,
						form
					)
				: undefined
		);
	};

	return groupSectionItems(items, values).map((block, index) => {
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
					renderField={renderRunField}
				/>
			);
		}
		const { entry } = block;
		switch (entry.type) {
			case 'drill':
				if (entry.headless === true) {
					return (
						<div
							key={`section-${entry.id}-${index}`}
							role="group"
							aria-label={entry.label}
							className="modula-settings-panel__box modula-settings-panel__dependents"
						>
							<SettingsPanelSectionContent
								section={entry}
								sectionKey={buildSectionKey(parentKey, entry)}
								values={values}
								headingLevel={headingLevel}
							/>
						</div>
					);
				}
				return (
					<Accordion
						key={`section-${entry.id}-${index}`}
						className="modula-settings-panel__box"
					>
						<SettingsPanelAccordionSection
							section={entry}
							sectionKey={buildSectionKey(parentKey, entry)}
							values={values}
							headingLevel={headingLevel}
						/>
					</Accordion>
				);
			case 'zoomOnHoverToggle':
				return (
					<div
						key={`zoom-on-hover-${index}`}
						className="modula-settings-panel__hub-field"
					>
						<ZoomOnHoverHubToggle />
					</div>
				);
			case 'note':
				return (
					<p
						key={`note-${index}`}
						className="modula-settings-panel__note-text"
					>
						{entry.text}
					</p>
				);
			default:
				return null;
		}
	});
}

/**
 * @type {RenderField} The stacked schema row sections use.
 */
function renderSectionField(field, dependentsReset) {
	return (
		<SchemaFieldRow
			groupKey={getGroupKeyFromGroupedPath(field)}
			field={field}
			disabled={false}
			variant="stacked"
			dependentsReset={dependentsReset}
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
	const { isDirty, reset } = sectionReset(
		collectSectionResetFields(section, values),
		values,
		form
	);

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
						onReset: reset,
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
	const { canUseImageProofing } = useProofingGalleryCapabilities();
	const paths = getGroupedPathsForHubDrillSection(section, values);
	// With Pro proofing available, proofing is run from its own screen: the
	// lock button opens it, and the options section shows only that button.
	const showsProofingLock =
		canUseImageProofing && isProofingNestedFrame({ groupedPaths: paths });

	if (showsProofingLock) {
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
