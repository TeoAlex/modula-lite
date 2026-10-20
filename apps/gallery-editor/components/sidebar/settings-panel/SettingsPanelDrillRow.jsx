/**
 * Redesign settings panel — drill row (label · value · chevron).
 */
import { Icon, chevronRight } from '@wordpress/icons';
import { useTakeoverSidebarStack } from '../../../context/TakeoverSidebarStackContext';
import { useGallerySettingsFormBundle } from '../../../form/GallerySettingsFormContext';
import { getEnrichedFieldByGroupedPath } from '../../../data/formSchema';
import { getByPath } from '../../../logic/getByPath';
import {
	isPresentationOnlyField,
	isSettingsValueAtDefault,
	resetSettingsFieldValue,
} from '../../../logic/settingsFieldDefault';
import AdminUiScope from '../../field/AdminUiScope';
import SchemaFieldDirtyChrome from '../../schema/SchemaFieldDirtyChrome';
import DrillValueSummary from './DrillValueSummary';
import { shouldShowDrillRowValueSummary } from './drillRowValueSummaryVisibility';

/**
 * @param {string[]} groupedPaths
 * @return {{ path: string, groupId: string, field: Object }[]}
 */
function collectResettableDrillFields(groupedPaths) {
	const out = [];
	if (!Array.isArray(groupedPaths)) {
		return out;
	}
	for (const raw of groupedPaths) {
		if (typeof raw !== 'string') {
			continue;
		}
		const path = raw.trim();
		if (!path) {
			continue;
		}
		const hit = getEnrichedFieldByGroupedPath(path);
		if (!hit?.field || isPresentationOnlyField(hit.field)) {
			continue;
		}
		out.push({
			path,
			groupId: hit.groupId,
			field: hit.field,
		});
	}
	return out;
}

/**
 * @param {Object}   props
 * @param {Object}   props.section                   Hub drill section.
 * @param {string}   props.label
 * @param {string[]} props.groupedPaths
 * @param {string}   [props.hubHelp]
 * @param {Object}   [props.auxiliaryPanel]
 * @param {string}   [props.nestedUpsellGroupedPath]
 */
export default function SettingsPanelDrillRow({
	section,
	label,
	groupedPaths,
	hubHelp = '',
	auxiliaryPanel = null,
	nestedUpsellGroupedPath = '',
}) {
	const { pushFrame } = useTakeoverSidebarStack();
	const { form } = useGallerySettingsFormBundle();
	const canOpen = Array.isArray(groupedPaths) && groupedPaths.length > 0;
	const frameHelp =
		(typeof hubHelp === 'string' && hubHelp.trim() !== ''
			? hubHelp.trim()
			: '') ||
		(typeof section?.hubHelp === 'string' && section.hubHelp.trim() !== ''
			? section.hubHelp.trim()
			: '');
	const upsellPath =
		typeof nestedUpsellGroupedPath === 'string'
			? nestedUpsellGroupedPath.trim()
			: '';

	const resettableFields = collectResettableDrillFields(groupedPaths);

	const openFrame = () => {
		pushFrame({
			title: label,
			groupedPaths,
			...(frameHelp !== '' ? { hubHelp: frameHelp } : {}),
			...(auxiliaryPanel ? { auxiliaryPanel } : {}),
			...(upsellPath !== ''
				? { nestedUpsellGroupedPath: upsellPath }
				: {}),
		});
	};

	const resetSection = () => {
		resettableFields.forEach(({ path, groupId, field }) => {
			resetSettingsFieldValue(
				form,
				`${groupId}.${field.groupedKey}`,
				field.schema,
				path
			);
		});
	};

	return (
		<AdminUiScope>
			<form.Subscribe selector={(s) => s.values}>
				{(values) => {
					const dirty = resettableFields.some(
						({ path, field }) =>
							!isSettingsValueAtDefault(
								getByPath(values, path),
								field.schema
							)
					);
					return (
						<div
							className={`modula-settings-panel__drill-row${
								canOpen ? '' : ' is-disabled'
							}`}
						>
							{canOpen ? (
								<button
									type="button"
									className="modula-settings-panel__drill-hit"
									aria-label={label}
									onClick={openFrame}
								/>
							) : null}
							<span className="modula-settings-panel__drill-copy">
								<span className="modula-settings-panel__drill-label-line">
									<SchemaFieldDirtyChrome
										label={label}
										dirty={dirty}
										onReset={
											resettableFields.length > 0
												? resetSection
												: undefined
										}
									>
										<span className="modula-settings-panel__drill-label">
											{label}
										</span>
									</SchemaFieldDirtyChrome>
								</span>
								{shouldShowDrillRowValueSummary() ? (
									<span className="modula-settings-panel__drill-value">
										<DrillValueSummary
											section={section}
											values={values}
										/>
									</span>
								) : null}
							</span>
							<span
								className="modula-settings-panel__drill-chevron"
								aria-hidden="true"
							>
								<Icon icon={chevronRight} size={20} />
							</span>
						</div>
					);
				}}
			</form.Subscribe>
		</AdminUiScope>
	);
}
