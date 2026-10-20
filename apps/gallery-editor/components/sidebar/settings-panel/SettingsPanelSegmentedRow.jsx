/**
 * Redesign settings panel — segmented enum row (label above, Segmented full width).
 */
import SettingsPanelFieldRow from './SettingsPanelFieldRow';
import { setFieldValueDirectly } from './panelFieldWrites';

/**
 * @param {Object} props
 * @param {string} props.groupKey
 * @param {Object} props.field
 * @param {string} [props.labelId]
 */
export default function SettingsPanelSegmentedRow({
	groupKey,
	field,
	labelId,
}) {
	return (
		<SettingsPanelFieldRow
			groupKey={groupKey}
			field={field}
			labelId={
				labelId ||
				`modula-settings-panel-segmented-${String(field?.groupedPath || 'field').replace(/[^a-z0-9.-]/gi, '-')}`
			}
			layout="stacked"
			className="modula-settings-panel__segmented-row"
			writeValue={setFieldValueDirectly}
		/>
	);
}
