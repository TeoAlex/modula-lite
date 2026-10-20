/**
 * Redesign settings panel — hub toggle row (label | switch).
 */
import { applyGroupedFieldWrite } from '../../../logic/groupedFieldWrite';
import SettingsPanelFieldRow from './SettingsPanelFieldRow';
import { valueOrSchemaDefault } from './valueOrSchemaDefault';

/**
 * @param {*}      next
 * @param {Object} target
 * @param {Object} target.form
 * @param {string} target.fieldName
 * @param {Object} target.field
 */
function writeToggle(next, { form, fieldName, field }) {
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
export default function SettingsPanelToggleRow({ groupKey, field, labelId }) {
	return (
		<SettingsPanelFieldRow
			groupKey={groupKey}
			field={field}
			labelId={
				labelId ||
				`modula-settings-panel-toggle-${String(field?.groupedPath || 'field').replace(/[^a-z0-9.-]/gi, '-')}`
			}
			layout="inline"
			className="modula-settings-panel__toggle-row"
			toDisplayValue={valueOrSchemaDefault}
			writeValue={writeToggle}
		/>
	);
}
