/**
 * Redesign settings panel — color row (label left, swatch button right).
 */
import SettingsPanelFieldRow from './SettingsPanelFieldRow';
import { setFieldValueDirectly } from './panelFieldWrites';
import { valueOrSchemaDefault } from './valueOrSchemaDefault';

/**
 * @param {Object} props
 * @param {string} props.groupKey
 * @param {Object} props.field
 * @param {string} [props.labelId]
 */
export default function SettingsPanelColorRow({ groupKey, field, labelId }) {
	return (
		<SettingsPanelFieldRow
			groupKey={groupKey}
			field={field}
			labelId={
				labelId ||
				`modula-settings-panel-color-${String(field?.groupedPath || 'field').replace(/[^a-z0-9.-]/gi, '-')}`
			}
			layout="inline"
			className="modula-settings-panel__color-row"
			toDisplayValue={valueOrSchemaDefault}
			writeValue={setFieldValueDirectly}
		/>
	);
}
