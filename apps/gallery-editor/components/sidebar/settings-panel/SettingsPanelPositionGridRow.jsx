/**
 * Redesign settings panel — 3×3 position grid (label above).
 */
import { applyGroupedFieldWrite } from '../../../logic/groupedFieldWrite';
import { resolveHubV2FieldLabel } from '../../../constants/sidebarV2Meta';
import SettingsPanelFieldRow from './SettingsPanelFieldRow';
import { valueOrSchemaDefault } from './valueOrSchemaDefault';

/**
 * @param {*}      next
 * @param {Object} target
 * @param {Object} target.form
 * @param {string} target.fieldName
 * @param {Object} target.field
 */
function writePosition(next, { form, fieldName, field }) {
	applyGroupedFieldWrite(form, {
		fieldName,
		groupedPath: field.groupedPath,
		value: next,
	});
}

/**
 * @param {Object} props
 * @param {string} props.groupKey
 * @param {Object} props.field
 * @param {string} [props.labelId]
 */
export default function SettingsPanelPositionGridRow({
	groupKey,
	field,
	labelId,
}) {
	// The grid is named after the hub label, as the row shows it.
	const controlField = {
		...field,
		control: {
			...(field.control || {}),
			ariaLabel: resolveHubV2FieldLabel(field),
		},
	};

	return (
		<SettingsPanelFieldRow
			groupKey={groupKey}
			field={field}
			labelId={labelId}
			layout="stacked"
			className="modula-settings-panel__position-grid-row"
			controlField={controlField}
			toDisplayValue={valueOrSchemaDefault}
			writeValue={writePosition}
		/>
	);
}
