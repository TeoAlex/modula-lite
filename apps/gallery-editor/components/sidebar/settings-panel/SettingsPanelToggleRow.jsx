/**
 * Redesign settings panel — hub toggle row (label | switch).
 */
import SettingsPanelFieldRow from './SettingsPanelFieldRow';
import { writeGroupedField } from './panelFieldWrites';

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
			writeValue={writeGroupedField}
		/>
	);
}
